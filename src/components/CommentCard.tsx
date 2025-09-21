import React from 'react';
import { ArrowUp, ArrowDown, Edit, Trash2, User } from 'lucide-react';
import type { Comment } from '../lib/supabase';
import { useVotes } from '../hooks/useVotes';
import { useAuth } from '../context/AuthContext';

interface CommentCardProps {
  comment: Comment;
  onEdit?: (comment: Comment) => void;
  onDelete?: (id: string) => void;
}

export function CommentCard({ comment, onEdit, onDelete }: CommentCardProps) {
  const { vote, getUserVote, loading: voteLoading } = useVotes();
  const { user } = useAuth();
  const userVote = getUserVote(comment.id, 'comment');
  const [isVoting, setIsVoting] = React.useState(false);
  const [voteAnimation, setVoteAnimation] = React.useState<'up' | 'down' | null>(null);

  const handleVote = async (voteType: 'up' | 'down') => {
    if (!user) return;
    if (isVoting) return;
    
    try {
      setIsVoting(true);
      setVoteAnimation(voteType);
      await vote(comment.id, 'comment', voteType);
      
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
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const isAuthor = user?.id === comment.author_id;

  return (
    <div className="bg-gray-50 rounded-lg p-4 transition-all hover:bg-gray-100">
      <div className="flex items-start gap-3">
        {/* Vote buttons */}
        <div className="flex flex-col items-center gap-1 min-w-[32px]">
          <button
            onClick={() => handleVote('up')}
            disabled={!user || isVoting || voteLoading}
            className={`p-1 rounded-lg transition-all duration-200 transform ${
              userVote?.vote_type === 'up'
                ? 'text-emerald-600 bg-emerald-100 shadow-sm'
                : 'text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 hover:scale-110'
            } ${voteAnimation === 'up' ? 'scale-125 bg-emerald-200' : ''} disabled:opacity-50 disabled:cursor-not-allowed`}
            title={!user ? 'Sign in to vote' : userVote?.vote_type === 'up' ? 'Remove upvote' : 'Upvote this comment'}
          >
            <ArrowUp size={16} />
          </button>
          <span className={`font-semibold text-sm px-1 py-0.5 rounded ${
            comment.vote_count > 0 ? 'text-emerald-600' : 
            comment.vote_count < 0 ? 'text-red-600' : 'text-gray-600'
          }`}>
            {comment.vote_count}
          </span>
          <button
            onClick={() => handleVote('down')}
            disabled={!user || isVoting || voteLoading}
            className={`p-1 rounded-lg transition-all duration-200 transform ${
              userVote?.vote_type === 'down'
                ? 'text-red-600 bg-red-100 shadow-sm'
                : 'text-gray-400 hover:text-red-600 hover:bg-red-50 hover:scale-110'
            } ${voteAnimation === 'down' ? 'scale-125 bg-red-200' : ''} disabled:opacity-50 disabled:cursor-not-allowed`}
            title={!user ? 'Sign in to vote' : userVote?.vote_type === 'down' ? 'Remove downvote' : 'Downvote this comment'}
          >
            <ArrowDown size={16} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1">
          <p className="text-gray-800 mb-3 whitespace-pre-wrap leading-relaxed">{comment.content}</p>
          
          <div className="flex items-center justify-between text-xs text-gray-500">
            <div className="flex items-center gap-1">
              {comment.profiles?.avatar_url ? (
                <img
                  src={comment.profiles.avatar_url}
                  alt={comment.profiles.username}
                  className="w-4 h-4 rounded-full"
                />
              ) : (
                <User size={12} className="text-gray-400" />
              )}
              <span>{comment.profiles?.username || 'Unknown User'}</span>
              <span className="mx-1">•</span>
              <span className="text-amber-600 font-medium">
                {comment.profiles?.reputation_score || 0} pts
              </span>
              <span className="mx-1">•</span>
              <span>{formatDate(comment.created_at)}</span>
              {comment.updated_at !== comment.created_at && (
                <>
                  <span className="mx-1">•</span>
                  <span className="italic">edited</span>
                </>
              )}
            </div>

            {isAuthor && (
              <div className="flex items-center gap-1">
                <button
                  onClick={() => onEdit?.(comment)}
                  className="p-1 text-gray-400 hover:text-indigo-600 transition-colors rounded"
                  title="Edit comment"
                >
                  <Edit size={12} />
                </button>
                <button
                  onClick={() => onDelete?.(comment.id)}
                  className="p-1 text-gray-400 hover:text-red-600 transition-colors rounded"
                  title="Delete comment"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}