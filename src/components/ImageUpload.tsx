import React, { useState, useRef } from 'react';
import { Upload, X, Image, Loader2, AlertCircle } from 'lucide-react';
import { cloudinaryService } from '../lib/cloudinary';
import { useAuth } from '../context/AuthContext';

interface ImageUploadProps {
  onImageUploaded: (url: string, publicId: string) => void;
  onImageRemoved?: (url: string, publicId: string) => void;
  maxImages?: number;
  currentImages?: Array<{ url: string; publicId: string }>;
  className?: string;
}

export function ImageUpload({ 
  onImageUploaded, 
  onImageRemoved, 
  maxImages = 5, 
  currentImages = [],
  className = '' 
}: ImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { user } = useAuth();

  const handleFileSelect = async (files: FileList | null) => {
    if (!files || !user?.id) return;

    const remainingSlots = maxImages - currentImages.length;
    const filesToUpload = Array.from(files).slice(0, remainingSlots);

    if (filesToUpload.length === 0) {
      alert('No files selected or maximum images reached');
      return;
    }
    setUploading(true);

    try {
      for (let i = 0; i < filesToUpload.length; i++) {
        const file = filesToUpload[i];
        setUploadProgress(`Uploading ${i + 1} of ${filesToUpload.length}...`);
        
        console.log('Uploading file:', file.name, file.type, file.size);
        const result = await cloudinaryService.uploadPostImage(file, user.id);
        
        if (result.error) {
          console.error(`Upload failed for ${file.name}:`, result.error);
          alert(`Failed to upload ${file.name}: ${result.error}`);
        } else {
          console.log('Upload successful:', result.url);
          onImageUploaded(result.url, result.publicId);
        }
      }
    } catch (error) {
      console.error('Upload error:', error);
      alert('Failed to upload images. Please try again.');
    } finally {
      setUploading(false);
      setUploadProgress('');
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    handleFileSelect(e.dataTransfer.files);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  };

  const removeImage = async (url: string, publicId: string) => {
    try {
      // For unsigned uploads, we can't delete from Cloudinary
      // Just remove from UI
      onImageRemoved?.(url, publicId);
    } catch (error) {
      console.error('Failed to remove image:', error);
      onImageRemoved?.(url, publicId);
    }
  };

  const canUploadMore = currentImages.length < maxImages;

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Upload Area */}
      {canUploadMore && (
        <div
          className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
            dragOver
              ? 'border-indigo-500 bg-indigo-50'
              : 'border-gray-300 hover:border-gray-400'
          }`}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => handleFileSelect(e.target.files)}
            className="hidden"
          />
          
          {uploading ? (
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="animate-spin text-indigo-600" size={32} />
              <p className="text-sm text-gray-600">{uploadProgress}</p>
              <div className="w-full max-w-xs bg-gray-200 rounded-full h-2">
                <div className="bg-indigo-600 h-2 rounded-full animate-pulse"></div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <Upload className="text-gray-400" size={32} />
              <div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-indigo-600 hover:text-indigo-700 font-medium"
                >
                  Click to upload
                </button>
                <span className="text-gray-500"> or drag and drop</span>
              </div>
              <p className="text-xs text-gray-500">
                PNG, JPG, GIF up to 10MB
              </p>
              <p className="text-xs text-gray-400">
                ({currentImages.length}/{maxImages} images)
              </p>
            </div>
          )}
        </div>
      )}

      {/* Image Preview Grid */}
      {currentImages.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {currentImages.map((image, index) => (
            <div key={index} className="relative group">
              <img
                src={image.url}
                alt={`Upload ${index + 1}`}
                className="w-full h-24 object-cover rounded-lg border border-gray-200 shadow-sm"
                loading="lazy"
              />
              <button
                type="button"
                onClick={() => removeImage(image.url, image.publicId)}
                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity shadow-lg hover:bg-red-600"
                title="Remove image"
              >
                <X size={14} />
              </button>
              {/* Cloudinary optimization indicator */}
              <div className="absolute bottom-1 left-1 bg-black bg-opacity-50 text-white text-xs px-1 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                CDN
              </div>
            </div>
          ))}
        </div>
      )}

      {!canUploadMore && (
        <div className="flex items-center justify-center gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
          <AlertCircle className="text-amber-600" size={16} />
          <p className="text-sm text-amber-700">
            Maximum of {maxImages} images reached
          </p>
        </div>
      )}
    </div>
  );
}