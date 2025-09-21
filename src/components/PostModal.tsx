import React, { useState, useEffect } from 'react';
import { X, Save, AlertCircle, Eye, Edit3, Image } from 'lucide-react';
import type { Post } from '../lib/supabase';
import { AIGenerateButton } from './AIGenerateButton';
import { ImageUpload } from './ImageUpload';

interface PostModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (title: string, content: string, tags: string[], images?: string[]) => Promise<void>;
  post?: Post | null;
  title: string;
}

export function PostModal({ isOpen, onClose, onSubmit, post, title }: PostModalProps) {
  const [formTitle, setFormTitle] = useState('');
  const [content, setContent] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [images, setImages] = useState<Array<{ url: string; publicId: string }>>([]);

  useEffect(() => {
    if (post) {
      setFormTitle(post.title);
      setContent(post.content);
      setTagsInput(post.tags.join(', '));
      // Extract images from content if any
      const imageRegex = /!\[.*?\]\((.*?)\)/g;
      const foundImages: Array<{ url: string; publicId: string }> = [];
      let match;
      while ((match = imageRegex.exec(post.content)) !== null) {
        // For existing posts, we don't have publicId, so use URL as fallback
        foundImages.push({ url: match[1], publicId: match[1] });
      }
      setImages(foundImages);
    } else {
      setFormTitle('');
      setContent('');
      setTagsInput('');
      setImages([]);
    }
    setError(null);
  }, [post, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    if (!formTitle.trim() || !content.trim()) {
      setError('Title and content are required');
      return;
    }
    
    if (formTitle.trim().length < 5) {
      setError('Title must be at least 5 characters long');
      return;
    }
    
    if (content.trim().length < 10) {
      setError('Content must be at least 10 characters long');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const tags = tagsInput
        .split(',')
        .map(tag => tag.trim())
        .filter(tag => tag.length > 0)
        .slice(0, 10); // Limit to 10 tags
      
      const imageUrls = images.map(img => img.url);
      await onSubmit(formTitle.trim(), content.trim(), tags, imageUrls);
      onClose();
      // Reset form
      setFormTitle('');
      setContent('');
      setTagsInput('');
      setImages([]);
      setPreviewMode(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save post');
    } finally {
      setLoading(false);
    }
  };

  const handleAIGenerate = (title: string, content: string, tags: string[]) => {
    setFormTitle(title);
    setContent(content);
    setTagsInput(tags.join(', '));
  };

  const handleImageUploaded = (url: string, publicId: string) => {
    setImages(prev => [...prev, { url, publicId }]);
    // Insert image markdown at cursor position or end of content
    const imageMarkdown = `\n\n![Image](${url})\n\n`;
    setContent(prev => prev + imageMarkdown);
  };

  const handleImageRemoved = (url: string, publicId: string) => {
    setImages(prev => prev.filter(img => img.url !== url));
    // Remove image markdown from content
    const imageMarkdown = `![Image](${url})`;
    setContent(prev => prev.replace(new RegExp(`!\\[.*?\\]\\(${url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\)`, 'g'), ''));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">{title}</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2">
              <AlertCircle className="text-red-500 flex-shrink-0" size={16} />
              <p className="text-red-700 text-sm">{error}</p>
            </div>
          )}

          {/* AI Generate Button */}
          {!post && (
            <div className="pb-4 border-b border-gray-200">
              <AIGenerateButton onGenerate={handleAIGenerate} />
            </div>
          )}

          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
              Title *
            </label>
            <input
              type="text"
              id="title"
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              placeholder="Enter post title"
              required
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="content" className="block text-sm font-medium text-gray-700">
              Content *
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewMode(false)}
                  className={`px-3 py-1 text-xs rounded transition-colors ${
                    !previewMode 
                      ? 'bg-indigo-100 text-indigo-700' 
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <Edit3 size={12} className="inline mr-1" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode(true)}
                  className={`px-3 py-1 text-xs rounded transition-colors ${
                    previewMode 
                      ? 'bg-indigo-100 text-indigo-700' 
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <Eye size={12} className="inline mr-1" />
                  Preview
                </button>
              </div>
            </div>
            
            {previewMode ? (
              <div className="w-full min-h-[200px] px-3 py-2 border border-gray-300 rounded-lg bg-gray-50">
                <div className="prose max-w-none">
                  {content ? (
                    <div className="whitespace-pre-wrap text-gray-800" dangerouslySetInnerHTML={{
                      __html: content
                        .replace(/!\[.*?\]\((.*?)\)/g, '<img src="$1" alt="Image" class="max-w-full h-auto rounded-lg my-2" />')
                        .replace(/\n/g, '<br />')
                    }}>
                    </div>
                  ) : (
                    <p className="text-gray-400 italic">Nothing to preview yet...</p>
                  )}
                </div>
              </div>
            ) : (
            <textarea
              id="content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={8}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-vertical"
              placeholder="Write your post content here..."
              required
            />
            )}
          </div>

          {/* Image Upload */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Image size={16} className="inline mr-1" />
              Images (Powered by Cloudinary)
            </label>
            <ImageUpload
              onImageUploaded={handleImageUploaded}
              onImageRemoved={handleImageRemoved}
              currentImages={images}
              maxImages={5}
            />
          </div>

          <div>
            <label htmlFor="tags" className="block text-sm font-medium text-gray-700 mb-2">
              Tags
            </label>
            <input
              type="text"
              id="tags"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              placeholder="Enter tags separated by commas (e.g., javascript, react, tutorial)"
            />
            <p className="text-xs text-gray-500 mt-1">
              Separate multiple tags with commas
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <Save size={16} />
              {loading ? 'Saving...' : 'Save Post'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}