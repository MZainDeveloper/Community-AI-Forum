import { useState, useEffect } from 'react';
import { supabase, type Vote } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

export function useVotes() {
  const [userVotes, setUserVotes] = useState<Vote[]>([]);
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    fetchUserVotes();
    
    // Subscribe to real-time vote changes
    const subscription = supabase
      .channel('votes_changes')
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'votes' },
        () => {
          fetchUserVotes();
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const fetchUserVotes = async () => {
    try {
      setLoading(true);
      if (!user) {
        setUserVotes([]);
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('votes')
        .select('*')
        .eq('user_id', user.id);

      if (error) throw error;
      setUserVotes(data || []);
    } catch (err) {
      console.error('Failed to fetch user votes:', err);
      setUserVotes([]);
    } finally {
      setLoading(false);
    }
  };

  const vote = async (targetId: string, targetType: 'post' | 'comment', voteType: 'up' | 'down') => {
    try {
      if (!user) throw new Error('Not authenticated');
      if (!user.profile?.id) throw new Error('Profile not found');
      
      setLoading(true);

      // Check if user has already voted on this target
      const existingVote = userVotes.find(
        v => v.target_id === targetId && v.target_type === targetType
      );

      if (existingVote) {
        if (existingVote.vote_type === voteType) {
          // Remove vote if clicking the same vote type
          const { error } = await supabase
            .from('votes')
            .delete()
            .eq('id', existingVote.id);

          if (error) throw error;
        } else {
          // Update vote type if clicking different vote type
          const { data, error } = await supabase
            .from('votes')
            .update({ vote_type: voteType })
            .eq('id', existingVote.id)
            .select()
            .single();

          if (error) throw error;
        }
      } else {
        // Create new vote
        const { data, error } = await supabase
          .from('votes')
          .insert([
            {
              user_id: user.profile.id,
              target_id: targetId,
              target_type: targetType,
              vote_type: voteType,
            },
          ])
          .select()
          .single();

        if (error) throw error;
      }
      
      // Refresh user votes after any vote operation
      await fetchUserVotes();
    } catch (err) {
      throw new Error(err instanceof Error ? err.message : 'Failed to vote');
    } finally {
      setLoading(false);
    }
  };

  const getUserVote = (targetId: string, targetType: 'post' | 'comment') => {
    return userVotes.find(
      v => v.target_id === targetId && v.target_type === targetType
    );
  };

  return {
    vote,
    getUserVote,
    loading,
    refetch: fetchUserVotes,
  };
}