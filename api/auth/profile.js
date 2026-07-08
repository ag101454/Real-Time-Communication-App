import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

export default async function handler(req, res) {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ success: false, message: 'Not authenticated' });

    const { data: { user } } = await supabase.auth.getUser(token);
    if (!user) return res.status(401).json({ success: false, message: 'Invalid token' });

    if (req.method === 'GET') {
      const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
      return res.json({ success: true, data: { ...profile, email: user.email } });
    }

    if (req.method === 'PUT') {
      const { name, avatar, settings } = req.body;
      const updateData = {};
      if (name) updateData.name = name;
      if (avatar) updateData.avatar = avatar;
      if (settings) updateData.settings = settings;

      const { data: profile } = await supabase.from('profiles').update(updateData).eq('id', user.id).select().single();
      return res.json({ success: true, data: profile });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}