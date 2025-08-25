import express from 'express';
import { 
  registerDevice, 
  sendNotification, 
  sendToAll,
  getUserNotifications,
  markNotificationsAsRead,
  getUnreadCount,
  getUserProfile
} from '../controllers/notificationController';
import { requireAuth } from '../middleware/authMiddleware';

const router = express.Router();

// Register device for push notifications
router.post('/register-device', requireAuth, registerDevice as any);

// Send notification to specific users (admin only)
router.post('/send', requireAuth, sendNotification as any);

// Send notification to all users (admin only)
router.post('/send-to-all', requireAuth, sendToAll as any);

// Get user notifications
router.get('/', requireAuth, getUserNotifications as any);

// Mark notifications as read
router.put('/mark-read', requireAuth, markNotificationsAsRead as any);

// Get unread notification count
router.get('/unread-count', requireAuth, getUnreadCount as any);

// Get user profile info
router.get('/user-profile', requireAuth, getUserProfile as any);

export default router;
