import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

export default async function handler(req, res) {
  if (req.method !== 'PUT') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ success: false, message: 'Not authenticated' });

    const { data: { user } } = await supabase.auth.getUser(token);
    if (!user) return res.status(401).json({ success: false, message: 'Invalid token' });

    const { id } = req.query;
    const { data: meeting, error } = await supabase
      .from('meetings')
      .update({ status: 'ended', ended_at: new Date().toISOString() })
      .eq('id', id).eq('host_id', user.id)
      .select().single();

    if (error) return res.status(400).json({ success: false, message: error.message });

    res.json({ success: true, data: meeting });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}