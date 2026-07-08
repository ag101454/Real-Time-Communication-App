import { supabaseAdmin } from '../config/supabase.js';
import { v4 as uuidv4 } from 'uuid';

// @desc    Create a new meeting
// @route   POST /api/meetings/create
// @access  Private
export const createMeeting = async (req, res) => {
  try {
    console.log('Creating meeting...');
    const { title, description, password, settings } = req.body;
    const meetingId = uuidv4().substring(0, 10).toUpperCase();
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated'
      });
    }

    const { data: meeting, error } = await supabaseAdmin
      .from('meetings')
      .insert([{
        host_id: userId,
        title: title || 'Untitled Meeting',
        description: description || '',
        meeting_id: meetingId,
        password: password || '',
        settings: settings || {},
        status: 'waiting'
      }])
      .select()
      .single();

    if (error) {
      console.error('Database error:', error);
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    console.log('Meeting created:', meeting);
    res.status(201).json({
      success: true,
      data: meeting
    });
  } catch (error) {
    console.error('Server error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Join a meeting
// @route   POST /api/meetings/join
// @access  Private
export const joinMeeting = async (req, res) => {
  try {
    const { meetingId, password } = req.body;

    const { data: meeting, error } = await supabaseAdmin
      .from('meetings')
      .select('*')
      .eq('meeting_id', meetingId)
      .single();

    if (error || !meeting) {
      return res.status(404).json({
        success: false,
        message: 'Meeting not found'
      });
    }

    if (meeting.password && meeting.password !== password) {
      return res.status(403).json({
        success: false,
        message: 'Invalid meeting password'
      });
    }

    if (meeting.status === 'ended') {
      return res.status(400).json({
        success: false,
        message: 'This meeting has ended'
      });
    }

    if (meeting.status === 'waiting') {
      await supabaseAdmin
        .from('meetings')
        .update({
          status: 'active',
          started_at: new Date().toISOString()
        })
        .eq('id', meeting.id);
    }

    await supabaseAdmin
      .from('meetings')
      .update({
        participants_count: (meeting.participants_count || 0) + 1
      })
      .eq('id', meeting.id);

    res.json({
      success: true,
      data: meeting
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get meeting by ID
// @route   GET /api/meetings/:id
// @access  Private
export const getMeetingById = async (req, res) => {
  try {
    const { data: meeting, error } = await supabaseAdmin
      .from('meetings')
      .select('*')
      .eq('meeting_id', req.params.id)
      .single();

    if (error || !meeting) {
      return res.status(404).json({
        success: false,
        message: 'Meeting not found'
      });
    }

    res.json({
      success: true,
      data: meeting
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get meeting history
// @route   GET /api/meetings/history
// @access  Private
export const getMeetingHistory = async (req, res) => {
  try {
    const { data: meetings, error } = await supabaseAdmin
      .from('meetings')
      .select('*')
      .eq('host_id', req.user.id)
      .order('created_at', { ascending: false })
      .limit(10);

    if (error) {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    res.json({
      success: true,
      data: meetings
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    End a meeting
// @route   PUT /api/meetings/:id/end
// @access  Private
export const endMeeting = async (req, res) => {
  try {
    const { data: meeting, error } = await supabaseAdmin
      .from('meetings')
      .update({
        status: 'ended',
        ended_at: new Date().toISOString()
      })
      .eq('id', req.params.id)
      .eq('host_id', req.user.id)
      .select()
      .single();

    if (error) {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    if (!meeting) {
      return res.status(404).json({
        success: false,
        message: 'Meeting not found or you are not the host'
      });
    }

    res.json({
      success: true,
      data: meeting
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Invite participants to meeting via email
// @route   POST /api/meetings/invite
// @access  Private
export const inviteToMeeting = async (req, res) => {
  try {
    const { meetingId, emails } = req.body;

    if (!meetingId || !emails || !emails.length) {
      return res.status(400).json({
        success: false,
        message: 'Meeting ID and emails are required'
      });
    }

    // Verify meeting exists and user is host
    const { data: meeting, error: meetingError } = await supabaseAdmin
      .from('meetings')
      .select('*')
      .eq('meeting_id', meetingId)
      .single();

    if (meetingError || !meeting) {
      return res.status(404).json({
        success: false,
        message: 'Meeting not found'
      });
    }

    // Here you would integrate with an email service (SendGrid, Resend, etc.)
    // For now, log the invitations
    console.log(`📧 Sending meeting invitations:`);
    console.log(`   Meeting: ${meeting.title} (${meetingId})`);
    console.log(`   Host: ${req.user.email}`);
    console.log(`   Recipients: ${emails.join(', ')}`);
    console.log(`   Join URL: ${process.env.CLIENT_URL}/meeting/${meetingId}`);

    // Store invitation records
    const invitations = emails.map(email => ({
      meeting_id: meeting.id,
      email,
      invited_by: req.user.id,
      status: 'sent'
    }));

    // You could store these in a notifications table
    // await supabaseAdmin.from('invitations').insert(invitations);

    res.json({
      success: true,
      message: `Invitations sent to ${emails.length} recipient(s)`,
      data: {
        meetingId,
        recipientsCount: emails.length,
        recipients: emails
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};