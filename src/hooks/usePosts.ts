import { useState, useEffect } from 'react';
import { supabase, type Post } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

export function usePosts() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  const fetchPosts = async () => {
    try {
      setLoading(true);
      setError(null);
      const { data, error } = await supabase
        .from('posts')
        .select(`
          *,
          profiles (
            id,
            username,
            avatar_url,
            reputation_score
          ),
          comments(count)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      // Transform data to include comment count
      const postsWithCommentCount = (data || []).map(post => ({
        ...post,
        comment_count: post.comments?.[0]?.count || 0
      }));
      
      setPosts(postsWithCommentCount);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch posts');
      setPosts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
    
    // Subscribe to real-time changes for posts
    const subscription = supabase
      .channel('posts_changes')
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'posts' },
        () => {
          fetchPosts();
        }
      )
      .on('postgres_changes',
        { 
          event: '*', 
          schema: 'public', 
          table: 'votes',
          filter: 'target_type=eq.post'
        },
        () => {
          fetchPosts();
        }
      )
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'comments' },
        () => {
          fetchPosts();
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const createPost = async (title: string, content: string, tags: string[] = [], images: string[] = []) => {
    try {
      if (!user) throw new Error('Not authenticated');
      if (!user.profile?.id) throw new Error('Profile not found. Please refresh the page and try again.');

      const { data, error } = await supabase
        .from('posts')
        .insert([
          {
            title,
            content,
            tags,
            images,
            author_id: user.profile.id,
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
      throw new Error(err instanceof Error ? err.message : 'Failed to create post');
    }
  };

  const updatePost = async (id: string, updates: Partial<Pick<Post, 'title' | 'content' | 'tags' | 'images'>>) => {
    try {
      const { data, error } = await supabase
        .from('posts')
        .update({ ...updates, updated_at: new Date().toISOString() })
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
      throw new Error(err instanceof Error ? err.message : 'Failed to update post');
    }
  };

  const deletePost = async (id: string) => {
    try {
      const { error } = await supabase
        .from('posts')
        .delete()
        .eq('id', id);

      if (error) throw error;
      // Don't manually update state - let real-time subscription handle it
    } catch (err) {
      throw new Error(err instanceof Error ? err.message : 'Failed to delete post');
    }
  };

  return {
    posts,
    loading,
    error,
    refetch: fetchPosts,
    createPost,
    updatePost,
    deletePost,
  };
}