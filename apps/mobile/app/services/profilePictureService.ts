import storage from '@react-native-firebase/storage';
import auth from '@react-native-firebase/auth';
import { updateProfilePicture } from './userService';

// Ensure Firebase auth for storage access
const ensureFirebaseAuth = async (): Promise<void> => {
  const currentUser = auth().currentUser;
  console.log('Current Firebase user:', currentUser?.uid);
  
  if (!currentUser) {
    console.log('No Firebase user found, attempting anonymous sign-in...');
    try {
      const result = await auth().signInAnonymously();
      console.log('Anonymous sign-in successful:', result.user.uid);
    } catch (error) {
      console.error('Anonymous sign-in failed:', error);
      throw error;
    }
  } else {
    console.log('Firebase user already authenticated:', currentUser.uid);
  }
};

// Generate unique filename for profile picture
const generateProfilePictureFilename = (userId: string): string => {
  const timestamp = Date.now();
  const randomSuffix = Math.random().toString(36).substring(2, 8);
  return `profile_${userId}_${timestamp}_${randomSuffix}.jpg`;
};

// Upload profile picture to Firebase Storage
export const uploadProfilePicture = async (
  imageUri: string,
  userId: string,
  onProgress?: (progress: number) => void
): Promise<string> => {
  try {
    console.log('Uploading profile picture for user:', userId);
    console.log('Image URI:', imageUri);
    
    // Ensure we have Firebase auth for storage access
    await ensureFirebaseAuth();
    
    const filename = generateProfilePictureFilename(userId);
    // Use a more permissive path structure for development
    const storagePath = `uploads/profile-pictures/${filename}`;
    
    console.log('Storage path:', storagePath);
    
    // Create storage reference
    const reference = storage().ref(storagePath);
    
    // Upload file with progress tracking
    const uploadTask = reference.putFile(imageUri);
    
    // Track upload progress
    if (onProgress) {
      uploadTask.on('state_changed', (snapshot) => {
        const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        onProgress(progress);
      });
    }
    
    // Wait for upload completion
    await uploadTask;
    console.log('Profile picture upload completed successfully');
    
    // Get download URL
    const downloadURL = await reference.getDownloadURL();
    console.log('Profile picture download URL obtained:', downloadURL);
    
    return downloadURL;
    
  } catch (error) {
    console.error('Error uploading profile picture:', error);
    throw new Error(`Failed to upload profile picture: ${error instanceof Error ? error.message : String(error)}`);
  }
};

// Upload profile picture and update user profile
export const uploadAndSetProfilePicture = async (
  imageUri: string,
  userId: string,
  onProgress?: (progress: number) => void
): Promise<{ success: boolean; imageUrl?: string; error?: string }> => {
  try {
    // Upload image to Firebase Storage
    const imageUrl = await uploadProfilePicture(imageUri, userId, onProgress);
    
    // Update user profile with new image URL
    const updateResponse = await updateProfilePicture(imageUrl);
    
    if (updateResponse.success) {
      return {
        success: true,
        imageUrl
      };
    } else {
      return {
        success: false,
        error: updateResponse.error || 'Failed to update profile'
      };
    }
    
  } catch (error) {
    console.error('Error in uploadAndSetProfilePicture:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to upload profile picture'
    };
  }
};

// Delete profile picture from Firebase Storage
export const deleteProfilePicture = async (imageUrl: string): Promise<void> => {
  try {
    const reference = storage().refFromURL(imageUrl);
    await reference.delete();
    console.log('Profile picture deleted successfully');
  } catch (error) {
    console.warn('Failed to delete profile picture:', error);
    // Don't throw error as this is a cleanup operation
  }
};

export default {
  uploadProfilePicture,
  uploadAndSetProfilePicture,
  deleteProfilePicture
};