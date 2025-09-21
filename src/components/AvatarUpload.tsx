import React, { useState, useRef } from 'react';
import { Camera, User, Loader2, CheckCircle } from 'lucide-react';
import { cloudinaryService } from '../lib/cloudinary';
import { useAuth } from '../context/AuthContext';

interface AvatarUploadProps {
  currentAvatar?: string;
  onAvatarUploaded: (url: string, publicId: string) => void;
  size?: 'sm' | 'md' | 'lg';
}

export function AvatarUpload({ 
  currentAvatar, 
  onAvatarUploaded, 
  size = 'md' 
}: AvatarUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { user } = useAuth();

  const sizeClasses = {
    sm: 'w-16 h-16',
    md: 'w-24 h-24',
    lg: 'w-32 h-32'
  };

  const iconSizes = {
    sm: 16,
    md: 20,
    lg: 24
  };

  const handleFileSelect = async (files: FileList | null) => {
    if (!files || !files[0] || !user?.id) return;

    const file = files[0];
    setUploading(true);
    setUploadSuccess(false);

    try {
      const result = await cloudinaryService.uploadAvatar(file, user.id);
      
      if (result.error) {
        alert(`Failed to upload avatar: ${result.error}`);
      } else {
        onAvatarUploaded(result.url, result.publicId);
        setUploadSuccess(true);
        setTimeout(() => setUploadSuccess(false), 2000);
      }
    } catch (error) {
      console.error('Avatar upload error:', error);
      alert('Failed to upload avatar. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="relative inline-block">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => handleFileSelect(e.target.files)}
        className="hidden"
      />
      
      <div className={`${sizeClasses[size]} relative rounded-full overflow-hidden border-4 border-white shadow-lg bg-gray-100`}>
        {currentAvatar ? (
          <img
            src={currentAvatar}
            alt="Avatar"
            className="w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-gray-200 to-gray-300 flex items-center justify-center">
            <User className="text-gray-500" size={size === 'sm' ? 24 : size === 'md' ? 32 : 48} />
          </div>
        )}
        
        {/* Upload overlay */}
        <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity cursor-pointer">
          {uploading ? (
            <Loader2 className="animate-spin text-white" size={iconSizes[size]} />
          ) : uploadSuccess ? (
            <CheckCircle className="text-green-400" size={iconSizes[size]} />
          ) : (
            <Camera className="text-white" size={iconSizes[size]} />
          )}
        </div>
        
        {/* Click area */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="absolute inset-0 w-full h-full cursor-pointer"
          disabled={uploading}
          title="Click to upload new avatar"
        />
      </div>
      
      <div className="text-center mt-2">
        <p className="text-xs text-gray-500">
          {uploading ? 'Uploading...' : 'Click to change avatar'}
        </p>
        {currentAvatar && (
          <p className="text-xs text-gray-400 mt-1">
            Optimized by Cloudinary
          </p>
        )}
      </div>
    </div>
  );
}