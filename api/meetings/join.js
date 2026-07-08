import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ success: false, message: 'Not authenticated' });

    const { data: { user } } = await supabase.auth.getUser(token);
    if (!user) return res.status(401).json({ success: false, message: 'Invalid token' });

    const { meetingId, password } = req.body;
    const { data: meeting, error } = await supabase.from('meetings').select('*').eq('meeting_id', meetingId).single();

    if (error || !meeting) return res.status(404).json({ success: false, message: 'Meeting not found' });
    if (meeting.password && meeting.password !== password) return res.status(403).json({ success: false, message: 'Invalid password' });
    if (meeting.status === 'ended') return res.status(400).json({ success: false, message: 'Meeting ended' });

    res.json({ success: true, data: meeting });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}