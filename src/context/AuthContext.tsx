import React, { createContext, useContext, useEffect, useState } from 'react';
import { authService, type AuthUser } from '../lib/auth';
import { supabase } from '../lib/supabase';

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  token: string | null;
  signUp: (email: string, password: string, username: string) => Promise<AuthUser | null>;
  signIn: (email: string, password: string) => Promise<AuthUser | null>;
  signOut: () => Promise<void>;
  updateProfile: (updates: any) => Promise<void>;
  getAuthHeaders: () => { [key: string]: string };
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);
 const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    let mounted = true;
    
    const initializeAuth = async () => {
      // Fast path: check localStorage first for immediate UI update
      const cachedSession = localStorage.getItem('supabase.auth.token');
      if (cachedSession) {
        try {
          const sessionData = JSON.parse(cachedSession);
          if (sessionData.access_token && mounted) {
            setToken(sessionData.access_token);
            // Set loading to false immediately for cached session
            setLoading(false);
          }
        } catch (e) {
          // Invalid cached data, continue with normal flow
        }
      }
      
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.access_token && mounted) {
          setToken(session.access_token);
          
          // Load user data in background
          try {
            const currentUser = await authService.getCurrentUser();
            if (mounted) {
              if (currentUser && currentUser.profile) {
                setUser(currentUser);
              } else if (currentUser && !currentUser.profile) {
                // User exists but profile is missing, try to create it
                console.warn('User profile missing, attempting to create...');
                await authService.ensureProfile();
                const updatedUser = await authService.getCurrentUser();
                setUser(updatedUser);
              }
            }
          } catch (userError) {
            console.error('Error loading user data:', userError);
            // Don't block the UI for user data errors
          }
        } else if (mounted) {
          setToken(null);
          setUser(null);
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
        if (mounted) {
          setToken(null);
          setUser(null);
        }
      } finally {
        if (mounted) {
          setLoading(false);
          setInitialized(true);
        }
      }
    };

    initializeAuth();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!mounted) return;
        
        console.log('Auth state changed:', event, session?.user?.email);
        
        if (session?.user && session.access_token) {
          setToken(session.access_token);
          
          // Load user data asynchronously
          authService.getCurrentUser().then(currentUser => {
            if (!mounted) return;
            
            if (currentUser && currentUser.profile) {
              setUser(currentUser);
            } else if (currentUser && !currentUser.profile) {
              // User exists but profile is missing, try to create it
              console.warn('User profile missing, attempting to create...');
              authService.ensureProfile().then(() => {
                return authService.getCurrentUser();
              }).then(updatedUser => {
                if (mounted) {
                  setUser(updatedUser);
                }
              }).catch(error => {
                console.error('Failed to create profile:', error);
                if (mounted) {
                  setUser(currentUser); // Set user even without profile to avoid auth loops
                }
              });
            } else {
              setUser(currentUser);
            }
          }).catch(error => {
            console.error('Error loading user after auth change:', error);
          });
        } else {
          setToken(null);
          setUser(null);
        }
        
        if (initialized) {
          setLoading(false);
        }
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signUp = async (email: string, password: string, username: string) => {
    setLoading(true);
    try {
      const result = await authService.signUp(email, password, username);
      console.log('Sign up result:', result);
      
      // Wait for the auth state to update and return the user
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        const currentUser = await authService.getCurrentUser();
        if (currentUser) {
          setUser(currentUser);
          return currentUser;
        }
      }
      return null;
    } finally {
      setLoading(false);
    }
  };

  const signIn = async (email: string, password: string) => {
    setLoading(true);
    try {
      const result = await authService.signIn(email, password);
      console.log('Sign in result:', result);
      
      // Wait for the auth state to update and return the user
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        const currentUser = await authService.getCurrentUser();
        if (currentUser) {
          setUser(currentUser);
          return currentUser;
        }
      }
      return null;
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    setLoading(true);
    try {
    await authService.signOut();
    setToken(null);
    setUser(null);
      localStorage.removeItem('supabase.auth.token');
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async (updates: any) => {
    const updatedProfile = await authService.updateProfile(updates);
    if (user) {
      setUser({
        ...user,
        profile: updatedProfile,
      });
    }
  };

  const getAuthHeaders = () => {
    const headers: { [key: string]: string } = {
      'Content-Type': 'application/json',
    };
    
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    
    return headers;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        token,
        signUp,
        signIn,
        signOut,
        updateProfile,
        getAuthHeaders,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}