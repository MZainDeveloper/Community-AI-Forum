import { useState, useEffect } from 'react';
import { supabase, type Comment } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

export function useComments(postId: string | null) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  const fetchComments = async () => {
    if (!postId) {
      setComments([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const { data, error } = await supabase
        .from('comments')
        .select(`
          *,
          profiles (
            id,
            username,
            avatar_url,
            reputation_score
          )
        `)
        .eq('post_id', postId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setComments(data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch comments');
      setComments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!postId) {
      setComments([]);
      setLoading(false);
      return;
    }
    
    fetchComments();
    
    // Subscribe to real-time comment changes for this specific post
    const subscription = supabase
      .channel(`comments_${postId}`)
      .on('postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'comments',
          filter: `post_id=eq.${postId}`
        },
        () => {
          fetchComments();
        }
      )
      // Also listen for vote changes that affect comments
      .on('postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'votes',
          filter: `target_type=eq.comment`
        },
        () => {
          fetchComments();
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [postId]);

  const createComment = async (content: string) => {
    try {
      if (!user) throw new Error('Not authenticated');
      if (!postId) throw new Error('No post ID provided');
      
      if (!content.trim()) throw new Error('Comment content is required');

      const { data, error } = await supabase
        .from('comments')
        .insert([
          {
            post_id: postId,
            content,
            author_id: user.profile?.id || user.id,
          },
        ])
        .select(`
          *,
          profiles (
            id,
            username,
            avatar_url,
            reputation_score
          )
        `)
        .single();

      if (error) throw error;
      // Don't manually update state - let real-time subscription handle it
      return data;
    } catch (err) {
      throw new Error(err instanceof Error ? err.message : 'Failed to create comment');
    }
  };

  const updateComment = async (id: string, content: string) => {
    try {
      if (!content.trim()) throw new Error('Comment content is required');
      
      const { data, error } = await supabase
        .from('comments')
        .update({ content, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select(`
          *,
          profiles (
            id,
            username,
            avatar_url,
            reputation_score
          )
        `)
        .single();

      if (error) throw error;
      // Don't manually update state - let real-time subscription handle it
      return data;
    } catch (err) {
      throw new Error(err instanceof Error ? err.message : 'Failed to update comment');
    }
  };

  const deleteComment = async (id: string) => {
    try {
      const { error } = await supabase
        .from('comments')
        .delete()
        .eq('id', id);

      if (error) throw error;
      // Don't manually update state - let real-time subscription handle it
    } catch (err) {
      throw new Error(err instanceof Error ? err.message : 'Failed to delete comment');
    }
  };

  return {
    comments,
    loading,
    error,
    refetch: fetchComments,
    createComment,
    updateComment,
    deleteComment,
  };
}