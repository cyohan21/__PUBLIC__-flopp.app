import express from 'express';
import { verifyToken } from '../controllers/authController';
import {
  sendFriendRequest,
  getFriendRequests,
  respondToFriendRequest,
  getFriends,
  removeFriend,
  searchUsers,
  getMutualFriends,
  getUserFriends
} from '../controllers/friendController';

const router = express.Router();

// All routes require authentication
router.use(verifyToken);

// User search and discovery (put first to avoid conflicts)
router.get('/search', searchUsers as any);

// Mutual friends
router.get('/mutual/:userId', getMutualFriends as any);

// Get specific user's friends list
router.get('/user/:userId', getUserFriends as any);

// Friend requests
router.post('/requests', sendFriendRequest as any);
router.get('/requests', getFriendRequests as any);
router.put('/requests/:requestId', respondToFriendRequest as any);

// Friends management (put last as it has generic routes)
router.get('/', getFriends as any);
router.delete('/:friendId', removeFriend as any);

export default router;