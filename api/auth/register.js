import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { name, email, password } = req.body;
    console.log('Register attempt:', email);

    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name }
    });

    if (authError) {
      console.error('Register error:', authError.message);
      return res.status(400).json({ success: false, message: authError.message });
    }

    await supabase.from('profiles').insert([{
      id: authData.user.id,
      name,
      settings: { theme: 'system', notifications: true, microphone: true, camera: true }
    }]);

    const { data: sessionData, error: sessionError } = await supabase.auth.signInWithPassword({ email, password });

    if (sessionError) {
      return res.status(400).json({ success: false, message: sessionError.message });
    }

    res.status(201).json({
      success: true,
      data: {
        user: { id: authData.user.id, name, email },
        session: {
          access_token: sessionData.session.access_token,
          refresh_token: sessionData.session.refresh_token,
          expires_at: sessionData.session.expires_at
        }
      }
    });
  } catch (error) {
    console.error('Server error:', error);
    res.status(500).json({ success: false, message: 'Server error. Please try again.' });
  }
}