import React, { useState } from 'react';
import { Sparkles, Loader2 } from 'lucide-react';

interface AISummaryButtonProps {
  postContent: string;
  comments: any[];
}

export function AISummaryButton({ postContent, comments }: AISummaryButtonProps) {
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<string | null>(null);
  const [showSummary, setShowSummary] = useState(false);

  const generateSummary = async () => {
    setLoading(true);
    try {
      // Simulate AI summary generation
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      const commentCount = comments.length;
      const topComment = comments
        .sort((a, b) => b.vote_count - a.vote_count)[0]?.content || 'No comments yet.';
      const avgVoteCount = comments.length > 0 ? 
        comments.reduce((sum, c) => sum + c.vote_count, 0) / comments.length : 0;
      const totalVotes = comments.reduce((sum, c) => sum + Math.abs(c.vote_count), 0);
      
      const mockSummary = `**Post Summary:**
${postContent.substring(0, 150)}${postContent.length > 150 ? '...' : ''}

**Discussion Highlights:**
• ${commentCount} ${commentCount === 1 ? 'comment' : 'comments'} in the discussion
• Average comment score: ${avgVoteCount.toFixed(1)} points
• Total community votes: ${totalVotes}
• ${topComment ? `Top comment: "${topComment.substring(0, 80)}${topComment.length > 80 ? '...' : ''}"` : 'No comments to highlight yet'}
• Engagement level: ${commentCount > 5 ? 'High' : commentCount > 2 ? 'Medium' : commentCount > 0 ? 'Low' : 'None'}

**Key Takeaways:**
• ${commentCount > 3 ? 'Active community discussion with diverse viewpoints' : commentCount > 1 ? 'Growing discussion with multiple perspectives' : commentCount === 1 ? 'Initial community response received' : 'Awaiting community engagement'}
• ${avgVoteCount > 1 ? 'High-quality discussion with well-received comments' : avgVoteCount > 0 ? 'Positive community feedback overall' : 'Mixed or neutral community response'}
• ${totalVotes > 5 ? 'Strong community participation in voting' : totalVotes > 0 ? 'Some community voting activity' : 'Limited voting engagement so far'}`;

      setSummary(mockSummary);
      setShowSummary(true);
    } catch (error) {
      console.error('Failed to generate summary:', error);
      alert('Failed to generate AI summary. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mb-6">
      <button
        onClick={generateSummary}
        disabled={loading}
        className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg hover:from-purple-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
      >
        {loading ? (
          <Loader2 className="animate-spin" size={16} />
        ) : (
          <Sparkles size={16} />
        )}
        {loading ? 'Generating Summary...' : 'Summarize with AI'}
      </button>

      {showSummary && summary && (
        <div className="mt-4 p-4 bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-200 rounded-lg">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="text-purple-600" size={18} />
            <h3 className="font-semibold text-purple-900">AI Summary</h3>
          </div>
          <div className="prose prose-sm max-w-none text-gray-700">
            {summary.split('\n').map((line, index) => (
              <p key={index} className="mb-2 last:mb-0">
                {line.startsWith('**') && line.endsWith('**') ? (
                  <strong className="text-purple-900">{line.slice(2, -2)}</strong>
                ) : line.startsWith('• ') ? (
                  <span className="block ml-4">• {line.slice(2)}</span>
                ) : (
                  line
                )}
              </p>
            ))}
          </div>
          <button
            onClick={() => setShowSummary(false)}
            className="mt-3 text-sm text-purple-600 hover:text-purple-700 transition-colors"
          >
            Hide Summary
          </button>
        </div>
      )}
    </div>
  );
}