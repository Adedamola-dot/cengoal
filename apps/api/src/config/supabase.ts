import { createClient } from '@supabase/supabase-js';
import { env } from './env.js';
import dns from 'dns';

// 🔥 Force Node to prefer IPv4 addresses for Supabase uploads
dns.setDefaultResultOrder('ipv4first');

export const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: {
    persistSession: false, // We are on the backend, we don't need browser sessions
  },
});