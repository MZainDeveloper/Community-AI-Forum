import React from 'react';
import { Trophy, Medal, Award, User, Star, TrendingUp, Calendar } from 'lucide-react';
import { useLeaderboard } from '../hooks/useLeaderboard';

export function LeaderboardView() {
  const { leaders, loading } = useLeaderboard();
  const [timeFilter, setTimeFilter] = React.useState<'all' | 'month' | 'week'>('all');

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Trophy className="text-yellow-500" size={24} />;
      case 2:
        return <Medal className="text-gray-400" size={24} />;
      case 3:
        return <Award className="text-orange-500" size={24} />;
      default:
        return (
          <div className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center text-sm font-semibold text-gray-600">
            {rank}
          </div>
        );
    }
  };

  const getRankColor = (rank: number) => {
    switch (rank) {
      case 1:
        return 'bg-gradient-to-r from-yellow-100 to-yellow-50 border-yellow-200';
      case 2:
        return 'bg-gradient-to-r from-gray-100 to-gray-50 border-gray-200';
      case 3:
        return 'bg-gradient-to-r from-orange-100 to-orange-50 border-orange-200';
      default:
        return 'bg-white border-gray-200';
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Community Leaderboard</h1>
          <p className="text-gray-600">Top contributors ranked by reputation score</p>
        </div>

        <div className="space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="animate-pulse flex items-center gap-4">
                <div className="w-6 h-6 bg-gray-200 rounded"></div>
                <div className="w-12 h-12 bg-gray-200 rounded-full"></div>
                <div className="flex-1">
                  <div className="h-5 bg-gray-200 rounded mb-2 w-1/3"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                </div>
                <div className="h-6 bg-gray-200 rounded w-16"></div>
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
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Community Leaderboard</h1>
        <p className="text-gray-600">
          Top contributors ranked by reputation score. Earn points by creating valuable content and engaging with the community.
        </p>
        
        {/* Time Filter */}
        <div className="mt-6 flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Calendar size={16} className="text-gray-500" />
            <span className="text-sm font-medium text-gray-700">Time Period:</span>
          </div>
          <div className="flex rounded-lg border border-gray-300 overflow-hidden">
            {[
              { key: 'all', label: 'All Time' },
              { key: 'month', label: 'This Month' },
              { key: 'week', label: 'This Week' }
            ].map((option) => (
              <button
                key={option.key}
                onClick={() => setTimeFilter(option.key as any)}
                className={`px-4 py-2 text-sm font-medium transition-colors ${
                  timeFilter === option.key
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white text-gray-700 hover:bg-gray-50'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Reputation System Info */}
      <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-lg p-6 mb-8 border border-indigo-100">
        <h2 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
          <Star className="text-indigo-600" size={20} />
          How Reputation Works
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center">
              <span className="text-emerald-600 font-bold">+10</span>
            </div>
            <span className="text-gray-700">Post gets upvoted</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
              <span className="text-blue-600 font-bold">+5</span>
            </div>
            <span className="text-gray-700">Comment gets upvoted</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
              <span className="text-purple-600 font-bold">+2</span>
            </div>
            <span className="text-gray-700">You upvote others</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center">
              <span className="text-red-600 font-bold">-2</span>
            </div>
            <span className="text-gray-700">Content gets downvoted</span>
          </div>
        </div>
      </div>

      {leaders.length === 0 ? (
        <div className="text-center py-12">
          <Trophy className="mx-auto text-gray-400 mb-4" size={64} />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No leaders yet</h3>
          <p className="text-gray-600">Be the first to earn reputation points!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {leaders.map((leader, index) => {
            const rank = index + 1;
            return (
              <div
                key={leader.id}
                className={`rounded-lg border p-6 transition-all hover:shadow-md ${getRankColor(rank)}`}
              >
                <div className="flex items-center gap-4">
                  {/* Rank */}
                  <div className="flex-shrink-0">
                    {getRankIcon(rank)}
                  </div>

                  {/* Avatar */}
                  <div className="flex-shrink-0">
                    {leader.avatar_url ? (
                      <img
                        src={leader.avatar_url}
                        alt={leader.username}
                        className="w-12 h-12 rounded-full border-2 border-white shadow-sm"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center border-2 border-white shadow-sm">
                        <User className="text-gray-500" size={24} />
                      </div>
                    )}
                  </div>

                  {/* User info */}
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-semibold text-gray-900 truncate">
                      {leader.username}
                    </h3>
                    {leader.bio && (
                      <p className="text-gray-600 text-sm truncate mt-1">
                        {leader.bio}
                      </p>
                    )}
                    <div className="flex items-center gap-3 mt-2 text-xs text-gray-500">
                      <span>
                        Member since {new Date(leader.created_at).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                        })}
                      </span>
                      {rank <= 3 && (
                        <span className="flex items-center gap-1 text-amber-600">
                          <TrendingUp size={12} />
                          Top Contributor
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Reputation score */}
                  <div className="flex-shrink-0 text-right">
                    <div className="flex items-center gap-1">
                      <Star className="text-amber-500" size={16} />
                      <span className="text-lg font-bold text-gray-900">
                        {leader.reputation_score.toLocaleString()}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500">reputation</p>
                    {rank <= 3 && (
                      <div className="mt-1">
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          rank === 1 ? 'bg-yellow-100 text-yellow-800' :
                          rank === 2 ? 'bg-gray-100 text-gray-800' :
                          'bg-orange-100 text-orange-800'
                        }`}>
                          #{rank} Rank
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {leaders.length > 0 && (
        <div className="mt-8 text-center">
          <p className="text-gray-500 text-sm">
            Keep contributing to climb the leaderboard! 🚀
          </p>
        </div>
      )}
    </div>
  );
}