import storage from '@react-native-firebase/storage';
import auth from '@react-native-firebase/auth';

export interface MediaItem {
  uri: string;
  type: 'image' | 'video';
  duration?: number; // For videos
}

// Generate unique filename with timestamp and random suffix
const generateUniqueFilename = (originalUri: string, type: 'image' | 'video'): string => {
  const timestamp = Date.now();
  const randomSuffix = Math.random().toString(36).substring(2, 8);
  const extension = type === 'video' ? 'mp4' : 'jpg';
  return `${timestamp}_${randomSuffix}.${extension}`;
};

// Ensure Firebase auth for storage access
const ensureFirebaseAuth = async (): Promise<void> => {
  console.log('=== FIREBASE AUTH DEBUG ===');
  const currentUser = auth().currentUser;
  console.log('Current Firebase user:', currentUser ? 'exists' : 'null');
  console.log('User UID:', currentUser?.uid);
  console.log('Is anonymous:', currentUser?.isAnonymous);
  
  if (!currentUser) {
    console.log('No Firebase user, signing in anonymously...');
    try {
      const result = await auth().signInAnonymously();
      console.log('Anonymous sign-in success:', result.user.uid);
    } catch (error) {
      console.error('Anonymous sign-in failed:', error);
      throw error;
    }
  }
};

// Upload single media file to Firebase Storage
export const uploadMediaFile = async (
  mediaItem: MediaItem, 
  userId: string, 
  postId: string,
  onProgress?: (progress: number) => void
): Promise<string> => {
  try {
    console.log('=== UPLOAD DEBUG ===');
    console.log('Media item:', { uri: mediaItem.uri, type: mediaItem.type });
    console.log('User ID:', userId);
    console.log('Post ID:', postId);
    
    // Ensure we have Firebase auth for storage access
    await ensureFirebaseAuth();
    
    const filename = generateUniqueFilename(mediaItem.uri, mediaItem.type);
    const folderType = mediaItem.type === 'video' ? 'videos' : 'images';
    const storagePath = `posts/${userId}/${postId}/${folderType}/${filename}`;
    
    console.log('Storage path:', storagePath);
    console.log('Generated filename:', filename);
    
    // Create storage reference
    const reference = storage().ref(storagePath);
    console.log('Storage reference created');
    
    // Upload file with progress tracking
    console.log('Starting upload...');
    const uploadTask = reference.putFile(mediaItem.uri);
    
    // Track upload progress
    if (onProgress) {
      uploadTask.on('state_changed', (snapshot) => {
        const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        onProgress(progress);
      });
    }
    
    // Wait for upload completion
    console.log('Waiting for upload completion...');
    await uploadTask;
    console.log('Upload completed successfully');
    
    // Get download URL
    console.log('Getting download URL...');
    const downloadURL = await reference.getDownloadURL();
    console.log('Download URL obtained:', downloadURL);
    return downloadURL;
    
  } catch (error) {
    console.error('=== UPLOAD ERROR DETAILS ===');
    console.error('Error uploading media file:', error);
    console.error('Error code:', (error as any)?.code);
    console.error('Error message:', (error as any)?.message);
    console.error('Error details:', JSON.stringify(error, null, 2));
    throw new Error(`Failed to upload ${mediaItem.type}: ${error instanceof Error ? error.message : String(error)}`);
  }
};

// Upload multiple media files
export const uploadMultipleMedia = async (
  mediaItems: MediaItem[],
  userId: string,
  postId: string,
  onProgress?: (overallProgress: number, currentFile: number, totalFiles: number) => void
): Promise<string[]> => {
  const uploadedUrls: string[] = [];
  const totalFiles = mediaItems.length;
  
  try {
    for (let i = 0; i < mediaItems.length; i++) {
      const mediaItem = mediaItems[i];
      
      // Upload individual file
      const url = await uploadMediaFile(
        mediaItem,
        userId,
        postId,
        (fileProgress) => {
          // Calculate overall progress
          const completedFiles = i;
          const currentFileProgress = fileProgress / 100;
          const overallProgress = ((completedFiles + currentFileProgress) / totalFiles) * 100;
          
          if (onProgress) {
            onProgress(overallProgress, i + 1, totalFiles);
          }
        }
      );
      
      uploadedUrls.push(url);
    }
    
    return uploadedUrls;
    
  } catch (error) {
    // If any upload fails, attempt to cleanup uploaded files
    console.error('Error during batch upload:', error);
    
    // Try to delete already uploaded files to avoid orphaned files
    for (const uploadedUrl of uploadedUrls) {
      try {
        const reference = storage().refFromURL(uploadedUrl);
        await reference.delete();
      } catch (cleanupError) {
        console.warn('Failed to cleanup uploaded file:', cleanupError);
      }
    }
    
    throw new Error(`Upload failed: ${error}`);
  }
};

// Delete media files from Firebase Storage
export const deleteMediaFiles = async (mediaUrls: string[]): Promise<void> => {
  try {
    const deletePromises = mediaUrls.map(async (url) => {
      try {
        const reference = storage().refFromURL(url);
        await reference.delete();
      } catch (error) {
        console.warn(`Failed to delete file: ${url}`, error);
      }
    });
    
    await Promise.all(deletePromises);
  } catch (error) {
    console.error('Error deleting media files:', error);
    throw error;
  }
};

// Get file size from Firebase Storage
export const getFileSize = async (mediaUrl: string): Promise<number> => {
  try {
    const reference = storage().refFromURL(mediaUrl);
    const metadata = await reference.getMetadata();
    return metadata.size || 0;
  } catch (error) {
    console.error('Error getting file size:', error);
    return 0;
  }
};

// Compress image before upload (optional utility)
export const compressImage = async (uri: string, quality: number = 0.8): Promise<string> => {
  // This would integrate with a compression library like react-native-image-resizer
  // For now, return the original URI
  // TODO: Implement actual image compression
  return uri;
};

export default {
  uploadMediaFile,
  uploadMultipleMedia,
  deleteMediaFiles,
  getFileSize,
  compressImage
};