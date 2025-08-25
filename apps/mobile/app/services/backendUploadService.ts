import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';

const API_BASE_URL = 'https://server.flopp.app';

// Get auth token from storage
const getAuthToken = async (): Promise<string | null> => {
  try {
    return await AsyncStorage.getItem('authToken');
  } catch (error) {
    console.error('Error getting auth token:', error);
    return null;
  }
};

// Upload profile picture via backend
export const uploadProfilePictureToBackend = async (
  imageUri: string,
  onProgress?: (progress: number) => void
): Promise<{ success: boolean; imageUrl?: string; user?: any; error?: string }> => {
  try {
    const token = await getAuthToken();
    if (!token) {
      throw new Error('Authentication token not found');
    }

    console.log('Uploading profile picture to backend...');
    console.log('Image URI:', imageUri);

    // Check file size first
    try {
      const fileInfo = await FileSystem.getInfoAsync(imageUri);
      if (fileInfo.exists && fileInfo.size) {
        const fileSizeMB = fileInfo.size / (1024 * 1024);
        console.log(`File size: ${fileSizeMB.toFixed(2)} MB`);
        
        if (fileSizeMB > 5) {
          return {
            success: false,
            error: `File too large (${fileSizeMB.toFixed(2)} MB). Maximum size is 5 MB.`
          };
        }
      }
    } catch (sizeError) {
      console.warn('Could not check file size:', sizeError);
    }

    // Create FormData for file upload
    const formData = new FormData();
    formData.append('profilePicture', {
      uri: imageUri,
      type: 'image/jpeg',
      name: 'profile.jpg',
    } as any);

    // Try using fetch instead of XMLHttpRequest
    const uploadUrl = `${API_BASE_URL}/api/auth/upload-profile-picture`;
    console.log('Upload URL:', uploadUrl);
    console.log('Auth token exists:', !!token);
    console.log('Starting upload with fetch...');

    try {
      const response = await fetch(uploadUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          // Don't set Content-Type - let fetch set it with boundary for FormData
        },
        body: formData,
      });

      console.log('Response status:', response.status);
      console.log('Response headers:', response.headers);

      if (response.ok) {
        const responseData = await response.json();
        console.log('Upload successful:', responseData);
        return {
          success: true,
          imageUrl: responseData.imageUrl,
          user: responseData.user
        };
      } else {
        const errorText = await response.text();
        console.error('Upload failed:', errorText);
        return {
          success: false,
          error: `Upload failed (${response.status}): ${errorText}`
        };
      }
    } catch (fetchError) {
      console.error('Fetch error:', fetchError);
      return {
        success: false,
        error: `Network error: ${fetchError instanceof Error ? fetchError.message : String(fetchError)}`
      };
    }

  } catch (error) {
    console.error('Error uploading profile picture:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Upload failed'
    };
  }
};

export default {
  uploadProfilePictureToBackend
};