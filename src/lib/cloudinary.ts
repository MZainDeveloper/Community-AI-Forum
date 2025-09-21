interface CloudinaryUploadResult {
  secure_url: string;
  public_id: string;
  width: number;
  height: number;
  format: string;
  resource_type: string;
  created_at: string;
  bytes: number;
}

interface UploadResponse {
  url: string;
  publicId: string;
  error?: string;
}

class CloudinaryService {
  private cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || 'dkyxjx9rr';
  private uploadUrl = `https://api.cloudinary.com/v1_1/${this.cloudName}/image/upload`;

  // Upload image to Cloudinary with multiple fallback strategies
  async uploadImage(
    file: File, 
    folder: string = 'forum',
    transformation?: string
  ): Promise<UploadResponse> {
    try {
      // Validate file
      if (!file.type.startsWith('image/')) {
        throw new Error('Only image files are allowed');
      }

      // Check file size (10MB max)
      if (file.size > 10 * 1024 * 1024) {
        throw new Error('File size must be less than 10MB');
      }

      console.log('Starting Cloudinary upload...');
      console.log('Cloud name:', this.cloudName);
      console.log('File:', file.name, file.type, file.size);

      // Try multiple upload strategies
      const strategies = [
        () => this.uploadWithPreset(file, folder, transformation, 'forum_uploads'),
        () => this.uploadWithPreset(file, folder, transformation, 'ml_default'),
        () => this.uploadUnsigned(file, folder, transformation),
        () => this.uploadBasic(file, folder, transformation)
      ];

      for (let i = 0; i < strategies.length; i++) {
        try {
          console.log(`Trying upload strategy ${i + 1}...`);
          const result = await strategies[i]();
          if (result.url) {
            console.log('Upload successful:', result.url);
            return result;
          }
        } catch (error) {
          console.log(`Strategy ${i + 1} failed:`, error);
          if (i === strategies.length - 1) {
            throw error;
          }
        }
      }

      throw new Error('All upload strategies failed');
    } catch (error) {
      console.error('Cloudinary upload error:', error);
      return {
        url: '',
        publicId: '',
        error: error instanceof Error ? error.message : 'Upload failed',
      };
    }
  }

  // Strategy 1: Upload with specific preset
  private async uploadWithPreset(
    file: File, 
    folder: string, 
    transformation?: string,
    preset: string = 'forum_uploads'
  ): Promise<UploadResponse> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', preset);
    formData.append('folder', folder);
    
    if (transformation) {
      formData.append('transformation', transformation);
    }

    const response = await fetch(this.uploadUrl, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error?.message || `HTTP ${response.status}: ${response.statusText}`);
    }

    const result: CloudinaryUploadResult = await response.json();
    return {
      url: result.secure_url,
      publicId: result.public_id,
    };
  }

  // Strategy 2: Upload unsigned (no preset)
  private async uploadUnsigned(
    file: File, 
    folder: string, 
    transformation?: string
  ): Promise<UploadResponse> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', 'forum_uploads');
    formData.append('folder', folder);
    
    if (transformation) {
      formData.append('transformation', transformation);
    }

    const response = await fetch(this.uploadUrl, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error?.message || `HTTP ${response.status}: ${response.statusText}`);
    }

    const result: CloudinaryUploadResult = await response.json();
    return {
      url: result.secure_url,
      publicId: result.public_id,
    };
  }

  // Strategy 3: Basic upload with minimal parameters
  private async uploadBasic(
    file: File, 
    folder: string, 
    transformation?: string
  ): Promise<UploadResponse> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', 'forum_uploads');

    const response = await fetch(this.uploadUrl, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error?.message || `HTTP ${response.status}: ${response.statusText}`);
    }

    const result: CloudinaryUploadResult = await response.json();
    return {
      url: result.secure_url,
      publicId: result.public_id,
    };
  }

  // Upload avatar with specific transformations
  async uploadAvatar(file: File, userId: string): Promise<UploadResponse> {
    return this.uploadImage(
      file,
      `forum/avatars/${userId}`,
      'c_fill,w_200,h_200,g_face,r_max'
    );
  }

  // Upload post image with optimization
  async uploadPostImage(file: File, userId: string): Promise<UploadResponse> {
    return this.uploadImage(
      file,
      `forum/posts/${userId}`,
      'c_limit,w_1200,h_800,q_auto,f_auto'
    );
  }

  // Generate optimized URL for existing image
  getOptimizedUrl(publicId: string, transformation: string = 'q_auto,f_auto'): string {
    return `https://res.cloudinary.com/${this.cloudName}/image/upload/${transformation}/${publicId}`;
  }

  // Test connection to Cloudinary
  async testConnection(): Promise<{ success: boolean; error?: string }> {
    try {
      // Create a small test image
      const canvas = document.createElement('canvas');
      canvas.width = 100;
      canvas.height = 100;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#4F46E5';
        ctx.fillRect(0, 0, 100, 100);
        ctx.fillStyle = 'white';
        ctx.font = '16px Arial';
        ctx.fillText('TEST', 30, 55);
      }

      const blob = await new Promise<Blob>((resolve) => {
        canvas.toBlob((blob) => resolve(blob!), 'image/png');
      });

      const testFile = new File([blob], 'test.png', { type: 'image/png' });
      const result = await this.uploadImage(testFile, 'test');
      
      return { success: !result.error };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Connection test failed' 
      };
    }
  }
}

export const cloudinaryService = new CloudinaryService();