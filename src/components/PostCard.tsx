import React from 'react';
import { ArrowUp, ArrowDown, MessageCircle, Edit, Trash2, User, Clock, Eye } from 'lucide-react';
import type { Post } from '../lib/supabase';
import { useVotes } from '../hooks/useVotes';
import { useAuth } from '../context/AuthContext';

interface PostCardProps {
  post: Post;
  onEdit?: (post: Post) => void;
  onDelete?: (id: string) => void;
  onClick?: (post: Post) => void;
  showVoting?: boolean;
}

export function PostCard({ post, onEdit, onDelete, onClick, showVoting = true }: PostCardProps) {
  const { vote, getUserVote, loading: voteLoading } = useVotes();
  const { user } = useAuth();
  const userVote = getUserVote(post.id, 'post');
  const [isVoting, setIsVoting] = React.useState(false);
  const [voteAnimation, setVoteAnimation] = React.useState<'up' | 'down' | null>(null);

  const handleVote = async (voteType: 'up' | 'down') => {
    if (!user) return;
    if (isVoting) return;
    
    try {
      setIsVoting(true);
      setVoteAnimation(voteType);
      await vote(post.id, 'post', voteType);
      
      // Clear animation after a short delay
      setTimeout(() => setVoteAnimation(null), 300);
    } catch (err) {
      console.error('Failed to vote:', err);
      alert('Failed to vote. Please try again.');
    } finally {
      setIsVoting(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) {
      const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
      return `${diffInMinutes}m ago`;
    } else if (diffInHours < 24) {
      return `${diffInHours}h ago`;
    } else if (diffInHours < 168) { // 7 days
      const diffInDays = Math.floor(diffInHours / 24);
      return `${diffInDays}d ago`;
    } else {
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
      });
    }
  };

  const isAuthor = user?.id === post.author_id;

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
      <div className="p-6">
        <div className="flex items-start gap-4">
          {/* Vote buttons */}
          {showVoting && (
            <div className="flex flex-col items-center gap-1 min-w-[40px]">
            <button
              onClick={() => handleVote('up')}
              disabled={!user || isVoting || voteLoading}
              className={`p-2 rounded-lg transition-all duration-200 transform ${
                userVote?.vote_type === 'up'
                  ? 'text-emerald-600 bg-emerald-100 shadow-sm'
                  : 'text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 hover:scale-110'
              } ${voteAnimation === 'up' ? 'scale-125 bg-emerald-200' : ''} disabled:opacity-50 disabled:cursor-not-allowed`}
              title={!user ? 'Sign in to vote' : userVote?.vote_type === 'up' ? 'Remove upvote' : 'Upvote this post'}
            >
              <ArrowUp size={20} />
            </button>
            <span className={`font-bold text-lg px-2 py-1 rounded ${
              post.vote_count > 0 ? 'text-emerald-600' : 
              post.vote_count < 0 ? 'text-red-600' : 'text-gray-600'
            }`}>
              {post.vote_count}
            </span>
            <button
              onClick={() => handleVote('down')}
              disabled={!user || isVoting || voteLoading}
              className={`p-2 rounded-lg transition-all duration-200 transform ${
                userVote?.vote_type === 'down'
                  ? 'text-red-600 bg-red-100 shadow-sm'
                  : 'text-gray-400 hover:text-red-600 hover:bg-red-50 hover:scale-110'
              } ${voteAnimation === 'down' ? 'scale-125 bg-red-200' : ''} disabled:opacity-50 disabled:cursor-not-allowed`}
              title={!user ? 'Sign in to vote' : userVote?.vote_type === 'down' ? 'Remove downvote' : 'Downvote this post'}
            >
              <ArrowDown size={20} />
            </button>
          </div>
          )}

          {/* Content */}
          <div className="flex-1 min-w-0">
            <h3 
              className="text-lg font-semibold text-gray-900 mb-2 cursor-pointer hover:text-indigo-600 transition-colors"
              onClick={() => onClick?.(post)}
            >
              {post.title}
            </h3>
            
            <div className="mb-3">
              {/* Extract and display content without image markdown */}
              <p className="text-gray-700 line-clamp-3">
                {post.content.replace(/!\[.*?\]\(.*?\)/g, '').trim()}
              </p>
              
              {/* Display images from content */}
              {(() => {
                const imageMatches = post.content.match(/!\[.*?\]\((.*?)\)/g);
                if (imageMatches && imageMatches.length > 0) {
                  const firstImageMatch = imageMatches[0].match(/!\[.*?\]\((.*?)\)/);
                  if (firstImageMatch) {
                    return (
                      <div className="mt-2">
                        <img
                          src={firstImageMatch[1]}
                          alt="Post image"
                          className="max-w-full h-32 object-cover rounded-lg shadow-sm"
                          loading="lazy"
                        />
                        {imageMatches.length > 1 && (
                          <p className="text-xs text-gray-500 mt-1">
                            +{imageMatches.length - 1} more image{imageMatches.length > 2 ? 's' : ''}
                          </p>
                        )}
                      </div>
                    );
                  }
                }
                return null;
              })()}
            </div>
            
            {/* Tags */}
            {post.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-3">
                {post.tags.map((tag, index) => (
                  <span
                    key={index}
                    className="px-2 py-1 bg-indigo-100 text-indigo-800 text-xs rounded-full"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {/* Meta information */}
            <div className="flex items-center justify-between text-sm text-gray-500">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1">
                  {post.profiles?.avatar_url ? (
                    <img
                      src={post.profiles.avatar_url}
                      alt={post.profiles.username}
                      className="w-5 h-5 rounded-full"
                    />
                  ) : (
                    <User size={16} className="text-gray-400" />
                  )}
                  <span>{post.profiles?.username}</span>
                  {post.profiles?.reputation_score !== undefined && (
                    <>
                      <span className="mx-1">•</span>
                      <span className="text-amber-600 font-medium">{post.profiles.reputation_score} pts</span>
                    </>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <Clock size={14} />
                  <span>{formatDate(post.created_at)}</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1">
                  <MessageCircle size={14} className="text-gray-400" />
                  <span className="text-xs">{post.comment_count || 0}</span>
                </div>
                
                {isAuthor && (
                  <div className="flex items-center gap-1 ml-4">
                    <button
                      onClick={() => onEdit?.(post)}
                      className="p-1 text-gray-400 hover:text-indigo-600 transition-colors rounded"
                      title="Edit post"
                    >
                      <Edit size={16} />
                    </button>
                    <button
                      onClick={() => onDelete?.(post.id)}
                      className="p-1 text-gray-400 hover:text-red-600 transition-colors rounded"
                      title="Delete post"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}