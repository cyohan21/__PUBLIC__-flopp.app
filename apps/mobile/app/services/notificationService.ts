import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL = 'https://server.flopp.app/api'; // Update with your backend URL

export interface NotificationData {
  type: 'friend_request' | 'message' | 'like' | 'comment' | 'general';
  senderId?: string;
  senderName?: string;
  senderImage?: string;
  postId?: string;
  conversationId?: string;
  [key: string]: any;
}

class NotificationService {
  private async getAuthToken(): Promise<string | null> {
    return await AsyncStorage.getItem('authToken');
  }

  async registerDevice(playerId: string): Promise<boolean> {
    try {
      const token = await this.getAuthToken();
      if (!token) {
        console.error('No auth token found');
        return false;
      }

      const response = await fetch(`${API_BASE_URL}/notifications/register-device`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ playerId }),
      });

      const data = await response.json();
      return data.success;
    } catch (error) {
      console.error('Error registering device:', error);
      return false;
    }
  }

  async sendNotification(userIds: string[], message: string, heading?: string, data?: NotificationData): Promise<boolean> {
    try {
      const token = await this.getAuthToken();
      if (!token) {
        console.error('No auth token found');
        return false;
      }

      const response = await fetch(`${API_BASE_URL}/notifications/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ userIds, message, heading, data }),
      });

      const result = await response.json();
      return result.success;
    } catch (error) {
      console.error('Error sending notification:', error);
      return false;
    }
  }

  async sendToAll(message: string, heading?: string, data?: NotificationData): Promise<boolean> {
    try {
      const token = await this.getAuthToken();
      if (!token) {
        console.error('No auth token found');
        return false;
      }

      const response = await fetch(`${API_BASE_URL}/notifications/send-to-all`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ message, heading, data }),
      });

      const result = await response.json();
      return result.success;
    } catch (error) {
      console.error('Error sending notification to all:', error);
      return false;
    }
  }
}

export default new NotificationService();
