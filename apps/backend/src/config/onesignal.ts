import axios from 'axios';

const ONESIGNAL_APP_ID = process.env.ONESIGNAL_APP_ID;
const ONESIGNAL_REST_API_KEY = process.env.ONESIGNAL_REST_API_KEY;

if (!ONESIGNAL_APP_ID || !ONESIGNAL_REST_API_KEY) {
  console.warn('[OneSignal] Credentials not found (ONESIGNAL_APP_ID / ONESIGNAL_REST_API_KEY). Push notifications disabled.');
}

export interface OneSignalNotification {
  app_id: string;
  included_segments?: string[];
  include_player_ids?: string[];
  include_external_user_ids?: string[];
  contents: {
    en: string;
  };
  headings?: {
    en: string;
  };
  data?: Record<string, any>;
  url?: string;
  android_channel_id?: string;
  ios_sound?: string;
  android_sound?: string;
}

export class OneSignalService {
  private static baseURL = 'https://onesignal.com/api/v1';

  static async sendNotification(notification: OneSignalNotification) {
    if (!ONESIGNAL_APP_ID || !ONESIGNAL_REST_API_KEY) {
      console.warn('[OneSignal] Not configured, skipping notification. Payload:', notification);
      return null;
    }

    try {
      console.log('[OneSignal] Sending notification payload:', JSON.stringify({ ...notification, app_id: ONESIGNAL_APP_ID }, null, 2));
      const response = await axios.post(
        `${this.baseURL}/notifications`,
        {
          ...notification,
          app_id: ONESIGNAL_APP_ID,
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Basic ${ONESIGNAL_REST_API_KEY}`,
          },
        }
      );

      console.log('[OneSignal] Notification sent OK:', response.data);
      return response.data;
    } catch (error: any) {
      if (error?.response) {
        console.error('[OneSignal] Error response:', error.response.status, error.response.data);
      } else {
        console.error('[OneSignal] Error sending notification:', error?.message || error);
      }
      throw error;
    }
  }

  // Send to specific users by their OneSignal player IDs
  static async sendToUsers(playerIds: string[], message: string, heading?: string, data?: Record<string, any>) {
    console.log('[OneSignal] sendToUsers playerIds:', playerIds, 'heading:', heading, 'message:', message, 'data:', data);
    return this.sendNotification({
      app_id: ONESIGNAL_APP_ID!,
      include_player_ids: playerIds,
      contents: { en: message },
      headings: heading ? { en: heading } : undefined,
      data,
    });
  }

  // Send to all users
  static async sendToAll(message: string, heading?: string, data?: Record<string, any>) {
    return this.sendNotification({
      app_id: ONESIGNAL_APP_ID!,
      included_segments: ['All'],
      contents: { en: message },
      headings: heading ? { en: heading } : undefined,
      data,
    });
  }

  // Send to users by their app user IDs
  static async sendToUserIds(userIds: string[], message: string, heading?: string, data?: Record<string, any>) {
    console.log('[OneSignal] sendToUserIds external_user_ids:', userIds, 'heading:', heading, 'message:', message, 'data:', data);
    return this.sendNotification({
      app_id: ONESIGNAL_APP_ID!,
      include_external_user_ids: userIds,
      contents: { en: message },
      headings: heading ? { en: heading } : undefined,
      data,
    });
  }
}
