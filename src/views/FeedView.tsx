import React from 'react';
import { Search, Filter, TrendingUp } from 'lucide-react';
import { PostCard } from '../components/PostCard';
import { PostModal } from '../components/PostModal';
import { usePosts } from '../hooks/usePosts';
import { useAuth } from '../context/AuthContext';
import type { Post } from '../lib/supabase';

interface FeedViewProps {
  editingPost: Post | null;
  setEditingPost: (post: Post | null) => void;
  onPostClick: (post: Post) => void;
}

export function FeedView({ editingPost, setEditingPost, onPostClick }: FeedViewProps) {
  const { posts, loading, createPost, updatePost, deletePost } = usePosts();
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = React.useState('');
  const [selectedTag, setSelectedTag] = React.useState('');
  const [sortBy, setSortBy] = React.useState<'newest' | 'popular'>('newest');

  // Get all unique tags from posts
  const allTags = React.useMemo(() => {
    const tags = new Set<string>();
    posts.forEach(post => post.tags.forEach(tag => tags.add(tag)));
    return Array.from(tags).sort();
  }, [posts]);

  // Filter and sort posts
  const filteredPosts = React.useMemo(() => {
    let filtered = posts.filter(post => {
      const matchesSearch = searchTerm === '' || 
        post.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        post.content.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesTag = selectedTag === '' || post.tags.includes(selectedTag);
      
      return matchesSearch && matchesTag;
    });

    // Sort posts
    if (sortBy === 'popular') {
      filtered.sort((a, b) => b.vote_count - a.vote_count);
    } else {
      filtered.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }

    return filtered;
  }, [posts, searchTerm, selectedTag, sortBy]);

  const handleEditSubmit = async (title: string, content: string, tags: string[], images: string[] = []) => {
    if (!editingPost) return;
    await updatePost(editingPost.id, { title, content, tags, images });
    setEditingPost(null);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this post? This action cannot be undone.')) {
      await deletePost(id);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="space-y-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="animate-pulse">
                <div className="h-6 bg-gray-200 rounded mb-3 w-3/4"></div>
                <div className="space-y-2">
                  <div className="h-4 bg-gray-200 rounded"></div>
                  <div className="h-4 bg-gray-200 rounded w-5/6"></div>
                  <div className="h-4 bg-gray-200 rounded w-4/6"></div>
                </div>
                <div className="flex gap-2 mt-4">
                  <div className="h-6 bg-gray-200 rounded-full w-16"></div>
                  <div className="h-6 bg-gray-200 rounded-full w-20"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Community Feed</h1>
        <p className="text-gray-600">
          Discover and engage with the latest discussions from our community.
        </p>
        
        {/* Search and Filter Controls */}
        <div className="mt-6 space-y-4">
          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search posts..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>

          {/* Filters */}
          <div className="flex flex-wrap gap-4 items-center">
            <div className="flex items-center gap-2">
              <Filter size={16} className="text-gray-500" />
              <select
                value={selectedTag}
                onChange={(e) => setSelectedTag(e.target.value)}
                className="px-3 py-1 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              >
                <option value="">All Tags</option>
                {allTags.map(tag => (
                  <option key={tag} value={tag}>{tag}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <TrendingUp size={16} className="text-gray-500" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'newest' | 'popular')}
                className="px-3 py-1 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              >
                <option value="newest">Newest First</option>
                <option value="popular">Most Popular</option>
              </select>
            </div>

            {(searchTerm || selectedTag) && (
              <button
                onClick={() => {
                  setSearchTerm('');
                  setSelectedTag('');
                }}
                className="px-3 py-1 text-sm text-indigo-600 hover:text-indigo-700 transition-colors"
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>
      </div>

      {posts.length === 0 ? (
        <div className="text-center py-12">
          <h3 className="text-lg font-medium text-gray-900 mb-2">No posts yet</h3>
          <p className="text-gray-600 mb-4">Be the first to start a conversation!</p>
          {user && (
            <button
              onClick={() => window.location.hash = '#create-post'}
              className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
            >
              Create First Post
            </button>
          )}
        </div>
      ) : filteredPosts.length === 0 ? (
        <div className="text-center py-12">
          <h3 className="text-lg font-medium text-gray-900 mb-2">No posts found</h3>
          <p className="text-gray-600 mb-4">Try adjusting your search or filter criteria</p>
          <button
            onClick={() => {
              setSearchTerm('');
              setSelectedTag('');
            }}
            className="px-4 py-2 text-indigo-600 hover:text-indigo-700 transition-colors"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <>
          {user && (
            <div className="mb-6 p-4 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-lg border border-indigo-100">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-medium text-gray-900">Share Your Knowledge</h3>
                  <p className="text-sm text-gray-600">Start a new discussion with the community or use AI to generate content ideas</p>
                </div>
                <button
                  onClick={() => window.location.hash = '#create-post'}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm font-medium shadow-sm"
                >
                  Create Post
                </button>
              </div>
            </div>
          )}
          
          {/* Results summary */}
          <div className="mb-4 text-sm text-gray-600">
            Showing {filteredPosts.length} of {posts.length} posts
            {(searchTerm || selectedTag) && (
              <span>
                {searchTerm && ` matching "${searchTerm}"`}
                {selectedTag && ` tagged with "${selectedTag}"`}
              </span>
            )}
          </div>
          
          <div className="space-y-6">
            {filteredPosts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                onEdit={setEditingPost}
                onDelete={handleDelete}
                onClick={onPostClick}
                showVoting={true}
              />
            ))}
          </div>
        </>
      )}

      <PostModal
        isOpen={!!editingPost}
        onClose={() => setEditingPost(null)}
        onSubmit={handleEditSubmit}
        post={editingPost}
        title="Edit Post"
      />
    </div>
  );
}