import React, { useState } from 'react';
import { ArrowLeft, Send, Edit, Trash2, ArrowUp, ArrowDown, User, MessageCircle, Clock, Share2 } from 'lucide-react';
import type { Post, Comment } from '../lib/supabase';
import { useComments } from '../hooks/useComments';
import { useVotes } from '../hooks/useVotes';
import { useAuth } from '../context/AuthContext';
import { CommentCard } from '../components/CommentCard';
import { AISummaryButton } from '../components/AISummaryButton';

interface PostDetailViewProps {
  post: Post;
  onBack: () => void;
  onEdit: (post: Post) => void;
  onDelete: (id: string) => void;
}

export function PostDetailView({ post, onBack, onEdit, onDelete }: PostDetailViewProps) {
  const [newComment, setNewComment] = useState('');
  const [editingComment, setEditingComment] = useState<Comment | null>(null);
  const [editCommentContent, setEditCommentContent] = useState('');
  const [voteAnimation, setVoteAnimation] = React.useState<'up' | 'down' | null>(null);
  const { comments, loading, createComment, updateComment, deleteComment } = useComments(post.id);
  const { vote, getUserVote } = useVotes();
  const { user } = useAuth();

  const userVote = getUserVote(post.id, 'post');
  const isAuthor = user?.id === post.author_id;

  const handleVote = async (voteType: 'up' | 'down') => {
    if (!user) return;
    try {
      setVoteAnimation(voteType);
      await vote(post.id, 'post', voteType);
      
      // Clear animation after a short delay
      setTimeout(() => setVoteAnimation(null), 300);
    } catch (err) {
      console.error('Failed to vote:', err);
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    try {
      await createComment(newComment);
      setNewComment('');
    } catch (error) {
      console.error('Failed to create comment:', error);
    }
  };

  const handleEditComment = (comment: Comment) => {
    setEditingComment(comment);
    setEditCommentContent(comment.content);
  };

  const handleUpdateComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingComment || !editCommentContent.trim()) return;

    try {
      await updateComment(editingComment.id, editCommentContent);
      setEditingComment(null);
      setEditCommentContent('');
    } catch (error) {
      console.error('Failed to update comment:', error);
      alert('Failed to update comment. Please try again.');
    }
  };

  const handleDeleteComment = async (id: string) => {
    if (confirm('Are you sure you want to delete this comment? This action cannot be undone.')) {
      try {
        await deleteComment(id);
      } catch (error) {
        console.error('Failed to delete comment:', error);
        alert('Failed to delete comment. Please try again.');
      }
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: post.title,
          text: post.content.substring(0, 100) + '...',
          url: window.location.href,
        });
      } catch (err) {
        // User cancelled sharing
      }
    } else {
      // Fallback: copy to clipboard
      try {
        await navigator.clipboard.writeText(window.location.href);
        alert('Link copied to clipboard!');
      } catch (err) {
        console.error('Failed to copy link:', err);
      }
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* Header */}
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-indigo-600 hover:text-indigo-700 mb-6 transition-colors"
      >
        <ArrowLeft size={20} />
        Back to Feed
      </button>

      {/* Post */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-8">
        <div className="p-6">
          <div className="flex items-start gap-4">
            {/* Vote buttons */}
            <div className="flex flex-col items-center gap-1 min-w-[40px]">
              <button
                onClick={() => handleVote('up')}
                disabled={!user}
                className={`p-2 rounded-lg transition-all duration-200 transform ${
                  userVote?.vote_type === 'up'
                    ? 'text-emerald-600 bg-emerald-100 shadow-sm'
                    : 'text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 hover:scale-110'
                } ${voteAnimation === 'up' ? 'scale-125 bg-emerald-200' : ''} disabled:opacity-50 disabled:cursor-not-allowed`}
                title={!user ? 'Sign in to vote' : userVote?.vote_type === 'up' ? 'Remove upvote' : 'Upvote this post'}
              >
                <ArrowUp size={24} />
              </button>
              <span className={`font-bold text-xl px-3 py-1 rounded-lg ${
                post.vote_count > 0 ? 'text-emerald-600' : 
                post.vote_count < 0 ? 'text-red-600' : 'text-gray-600'
              }`}>
                {post.vote_count}
              </span>
              <button
                onClick={() => handleVote('down')}
                disabled={!user}
                className={`p-2 rounded-lg transition-all duration-200 transform ${
                  userVote?.vote_type === 'down'
                    ? 'text-red-600 bg-red-100 shadow-sm'
                    : 'text-gray-400 hover:text-red-600 hover:bg-red-50 hover:scale-110'
                } ${voteAnimation === 'down' ? 'scale-125 bg-red-200' : ''} disabled:opacity-50 disabled:cursor-not-allowed`}
                title={!user ? 'Sign in to vote' : userVote?.vote_type === 'down' ? 'Remove downvote' : 'Downvote this post'}
              >
                <ArrowDown size={24} />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1">
              <div className="flex items-start justify-between mb-4">
                <h1 className="text-2xl font-bold text-gray-900">{post.title}</h1>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleShare}
                    className="p-2 text-gray-400 hover:text-indigo-600 transition-colors"
                    title="Share post"
                  >
                    <Share2 size={18} />
                  </button>
                  {isAuthor && (
                    <>
                    <button
                      onClick={() => onEdit(post)}
                      className="p-2 text-gray-400 hover:text-indigo-600 transition-colors rounded"
                      title="Edit post"
                    >
                      <Edit size={18} />
                    </button>
                    <button
                      onClick={() => onDelete(post.id)}
                      className="p-2 text-gray-400 hover:text-red-600 transition-colors rounded"
                      title="Delete post"
                    >
                      <Trash2 size={18} />
                    </button>
                    </>
                  )}
                </div>
              </div>

              <div className="prose max-w-none mb-4">
                <div 
                  className="text-gray-700 whitespace-pre-wrap"
                  dangerouslySetInnerHTML={{
                    __html: post.content
                      .replace(/!\[.*?\]\((.*?)\)/g, '<img src="$1" alt="Image" class="max-w-full h-auto rounded-lg my-4 shadow-sm" loading="lazy" />')
                      .replace(/\n/g, '<br />')
                  }}
                />
              </div>

              {/* Tags */}
              {post.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {post.tags.map((tag, index) => (
                    <span
                      key={index}
                      className="px-3 py-1 bg-indigo-100 text-indigo-800 text-sm rounded-full"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              {/* Meta information */}
              <div className="flex items-center gap-4 text-sm text-gray-500 pb-4 border-b border-gray-200">
                <div className="flex items-center gap-2">
                  {post.profiles?.avatar_url ? (
                    <img
                      src={post.profiles.avatar_url}
                      alt={post.profiles.username}
                      className="w-6 h-6 rounded-full"
                    />
                  ) : (
                    <User size={20} className="text-gray-400" />
                  )}
                  <span className="font-medium">{post.profiles?.username}</span>
                  <span className="mx-1">•</span>
                  <span className="text-amber-600 font-medium">{post.profiles?.reputation_score} points</span>
                </div>
                <div className="flex items-center gap-1">
                  <Clock size={16} />
                  <span>{formatDate(post.created_at)}</span>
                </div>
                <div className="flex items-center gap-1">
                  <MessageCircle size={16} />
                  <span>{comments.length} comments</span>
                </div>
                {post.updated_at !== post.created_at && (
                  <span className="text-xs italic">
                    (edited {formatDate(post.updated_at)})
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Comments Section */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-6">
          {/* AI Summary */}
          <AISummaryButton postContent={post.content} comments={comments} />
          
          <h2 className="text-xl font-semibold text-gray-900 mb-6">
            Comments ({comments.length})
          </h2>

          {/* Add Comment Form */}
          {user ? (
            <form onSubmit={handleSubmitComment} className="mb-8">
              <div className="flex gap-3">
                {user.profile?.avatar_url ? (
                  <img
                    src={user.profile.avatar_url}
                    alt={user.profile.username}
                    className="w-8 h-8 rounded-full flex-shrink-0"
                  />
                ) : (
                  <User size={32} className="text-gray-400 flex-shrink-0" />
                )}
                <div className="flex-1">
                  <textarea
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Share your thoughts..."
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-vertical"
                  />
                  <div className="flex justify-end mt-3">
                    <button
                      type="submit"
                      disabled={!newComment.trim()}
                      className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <Send size={16} />
                      Post Comment
                    </button>
                  </div>
                </div>
              </div>
            </form>
          ) : (
            <div className="mb-8 p-4 bg-gray-50 rounded-lg text-center">
              <p className="text-gray-600">Sign in to join the discussion</p>
            </div>
          )}

          {/* Comments List */}
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-gray-50 rounded-lg p-4">
                  <div className="animate-pulse">
                    <div className="h-4 bg-gray-200 rounded mb-2"></div>
                    <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : comments.length === 0 ? (
            <div className="text-center py-8">
              <MessageCircle className="mx-auto text-gray-400 mb-3" size={48} />
              <h3 className="text-lg font-medium text-gray-900 mb-1">No comments yet</h3>
              <p className="text-gray-500">Be the first to share your thoughts!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {comments.map((comment) => (
                <div key={comment.id}>
                  {editingComment?.id === comment.id ? (
                    <form onSubmit={handleUpdateComment} className="bg-gray-50 rounded-lg p-4">
                      <textarea
                        value={editCommentContent}
                        onChange={(e) => setEditCommentContent(e.target.value)}
                        rows={3}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-vertical"
                      />
                      <div className="flex justify-end gap-2 mt-3">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingComment(null);
                            setEditCommentContent('');
                          }}
                          className="px-3 py-1 text-gray-600 border border-gray-300 rounded hover:bg-gray-50 transition-colors text-sm"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-3 py-1 bg-indigo-600 text-white rounded hover:bg-indigo-700 transition-colors text-sm"
                        >
                          Save
                        </button>
                      </div>
                    </form>
                  ) : (
                    <CommentCard
                      comment={comment}
                      onEdit={handleEditComment}
                      onDelete={handleDeleteComment}
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}