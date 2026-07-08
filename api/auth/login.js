import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { email, password } = req.body;
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) return res.status(401).json({ success: false, message: error.message });

    res.json({
      success: true,
      data: {
        user: { id: data.user.id, name: data.user.user_metadata.name, email },
        session: {
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token
        }
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}