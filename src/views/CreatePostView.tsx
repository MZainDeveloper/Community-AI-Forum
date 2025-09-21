import React from 'react';
import { PostModal } from '../components/PostModal';
import { usePosts } from '../hooks/usePosts';

interface CreatePostViewProps {
  onBack: () => void;
}

export function CreatePostView({ onBack }: CreatePostViewProps) {
  const { createPost } = usePosts();

  const handleSubmit = async (title: string, content: string, tags: string[], images: string[] = []) => {
    await createPost(title, content, tags, images);
    onBack();
  };

  return (
    <PostModal
      isOpen={true}
      onClose={onBack}
      onSubmit={handleSubmit}
      post={null}
      title="Create New Post"
    />
  );
}