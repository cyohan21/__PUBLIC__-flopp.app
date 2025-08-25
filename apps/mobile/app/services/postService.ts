import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL = 'https://server.flopp.app';

export interface PollOption {
  text: string;
}

export interface Poll {
  question: string;
  options: PollOption[];
  allowMultipleVotes?: boolean;
  expiresAt?: string;
}

export interface CreatePostRequest {
  text: string;
  mediaUrls: string[];
  poll?: Poll;
  location?: {
    latitude: number;
    longitude: number;
    name?: string;
  };
}

export interface PostResponse {
  success: boolean;
  post?: {
    _id: string;
    userId: string;
    text: string;
    mediaUrls: string[];
    createdAt: string;
    updatedAt: string;
    likes: string[];
    comments: any[];
    likeCount: number;
    commentCount: number;
    isLikedByCurrentUser?: boolean;
    isBookmarkedByCurrentUser?: boolean;
    user: {
      id: string;
      name: string;
      username?: string;
    };
  };
  error?: string;
}

export interface GetPostsResponse {
  success: boolean;
  posts?: any[];
  pagination?: {
    currentPage: number;
    totalPages: number;
    totalPosts: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
  error?: string;
}

// Get auth token from storage
const getAuthToken = async (): Promise<string | null> => {
  try {
    console.log('Auth token:', await AsyncStorage.getItem('authToken'));
    return await AsyncStorage.getItem('authToken');
  } catch (error) {
    console.error('Error getting auth token:', error);
    return null;
  }
};

function isJsonResponse(response: Response): boolean {
  const contentType = response.headers.get('content-type') || '';
  return contentType.toLowerCase().includes('application/json');
}

async function parseResponseSafely<T = any>(response: Response): Promise<T> {
  if (isJsonResponse(response)) {
    return response.json() as Promise<T>;
  }
  const text = await response.text();
  throw new Error(`Unexpected ${response.status} ${response.statusText}; non-JSON response: ${text.slice(0, 200)}`);
}

// Create a new post
export const createPost = async (postData: CreatePostRequest): Promise<PostResponse> => {
  try {
    const token = await getAuthToken();
    if (!token) {
      throw new Error('Authentication token not found');
    }

    const response = await fetch(`${API_BASE_URL}/api/posts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(postData),
    });

    if (!response.ok) {
      const errorData = await (isJsonResponse(response) ? response.json() : response.text()).catch(() => ({} as any));
      const message = typeof errorData === 'string' ? errorData.slice(0, 200) : errorData.error || 'Failed to create post';
      throw new Error(message);
    }

    const data = await parseResponseSafely<PostResponse>(response);
    return data;

  } catch (error) {
    console.error('Error creating post:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create post'
    };
  }
};

// Get posts (feed/timeline)
export const getPosts = async (page: number = 1, limit: number = 20, userId?: string): Promise<GetPostsResponse> => {
  try {
    const token = await getAuthToken();
    if (!token) {
      throw new Error('Authentication token not found');
    }

    let url = `${API_BASE_URL}/api/posts?page=${page}&limit=${limit}`;
    if (userId) {
      url += `&userId=${userId}`;
    }

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const errorData = await (isJsonResponse(response) ? response.json() : response.text()).catch(() => ({} as any));
      const message = typeof errorData === 'string' ? errorData.slice(0, 200) : errorData.error || `HTTP ${response.status}: Failed to fetch posts`;
      throw new Error(message);
    }

    const data = await parseResponseSafely<GetPostsResponse>(response);
    return data;

  } catch (error) {
    console.error('Error fetching posts:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch posts'
    };
  }
};

// Get a single post by ID
export const getPostById = async (postId: string): Promise<PostResponse> => {
  try {
    const token = await getAuthToken();
    if (!token) {
      throw new Error('Authentication token not found');
    }

    const response = await fetch(`${API_BASE_URL}/api/posts/${postId}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const errorData = await (isJsonResponse(response) ? response.json() : response.text()).catch(() => ({} as any));
      const message = typeof errorData === 'string' ? errorData.slice(0, 200) : errorData.error || 'Failed to fetch post';
      throw new Error(message);
    }

    const data = await parseResponseSafely<PostResponse>(response);
    return data;

  } catch (error) {
    console.error('Error fetching post:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch post'
    };
  }
};

// Like/unlike a post
export const toggleLike = async (postId: string): Promise<{ success: boolean; isLiked?: boolean; likeCount?: number; error?: string }> => {
  try {
    const token = await getAuthToken();
    if (!token) {
      throw new Error('Authentication token not found');
    }

    const response = await fetch(`${API_BASE_URL}/api/posts/${postId}/like`, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const errorData = await (isJsonResponse(response) ? response.json() : response.text()).catch(() => ({} as any));
      const message = typeof errorData === 'string' ? errorData.slice(0, 200) : errorData.error || 'Failed to toggle like';
      throw new Error(message);
    }

    const data = await parseResponseSafely(response);
    return data as any;

  } catch (error) {
    console.error('Error toggling like:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to toggle like'
    };
  }
};

// Add a comment to a post
export const addComment = async (postId: string, text: string): Promise<{ success: boolean; comment?: any; error?: string }> => {
  try {
    const token = await getAuthToken();
    if (!token) {
      throw new Error('Authentication token not found');
    }

    const requestUrl = `${API_BASE_URL}/api/posts/${postId}/comments`;
    console.log('🔗 Making comment request to:', requestUrl);
    console.log('📝 Request payload:', { text });
    console.log('🔑 Auth token present:', !!token);
    console.log('🔑 Auth token preview:', token ? token.substring(0, 20) + '...' : 'NO TOKEN');

    const response = await fetch(requestUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ text }),
    });

    console.log('📊 Response status:', response.status, response.statusText);
    console.log('📊 Response headers:', response.headers);
    
    if (!response.ok) {
      const errorData = await (isJsonResponse(response) ? response.json() : response.text()).catch(() => ({} as any));
      const message = typeof errorData === 'string' ? errorData.slice(0, 200) : (errorData as any).error || `HTTP ${response.status}: Failed to add comment`;
      console.error('❌ Request failed with status:', response.status);
      console.error('❌ Error from server:', message);
      throw new Error(message);
    }

    const data = await parseResponseSafely(response);
    console.log('📄 Response data:', data);
    return data as any;

  } catch (error) {
    console.error('Error adding comment:', error);
    console.error('Error details:', {
      name: error instanceof Error ? error.name : 'Unknown',
      message: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : 'No stack trace'
    });
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to add comment'
    };
  }
};

// Update a comment
export const updateComment = async (
  postId: string,
  commentId: string,
  text: string
): Promise<{ success: boolean; comment?: any; error?: string }> => {
  try {
    const token = await getAuthToken();
    if (!token) {
      throw new Error('Authentication token not found');
    }

    const response = await fetch(`${API_BASE_URL}/api/posts/${postId}/comments/${commentId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ text })
    });

    if (!response.ok) {
      const errorData = await (isJsonResponse(response) ? response.json() : response.text()).catch(() => ({} as any));
      const message = typeof errorData === 'string' ? errorData.slice(0, 200) : (errorData as any).error || 'Failed to update comment';
      throw new Error(message);
    }

    const data = await parseResponseSafely(response);
    return data as any;
  } catch (error) {
    console.error('Error updating comment:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Failed to update comment' };
  }
};

// Delete a comment
export const deleteComment = async (
  postId: string,
  commentId: string
): Promise<{ success: boolean; commentId?: string; commentCount?: number; error?: string }> => {
  try {
    const token = await getAuthToken();
    if (!token) {
      throw new Error('Authentication token not found');
    }

    const response = await fetch(`${API_BASE_URL}/api/posts/${postId}/comments/${commentId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`,
      }
    });

    if (!response.ok) {
      const errorData = await (isJsonResponse(response) ? response.json() : response.text()).catch(() => ({} as any));
      const message = typeof errorData === 'string' ? errorData.slice(0, 200) : (errorData as any).error || 'Failed to delete comment';
      throw new Error(message);
    }

    const data = await parseResponseSafely(response);
    return data as any;
  } catch (error) {
    console.error('Error deleting comment:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Failed to delete comment' };
  }
};
// Delete a post
export const deletePost = async (postId: string): Promise<{ success: boolean; error?: string }> => {
  try {
    const token = await getAuthToken();
    if (!token) {
      throw new Error('Authentication token not found');
    }

    const response = await fetch(`${API_BASE_URL}/api/posts/${postId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const errorData = await (isJsonResponse(response) ? response.json() : response.text()).catch(() => ({} as any));
      const message = typeof errorData === 'string' ? errorData.slice(0, 200) : (errorData as any).error || 'Failed to delete post';
      throw new Error(message);
    }

    const data = await parseResponseSafely(response);
    return data as any;

  } catch (error) {
    console.error('Error deleting post:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete post'
    };
  }
};

// Update only the text of a post
export const updatePostText = async (
  postId: string,
  text: string
): Promise<{ success: boolean; post?: any; error?: string }> => {
  try {
    const token = await getAuthToken();
    if (!token) {
      throw new Error('Authentication token not found');
    }

    const response = await fetch(`${API_BASE_URL}/api/posts/${postId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ text })
    });

    if (!response.ok) {
      const errorData = await (isJsonResponse(response) ? response.json() : response.text()).catch(() => ({} as any));
      const message = typeof errorData === 'string' ? errorData.slice(0, 200) : (errorData as any).error || 'Failed to update post';
      throw new Error(message);
    }

    const data = await parseResponseSafely(response);
    return data as any;
  } catch (error) {
    console.error('Error updating post text:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Failed to update post' };
  }
};

// Vote on a poll
export const voteOnPoll = async (
  postId: string,
  optionIds: string[]
): Promise<{ success: boolean; poll?: any; error?: string }> => {
  try {
    const token = await getAuthToken();
    if (!token) {
      throw new Error('Authentication token not found');
    }

    const response = await fetch(`${API_BASE_URL}/api/posts/${postId}/poll/vote`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ optionIds })
    });

    if (!response.ok) {
      const errorData = await (isJsonResponse(response) ? response.json() : response.text()).catch(() => ({} as any));
      const message = typeof errorData === 'string' ? errorData.slice(0, 200) : (errorData as any).error || 'Failed to vote on poll';
      throw new Error(message);
    }

    const data = await parseResponseSafely(response);
    return data as any;
  } catch (error) {
    console.error('Error voting on poll:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Failed to vote on poll' };
  }
};

export default {
  createPost,
  getPosts,
  getPostById,
  toggleLike,
  addComment,
  updateComment,
  deleteComment,
  deletePost,
  updatePostText,
  voteOnPoll
};