import express, { RequestHandler } from 'express';
import { requireAuth } from '../middleware/authMiddleware';
import {
  createPost,
  getPosts,
  getPostById,
  getMainFeed,
  getFriendsFeed,
  toggleLike,
  addComment,
  updateComment,
  deleteComment,
  deletePost,
  updatePost,
  voteOnPoll
} from '../controllers/postController';

const router = express.Router();

// All post routes require authentication
router.use(requireAuth);

// Create a new post
router.post('/', createPost as unknown as RequestHandler);

// Get posts (feed/timeline)
// Query params: ?page=1&limit=20&userId=123 (userId optional for specific user's posts)
router.get('/', getPosts as unknown as RequestHandler);

// Get main feed (public posts from all users)
router.get('/feed/main', getMainFeed as unknown as RequestHandler);

// Get friends feed (posts from friends only)
router.get('/feed/friends', getFriendsFeed as unknown as RequestHandler);

// Get a single post by ID
router.get('/:postId', getPostById as unknown as RequestHandler);

// Like/unlike a post
router.post('/:postId/like', toggleLike as unknown as RequestHandler);

// Add a comment to a post
router.post('/:postId/comments', addComment as unknown as RequestHandler);

// Update a comment (own comment)
router.put('/:postId/comments/:commentId', updateComment as unknown as RequestHandler);

// Delete a comment (post owner or comment owner)
router.delete('/:postId/comments/:commentId', deleteComment as unknown as RequestHandler);

// Delete a post (soft delete)
router.delete('/:postId', deletePost as unknown as RequestHandler);

// Update a post (text-only)
router.put('/:postId', updatePost as unknown as RequestHandler);

// Vote on a poll
router.post('/:postId/poll/vote', voteOnPoll as unknown as RequestHandler);

export default router;