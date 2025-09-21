import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Missing Supabase environment variables. Please check your .env file.');
  console.error('Required variables: VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false
  }
});

// Database types
export interface Profile {
  id: string;
  username: string;
  avatar_url?: string;
  bio?: string;
  reputation_score: number;
  created_at: string;
  updated_at: string;
}

export interface Post {
  id: string;
  title: string;
  content: string;
  tags: string[];
  images?: string[];
  author_id: string;
  vote_count: number;
  created_at: string;
  updated_at: string;
  comment_count?: number;
  profiles?: Profile;
}

export interface Comment {
  id: string;
  post_id: string;
  content: string;
  author_id: string;
  vote_count: number;
  created_at: string;
  updated_at: string;
  profiles?: Profile;
}

export interface Vote {
  id: string;
  user_id: string;
  target_id: string;
  target_type: 'post' | 'comment';
  vote_type: 'up' | 'down';
  created_at: string;
}