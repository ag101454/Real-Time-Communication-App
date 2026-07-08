import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { name, email, password } = req.body;

    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email, password, email_confirm: true, user_metadata: { name }
    });

    if (authError) return res.status(400).json({ success: false, message: authError.message });

    await supabase.from('profiles').insert([{
      id: authData.user.id, name,
      settings: { theme: 'system', notifications: true, microphone: true, camera: true }
    }]);

    const { data: sessionData } = await supabase.auth.signInWithPassword({ email, password });

    res.status(201).json({
      success: true,
      data: {
        user: { id: authData.user.id, name, email },
        session: {
          access_token: sessionData.session.access_token,
          refresh_token: sessionData.session.refresh_token
        }
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}