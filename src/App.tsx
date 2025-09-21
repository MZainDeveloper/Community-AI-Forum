import React, { useState } from 'react';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/AuthContext';
import { SetupGuide } from './components/SetupGuide';
import { Navigation } from './components/Navigation';
import { FeedView } from './views/FeedView';
import { PostDetailView } from './views/PostDetailView';
import { LeaderboardView } from './views/LeaderboardView';
import { ProfileView } from './views/ProfileView';
import { CreatePostView } from './views/CreatePostView';
import { PostModal } from './components/PostModal';
import { usePosts } from './hooks/usePosts';
import type { Post } from './lib/supabase';

// Check if Supabase is configured
const isSupabaseConfigured = () => {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  return url && key && url !== 'your_supabase_project_url' && key !== 'your_supabase_anon_key';
};

function AppContent() {
  const [currentView, setCurrentView] = useState('feed');
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const { updatePost, deletePost } = usePosts();
  const { loading: authLoading } = useAuth();

  // Handle hash-based navigation for create post
  React.useEffect(() => {
    const handleHashChange = () => {
      if (window.location.hash === '#create-post') {
        setCurrentView('create-post');
        window.location.hash = '';
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    handleHashChange(); // Check on mount

    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Show loading spinner only for initial auth load
  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  const handlePostClick = (post: Post) => {
    setSelectedPost(post);
    setCurrentView('post-detail');
  };

  const handleEditPost = async (title: string, content: string, tags: string[]) => {
    if (!editingPost) return;
    await updatePost(editingPost.id, { title, content, tags });
    setEditingPost(null);
    
    // Update the selected post if it's the same one being edited
    if (selectedPost?.id === editingPost.id) {
      setSelectedPost({ ...editingPost, title, content, tags });
    }
  };

  const handleDeletePost = async (id: string) => {
    if (confirm('Are you sure you want to delete this post?')) {
      await deletePost(id);
      if (selectedPost?.id === id) {
        setCurrentView('feed');
        setSelectedPost(null);
      }
    }
  };

  const handleNavigate = (view: string) => {
    setCurrentView(view);
    if (view !== 'post-detail') {
      setSelectedPost(null);
    }
    if (view !== 'create-post') {
      setEditingPost(null);
    }
  };

  const renderCurrentView = () => {
    switch (currentView) {
      case 'feed':
        return (
          <FeedView
            editingPost={editingPost}
            setEditingPost={setEditingPost}
            onPostClick={handlePostClick}
          />
        );
      case 'post-detail':
        return selectedPost ? (
          <PostDetailView
            post={selectedPost}
            onBack={() => setCurrentView('feed')}
            onEdit={setEditingPost}
            onDelete={handleDeletePost}
          />
        ) : (
          <FeedView
            editingPost={editingPost}
            setEditingPost={setEditingPost}
            onPostClick={handlePostClick}
          />
        );
      case 'leaderboard':
        return <LeaderboardView />;
      case 'profile':
        return <ProfileView />;
      case 'create-post':
        return <CreatePostView onBack={() => setCurrentView('feed')} />;
      default:
        return (
          <FeedView
            editingPost={editingPost}
            setEditingPost={setEditingPost}
            onPostClick={handlePostClick}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation currentView={currentView} onNavigate={handleNavigate} />
      <main>{renderCurrentView()}</main>
      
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

function App() {
  // Check if Supabase is configured at the App level
  if (!isSupabaseConfigured()) {
    return <SetupGuide />;
  }

  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;