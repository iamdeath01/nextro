import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://spxbzpaykdyqerrkwdfb.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNweGJ6cGF5a2R5cWVycmt3ZGZiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjUwOTQ4MzYsImV4cCI6MjA4MDY3MDgzNn0.8Cb55jSkiux7iokixI6fNPmKhJ9vsoorgPc-akK07RE';

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Missing Supabase environment variables. Please check your .env.local file.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

