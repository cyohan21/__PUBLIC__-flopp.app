import express from 'express';
import { verifyToken, updateNotificationPreferences } from '../controllers/authController';

const router = express.Router();

// Notification preferences route
router.post('/notification-preferences', verifyToken, updateNotificationPreferences);

export default router;