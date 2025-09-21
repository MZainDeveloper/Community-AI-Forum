import React, { useState, useEffect } from 'react';
import { User, Edit, Save, X, Star, MessageSquare, ThumbsUp, Calendar, Award, TrendingUp, Eye, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase, type Post, type Comment } from '../lib/supabase';
import { AvatarUpload } from '../components/AvatarUpload';
import { PostModal } from '../components/PostModal';
import { usePosts } from '../hooks/usePosts';
import { PostDetailView } from './PostDetailView';

export function ProfileView() {
  const { user, updateProfile } = useAuth();
  const { updatePost, deletePost } = usePosts();
  const [editing, setEditing] = useState(false);
  const [editingUsername, setEditingUsername] = useState('');
  const [bio, setBio] = useState('');
  const [userPosts, setUserPosts] = useState<Post[]>([]);
  const [userComments, setUserComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'posts' | 'comments'>('posts');
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);

  useEffect(() => {
    if (user?.profile) {
      setBio(user.profile.bio || '');
      setEditingUsername(user.profile.username || '');
      fetchUserActivity();
    }
  }, [user]);

  const fetchUserActivity = async () => {
    if (!user?.id) return;

    try {
      setLoading(true);

      // Fetch user's posts
      const { data: posts, error: postsError } = await supabase
        .from('posts')
        .select(`
          *,
          comments(count)
        `)
        .eq('author_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (postsError) throw postsError;

      // Fetch user's comments
      const { data: comments, error: commentsError } = await supabase
        .from('comments')
        .select(`
          *,
          posts (id, title)
        `)
        .eq('author_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (commentsError) throw commentsError;

      // Transform posts to include comment count
      const postsWithCommentCount = (posts || []).map(post => ({
        ...post,
        comment_count: post.comments?.[0]?.count || 0
      }));
      
      setUserPosts(postsWithCommentCount);
      setUserComments(comments || []);
    } catch (error) {
      console.error('Failed to fetch user activity:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEditPost = async (title: string, content: string, tags: string[], images: string[] = []) => {
    if (!editingPost) return;
    try {
      await updatePost(editingPost.id, { title, content, tags, images });
      setEditingPost(null);
      // Refresh user posts
      await fetchUserActivity();
    } catch (error) {
      console.error('Failed to update post:', error);
      alert('Failed to update post. Please try again.');
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (confirm('Are you sure you want to delete this post? This action cannot be undone.')) {
      try {
        await deletePost(postId);
        // Refresh user posts
        await fetchUserActivity();
      } catch (error) {
        console.error('Failed to delete post:', error);
        alert('Failed to delete post. Please try again.');
      }
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (confirm('Are you sure you want to delete this comment? This action cannot be undone.')) {
      try {
        const { error } = await supabase
          .from('comments')
          .delete()
          .eq('id', commentId);

        if (error) throw error;
        
        // Refresh user comments
        await fetchUserActivity();
      } catch (error) {
        console.error('Failed to delete comment:', error);
        alert('Failed to delete comment. Please try again.');
      }
    }
  };

  const handlePostClick = (post: Post) => {
    setSelectedPost(post);
  };

  const handleBackFromPost = () => {
    setSelectedPost(null);
    // Refresh user activity to get updated vote counts
    fetchUserActivity();
  };

  const validateUsername = async (username: string): Promise<boolean> => {
    if (!username.trim()) {
      setUsernameError('Username is required');
      return false;
    }
    
    if (username.length < 3 || username.length > 20) {
      setUsernameError('Username must be between 3 and 20 characters');
      return false;
    }
    
    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      setUsernameError('Username can only contain letters, numbers, and underscores');
      return false;
    }

    // Check if username is already taken (but not by current user)
    if (username !== user?.profile?.username) {
      const { data: existingProfile } = await supabase
        .from('profiles')
        .select('username')
        .eq('username', username)
        .single();

      if (existingProfile) {
        setUsernameError('Username is already taken');
        return false;
      }
    }

    setUsernameError(null);
    return true;
  };

  const handleSave = async () => {
    if (!user) return;

    // Validate username
    const isUsernameValid = await validateUsername(editingUsername);
    if (!isUsernameValid) return;

    try {
      setSaving(true);
      await updateProfile({
        username: editingUsername.trim(),
        bio: bio.trim() || null,
      });
      setEditing(false);
      setUsernameError(null);
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };
  
  const isValidUrl = (string: string) => {
    try {
      new URL(string);
      return true;
    } catch (_) {
      return false;
    }
  };

  const handleCancel = () => {
    setBio(user?.profile?.bio || '');
    setEditingUsername(user?.profile?.username || '');
    setUsernameError(null);
    setEditing(false);
  };

  const handleAvatarUploaded = async (url: string) => {
    try {
      await updateProfile({ avatar_url: url });
    } catch (error) {
      console.error('Failed to update avatar:', error);
      alert('Failed to update avatar. Please try again.');
    }
  };


  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const totalVotes = userPosts.reduce((sum, post) => sum + post.vote_count, 0) + 
                    userComments.reduce((sum, comment) => sum + comment.vote_count, 0);

  if (!user) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="text-center py-12">
          <User className="mx-auto text-gray-400 mb-4" size={64} />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Not signed in</h3>
          <p className="text-gray-600">Please sign in to view your profile</p>
        </div>
      </div>
    );
  }

  // Show post detail view if a post is selected
  if (selectedPost) {
    return (
      <PostDetailView
        post={selectedPost}
        onBack={handleBackFromPost}
        onEdit={setEditingPost}
        onDelete={handleDeletePost}
      />
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* Profile Header */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-8">
        <div className="p-6">
          <div className="flex items-start gap-6">
            {/* Avatar */}
            <div className="flex-shrink-0">
              <AvatarUpload
                currentAvatar={user.profile?.avatar_url}
                onAvatarUploaded={(url, publicId) => handleAvatarUploaded(url)}
                size="lg"
              />
            </div>

            {/* Profile Info */}
            <div className="flex-1">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900 mb-1">
                    {user.profile?.username || 'Anonymous User'}
                  </h1>
                  <p className="text-gray-600">{user.email || 'No email'}</p>
                </div>

                <button
                  onClick={() => setEditing(true)}
                  className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <Edit size={16} />
                  Edit Profile
                </button>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                <div className="flex items-center gap-2">
                  <Star className="text-amber-500" size={20} />
                  <div>
                    <p className="font-semibold text-gray-900">
                      {user.profile?.reputation_score || 0}
                    </p>
                    <p className="text-sm text-gray-600">Reputation</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <MessageSquare className="text-indigo-500" size={20} />
                  <div>
                    <p className="font-semibold text-gray-900">{userPosts.length}</p>
                    <p className="text-sm text-gray-600">Posts</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <TrendingUp className="text-emerald-500" size={20} />
                  <div>
                    <p className="font-semibold text-gray-900">{totalVotes}</p>
                    <p className="text-sm text-gray-600">Total Votes</p>
                  </div>
                </div>
              </div>

              {/* Bio */}
              <div>
                <h3 className="font-medium text-gray-900 mb-2">Bio</h3>
                <p className="text-gray-700">
                  {user.profile?.bio || 'No bio yet. Tell the community about yourself!'}
                </p>
              </div>

              {/* Member since */}
              <div className="flex items-center gap-2 mt-4 text-sm text-gray-500">
                <Calendar size={16} />
                <span>
                  Member since {formatDate(user.profile?.created_at || '')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Activity Sections */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="border-b border-gray-200">
          <nav className="flex">
            <button
              onClick={() => setActiveTab('posts')}
              className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'posts'
                  ? 'border-indigo-500 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Posts ({userPosts.length})
            </button>
            <button
              onClick={() => setActiveTab('comments')}
              className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'comments'
                  ? 'border-indigo-500 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Comments ({userComments.length})
            </button>
          </nav>
        </div>
        
        <div className="p-6">
          {activeTab === 'posts' ? (
            /* Posts Tab */
            <>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900">Your Posts</h2>
                {userPosts.length > 0 && (
                  <div className="text-sm text-gray-500">
                    {userPosts.reduce((sum, post) => sum + post.vote_count, 0)} total votes
                  </div>
                )}
              </div>
              {loading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="animate-pulse">
                      <div className="h-4 bg-gray-200 rounded mb-2"></div>
                      <div className="h-3 bg-gray-200 rounded w-3/4"></div>
                    </div>
                  ))}
                </div>
              ) : userPosts.length === 0 ? (
                <div className="text-center py-8">
                  <MessageSquare className="mx-auto text-gray-400 mb-3" size={48} />
                  <p className="text-gray-500">No posts yet</p>
                  <p className="text-sm text-gray-400 mt-1">Share your knowledge with the community!</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {userPosts.map((post) => (
                    <div key={post.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-shadow">
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-medium text-gray-900 line-clamp-2 flex-1">
                          <button
                            onClick={() => handlePostClick(post)}
                            className="text-left hover:text-indigo-600 transition-colors"
                          >
                            {post.title}
                          </button>
                        </h4>
                        <div className="flex items-center gap-1 ml-4">
                          <button
                            onClick={() => setEditingPost(post)}
                            className="p-1 text-gray-400 hover:text-indigo-600 transition-colors"
                            title="Edit post"
                          >
                            <Edit size={14} />
                          </button>
                          <button
                            onClick={() => handleDeletePost(post.id)}
                            className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                            title="Delete post"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                      <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                        {post.content.replace(/!\[.*?\]\(.*?\)/g, '').trim()}
                      </p>
                      
                      {/* Show first image if available */}
                      {(() => {
                        const imageMatch = post.content.match(/!\[.*?\]\((.*?)\)/);
                        if (imageMatch) {
                          return (
                            <div className="mb-3">
                              <img
                                src={imageMatch[1]}
                                alt="Post image"
                                className="w-full h-32 object-cover rounded-lg"
                                loading="lazy"
                              />
                            </div>
                          );
                        }
                        return null;
                      })()}
                      
                      {/* Tags */}
                      {post.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-3">
                          {post.tags.slice(0, 3).map((tag, index) => (
                            <span
                              key={index}
                              className="px-2 py-1 bg-indigo-100 text-indigo-800 text-xs rounded"
                            >
                              {tag}
                            </span>
                          ))}
                          {post.tags.length > 3 && (
                            <span className="text-xs text-gray-400">
                              +{post.tags.length - 3} more
                            </span>
                          )}
                        </div>
                      )}
                      
                      <div className="flex items-center justify-between text-sm text-gray-500">
                        <div className="flex items-center gap-4">
                          <span>{formatDate(post.created_at)}</span>
                          <span className="flex items-center gap-1">
                            <ThumbsUp size={12} />
                            {post.vote_count}
                          </span>
                          <span className="flex items-center gap-1">
                            <MessageSquare size={12} />
                            {post.comment_count || 0}
                          </span>
                          {post.updated_at !== post.created_at && (
                            <span className="text-xs italic">edited</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            /* Comments Tab */
            <>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900">Your Comments</h2>
                {userComments.length > 0 && (
                  <div className="text-sm text-gray-500">
                    {userComments.reduce((sum, comment) => sum + comment.vote_count, 0)} total votes
                  </div>
                )}
              </div>
              {loading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="animate-pulse">
                      <div className="h-3 bg-gray-200 rounded mb-2"></div>
                      <div className="h-3 bg-gray-200 rounded w-2/3 mb-2"></div>
                      <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                    </div>
                  ))}
                </div>
              ) : userComments.length === 0 ? (
                <div className="text-center py-8">
                  <MessageSquare className="mx-auto text-gray-400 mb-3" size={48} />
                  <p className="text-gray-500">No comments yet</p>
                  <p className="text-sm text-gray-400 mt-1">Join the conversation on posts!</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {userComments.map((comment) => (
                    <div key={comment.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-shadow">
                      <div className="flex items-start justify-between mb-2">
                        <p className="text-gray-800 text-sm line-clamp-3 flex-1">
                        {comment.content}
                      </p>
                        <button
                          onClick={() => handleDeleteComment(comment.id)}
                          className="p-1 text-gray-400 hover:text-red-600 transition-colors ml-2"
                          title="Delete comment"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                      <div className="flex items-center justify-between text-xs text-gray-500">
                        <div className="flex items-center gap-3">
                          <span className="font-medium text-indigo-600">
                            on: {(comment as any).posts?.title || 'Unknown Post'}
                          </span>
                          <span>{formatDate(comment.created_at)}</span>
                          <span className="flex items-center gap-1">
                            <ThumbsUp size={10} />
                            {comment.vote_count}
                          </span>
                          {comment.updated_at !== comment.created_at && (
                            <span className="italic">edited</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-2">
              <Award className="text-purple-500" size={24} />
              <h3 className="font-semibold text-gray-900">Engagement</h3>
            </div>
            <p className="text-2xl font-bold text-gray-900">{userPosts.length + userComments.length}</p>
            <p className="text-sm text-gray-600">Total contributions</p>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-2">
              <ThumbsUp className="text-emerald-500" size={24} />
              <h3 className="font-semibold text-gray-900">Votes Received</h3>
            </div>
            <p className="text-2xl font-bold text-gray-900">{totalVotes}</p>
            <p className="text-sm text-gray-600">Community appreciation</p>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-2">
              <Star className="text-amber-500" size={24} />
              <h3 className="font-semibold text-gray-900">Rank</h3>
            </div>
            <p className="text-2xl font-bold text-gray-900">
              {user.profile?.reputation_score || 0 > 100 ? 'Expert' : 
               user.profile?.reputation_score || 0 > 50 ? 'Contributor' : 
               user.profile?.reputation_score || 0 > 10 ? 'Member' : 'Newcomer'}
            </p>
            <p className="text-sm text-gray-600">Community status</p>
        </div>
      </div>

      {/* Edit Profile Modal */}
      {editing && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-gray-900">Edit Profile</h2>
              <button
                onClick={handleCancel}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Username
                </label>
                <input
                  type="text"
                  value={editingUsername}
                  onChange={(e) => {
                    setEditingUsername(e.target.value);
                    setUsernameError(null);
                  }}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${
                    usernameError ? 'border-red-300' : 'border-gray-300'
                  }`}
                  placeholder="Enter your username"
                  minLength={3}
                  maxLength={20}
                />
                {usernameError && (
                  <p className="text-xs text-red-600 mt-1">{usernameError}</p>
                )}
                <p className="text-xs text-gray-500 mt-1">
                  Username must be 3-20 characters long and contain only letters, numbers, and underscores
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Bio
                </label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-vertical"
                  placeholder="Tell the community about yourself..."
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={handleCancel}
                className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <Save size={16} />
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Post Modal */}
      <PostModal
        isOpen={!!editingPost}
        onClose={() => setEditingPost(null)}
        onSubmit={handleEditPost}
        post={editingPost}
        title="Edit Post"
      />
    </div>
  );
}