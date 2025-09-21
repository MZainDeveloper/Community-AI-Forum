import { useState, useEffect } from 'react';
import { supabase, type Profile } from '../lib/supabase';

export function useLeaderboard() {
  const [leaders, setLeaders] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchLeaderboard = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('reputation_score', { ascending: false })
        .limit(10);

      if (error) throw error;
      setLeaders(data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch leaderboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  return {
    leaders,
    loading,
    error,
    refetch: fetchLeaderboard,
  };
}