// API Configuration
export const API_CONFIG = {
  BASE_URL: process.env.EXPO_PUBLIC_API_URL || 'https://server.flopp.app',
  ENDPOINTS: {
    AUTH: {
      SIGN_UP: '/api/auth/sign-up',
      SIGN_IN: '/api/auth/sign-in',
      SIGN_IN_EMAIL: '/api/auth/sign-in/email',
      SIGN_IN_PHONE_OTP: '/api/auth/sign-in/phone-otp',
      FORGET_PASSWORD: '/api/auth/forget-password',
      RESET_PASSWORD: '/api/auth/reset-password',
      CHANGE_PASSWORD: '/api/auth/change-password',
      CHANGE_EMAIL: '/api/auth/change-email',
      UPDATE_USER: '/api/auth/update-user',
      UPDATE_PRIVACY: '/api/auth/update-privacy',
      DELETE_USER: '/api/auth/delete-user',
      ME: '/api/auth/me',
      EMAIL_OTP_SEND: '/api/auth/email-otp/send-verification-otp',
      EMAIL_OTP_VERIFY: '/api/auth/email-otp/verify-email',
    },
    USER: {
      NOTIFICATION_PREFERENCES: '/api/user/notification-preferences',
      GET_BY_ID: (userId: string) => `/api/auth/user/${userId}`,
    },
    CHAT: {
      BASE: '/api/chat',
      REQUESTS: '/api/chat-requests',
      INCOMING: '/api/chat-requests/incoming',
      SENT: '/api/chat-requests/sent',
      ACCEPT: (requestId: string) => `/api/chat-requests/${requestId}/accept`,
      DECLINE: (requestId: string) => `/api/chat-requests/${requestId}/decline`,
      DELETE: (requestId: string) => `/api/chat-requests/${requestId}`,
    },
    POSTS: '/api/posts',
    FEED: '/api/feed',
    FOLLOWS: '/api/follows',
    FRIENDS: '/api/friends',
    NOTIFICATIONS: '/api/notifications',
    BOOKMARKS: '/api/bookmarks',
    FEEDBACK: '/api/feedback',
    REPORTS: '/api/reports',
    UPLOAD: '/api/upload',
  }
};

// Helper function to build full API URLs
export const buildApiUrl = (endpoint: string): string => {
  return `${API_CONFIG.BASE_URL}${endpoint}`;
};
