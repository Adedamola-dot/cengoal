import { createClient } from '@supabase/supabase-js';
import { env } from './env.js';
import dns from 'dns/promises';
import https from 'https';

// Custom fetch that falls back to DNS-over-HTTPS if system DNS fails
const smartFetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const url = typeof input === 'string' ? input : input.toString();
  
  try {
    // Try the normal request first
    return await fetch(input, init);
  } catch (error: any) {
    // If it's a DNS error (ENOTFOUND), retry using Cloudflare DoH
    if (error.cause?.code === 'ENOTFOUND' || error.message?.includes('fetch failed')) {
      console.log('🔄 System DNS failed, retrying via Cloudflare DoH...');
      
      const urlObj = new URL(url);
      const hostname = urlObj.hostname;
      
      // Resolve the hostname using Cloudflare's DNS-over-HTTPS
      const dohResponse = await fetch(`https://cloudflare-dns.com/dns-query?name=${hostname}&type=A`, {
        headers: { 'Accept': 'application/dns-json' },
      });
      const dohData = await dohResponse.json();
      
      if (dohData.Answer && dohData.Answer.length > 0) {
        const ip = dohData.Answer[0].data;
        console.log(`✅ Resolved ${hostname} to ${ip} via DoH`);
        
        // Retry the request with the resolved IP, keeping the Host header
        const newUrl = url.replace(hostname, ip);
        return await fetch(newUrl, {
          ...init,
          headers: {
            ...init?.headers,
            'Host': hostname,
          },
        });
      }
    }
    throw error;
  }
};

export const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: {
    persistSession: false,
  },
  global: {
    fetch: smartFetch,
  },
});