import { createClient } from '@supabase/supabase-js'

function getEnv(key: string, fallback: string): string {
  const val = import.meta.env[key]
  if (!val || val.includes('your-') || val === 'placeholder') return fallback
  return val
}

const supabaseUrl = getEnv('VITE_SUPABASE_URL', 'https://placeholder.supabase.co')
const supabaseAnonKey = getEnv('VITE_SUPABASE_ANON_KEY', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.placeholder')

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
