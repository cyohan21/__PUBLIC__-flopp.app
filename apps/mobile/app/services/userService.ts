import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL = 'https://server.flopp.app';

export interface User {
  id: string;
  name: string;
  username?: string;
  image?: string;
}

export interface UserResponse {
  success: boolean;
  user?: User;
  error?: string;
}

// Get auth token from storage
const getAuthToken = async (): Promise<string | null> => {
  try {
    return await AsyncStorage.getItem('authToken');
  } catch (error) {
    console.error('Error getting auth token:', error);
    return null;
  }
};

// Get user by ID
export const getUserById = async (userId: string): Promise<UserResponse> => {
  try {
    const token = await getAuthToken();
    if (!token) {
      throw new Error('Authentication token not found');
    }

    const response = await fetch(`${API_BASE_URL}/api/auth/user/${userId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || data.message || 'Failed to fetch user');
    }

    return {
      success: true,
      user: data.user
    };

  } catch (error) {
    // Don't log errors for getUserById since it's expected to fail when passed a username
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch user'
    };
  }
};

// Get user by username
export const getUserByUsername = async (username: string): Promise<UserResponse> => {
  try {
    const token = await getAuthToken();
    if (!token) {
      throw new Error('Authentication token not found');
    }

    const response = await fetch(`${API_BASE_URL}/api/auth/user/username/${username}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || data.message || 'Failed to fetch user');
    }

    return {
      success: true,
      user: data.user
    };

  } catch (error) {
    console.error('Error fetching user by username:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch user'
    };
  }
};

// Update user profile picture
export const updateProfilePicture = async (imageUrl: string): Promise<UserResponse> => {
  try {
    const token = await getAuthToken();
    if (!token) {
      throw new Error('Authentication token not found');
    }

    const response = await fetch(`${API_BASE_URL}/api/auth/update-profile-picture`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ imageUrl }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || data.message || 'Failed to update profile picture');
    }

    return {
      success: true,
      user: data.user
    };

  } catch (error) {
    console.error('Error updating profile picture:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update profile picture'
    };
  }
};

export default {
  getUserById,
  getUserByUsername,
  updateProfilePicture
};