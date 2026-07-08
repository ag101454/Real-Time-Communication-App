import { createClient } from '@supabase/supabase-js';
import { v4 as uuidv4 } from 'uuid';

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

    const { title, password } = req.body;
    const meetingId = uuidv4().substring(0, 10).toUpperCase();

    const { data: meeting, error } = await supabase
      .from('meetings')
      .insert([{ host_id: user.id, title: title || 'Untitled Meeting', meeting_id: meetingId, password: password || '', status: 'waiting' }])
      .select().single();

    if (error) return res.status(400).json({ success: false, message: error.message });

    res.status(201).json({ success: true, data: meeting });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}