import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware';
import { 
  toggleBookmark, 
  getBookmarkedPosts, 
  checkBookmarkStatus 
} from '../controllers/bookmarkController';

const router = Router();

// All bookmark routes require authentication
router.use(requireAuth);

// Toggle bookmark on a post
router.post('/posts/:postId/bookmark', toggleBookmark);

// Check if a post is bookmarked
router.get('/posts/:postId/bookmark', checkBookmarkStatus);

// Get user's bookmarked posts
router.get('/bookmarks', getBookmarkedPosts);

export default router;