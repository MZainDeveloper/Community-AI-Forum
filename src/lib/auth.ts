import { supabase } from './supabase';
import type { Profile } from './supabase';

export interface AuthUser {
  id: string;
  email: string;
  accessToken?: string;
  profile?: Profile;
}

// Cache for user profiles to avoid repeated database calls
const profileCache = new Map<string, { profile: Profile; timestamp: number }>();
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
export const authService = {
  // Sign up with email and password
  async signUp(email: string, password: string, username: string) {
    // Validate inputs
    if (!email || !password || !username) {
      throw new Error('All fields are required');
    }
    
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('Please enter a valid email address');
    }
    
    if (password.length < 6) {
      throw new Error('Password must be at least 6 characters long');
    }
    
    if (username.length < 3 || username.length > 20) {
      throw new Error('Username must be between 3 and 20 characters');
    }
    
    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      throw new Error('Username can only contain letters, numbers, and underscores');
    }

    // Check if username is already taken
    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('username')
      .eq('username', username)
      .single();

    if (existingProfile) {
      throw new Error('Username is already taken');
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: undefined, // Disable email confirmation
      }
    });

    if (error) throw error;

    if (data.user) {
      // Create profile after successful signup
      const { error: profileError } = await supabase
        .from('profiles')
        .insert([
          {
            id: data.user.id,
            username,
            reputation_score: 0,
          },
        ]);

      if (profileError) throw profileError;
      
      // Cache the new profile
      const newProfile: Profile = {
        id: data.user.id,
        username,
        reputation_score: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        avatar_url: undefined,
        bio: undefined
      };
      profileCache.set(data.user.id, { profile: newProfile, timestamp: Date.now() });
    }

    return data;
  },

  // Sign in with email and password
  async signIn(email: string, password: string) {
    if (!email || !password) {
      throw new Error('Email and password are required');
    }
    
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;
    return data;
  },

  // Sign out
  async signOut() {
    const { error } = await supabase.auth.signOut();
    // Clear profile cache on sign out
    profileCache.clear();
    if (error) throw error;
  },

  // Ensure profile exists for current user
  async ensureProfile() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Check cache first
    const cached = profileCache.get(user.id);
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.profile;
    }
    // Check if profile already exists
    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    if (existingProfile) {
      // Update cache
      profileCache.set(user.id, { profile: existingProfile, timestamp: Date.now() });
      return existingProfile;
    }

    // Create profile if it doesn't exist
    const username = user.email?.split('@')[0] || `user_${user.id.slice(0, 8)}`;
    const { data, error } = await supabase
      .from('profiles')
      .insert([
        {
          id: user.id,
          username,
          reputation_score: 0,
        },
      ])
      .select()
      .single();

    if (error) throw error;
    
    // Update cache
    profileCache.set(user.id, { profile: data, timestamp: Date.now() });
    return data;
  },

  // Get current user with profile
  async getCurrentUser(): Promise<AuthUser | null> {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) return null;

    // Get the current session to access the JWT token
    const { data: { session } } = await supabase.auth.getSession();

    // Check cache first
    const cached = profileCache.get(user.id);
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return {
        id: user.id,
        email: user.email!,
        accessToken: session?.access_token,
        profile: cached.profile,
      };
    }
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    // Update cache if profile exists
    if (profile) {
      profileCache.set(user.id, { profile, timestamp: Date.now() });
    }
    return {
      id: user.id,
      email: user.email!,
      accessToken: session?.access_token,
      profile: profile || undefined,
    };
  },

  // Get current session token
  async getAccessToken(): Promise<string | null> {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token || null;
  },

  // Update profile
  async updateProfile(updates: Partial<Omit<Profile, 'id' | 'created_at' | 'updated_at'>>) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // If username is being updated, validate it first
    if (updates.username) {
      // Check if username is already taken by another user
      const { data: existingProfile } = await supabase
        .from('profiles')
        .select('id, username')
        .eq('username', updates.username)
        .neq('id', user.id)
        .single();

      if (existingProfile) {
        throw new Error('Username is already taken');
      }
    }

    const { data, error } = await supabase
      .from('profiles')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', user.id)
      .select()
      .single();

    if (error) throw error;
    
    // Update cache
    profileCache.set(user.id, { profile: data, timestamp: Date.now() });
    return data;
  },
};