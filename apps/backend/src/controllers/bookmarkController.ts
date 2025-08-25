import { Request, Response } from 'express';
import { Bookmark } from '../models/bookmark';
import { Post } from '../models/post';
import { getUserById } from '../lib/getUser';

interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    [key: string]: any;
  };
}

// Toggle bookmark on a post
export const toggleBookmark = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { postId } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Check if post exists and is not deleted
    const post = await Post.findOne({ _id: postId, isDeleted: false });
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    // Check if bookmark already exists
    const existingBookmark = await Bookmark.findOne({ userId, postId });

    let isBookmarked = false;

    if (existingBookmark) {
      // Remove bookmark
      await Bookmark.deleteOne({ userId, postId });
      isBookmarked = false;
    } else {
      // Add bookmark
      const newBookmark = new Bookmark({ userId, postId });
      await newBookmark.save();
      isBookmarked = true;
    }

    res.json({
      success: true,
      isBookmarked
    });

  } catch (error) {
    console.error('Error toggling bookmark:', error);
    res.status(500).json({ error: 'Failed to toggle bookmark' });
  }
};

// Get user's bookmarked posts
export const getBookmarkedPosts = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { page = '1', limit = '20' } = req.query;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const skip = (pageNum - 1) * limitNum;

    // Get bookmarks with pagination, sorted by most recent bookmark first
    const bookmarks = await Bookmark.find({ userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    if (bookmarks.length === 0) {
      return res.json({
        success: true,
        posts: [],
        pagination: {
          currentPage: pageNum,
          totalPages: 0,
          totalPosts: 0,
          hasNextPage: false,
          hasPrevPage: false
        }
      });
    }

    const postIds = bookmarks.map(bookmark => bookmark.postId);

    // Get the actual posts (only non-deleted ones)
    const posts = await Post.find({ 
      _id: { $in: postIds }, 
      isDeleted: false 
    });

    // Create a map for quick post lookup
    const postMap = new Map();
    posts.forEach(post => postMap.set(post._id.toString(), post));

    // Get posts in the same order as bookmarks, filtering out deleted posts
    const orderedPosts = bookmarks
      .map(bookmark => postMap.get(bookmark.postId))
      .filter(post => post !== undefined);

    // Get user info for each post
    const postsWithUsers = await Promise.all(
      orderedPosts.map(async (post) => {
        const user = await getUserById(post.userId);
        const postObj = post.toObject();
        
        return {
          ...postObj,
          user: {
            id: user?.id,
            name: user?.name,
            username: user?.username,
            image: user?.image,
          },
          isLikedByCurrentUser: post.likes.includes(userId),
          isBookmarkedByCurrentUser: true // We know it's bookmarked since we're getting bookmarked posts
        };
      })
    );

    // Get total count for pagination
    const totalBookmarks = await Bookmark.countDocuments({ userId });
    const totalPages = Math.ceil(totalBookmarks / limitNum);

    res.json({
      success: true,
      posts: postsWithUsers,
      pagination: {
        currentPage: pageNum,
        totalPages,
        totalPosts: totalBookmarks,
        hasNextPage: pageNum < totalPages,
        hasPrevPage: pageNum > 1
      }
    });

  } catch (error) {
    console.error('Error fetching bookmarked posts:', error);
    res.status(500).json({ error: 'Failed to fetch bookmarked posts' });
  }
};

// Check if a post is bookmarked by the current user
export const checkBookmarkStatus = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { postId } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const bookmark = await Bookmark.findOne({ userId, postId });
    
    res.json({
      success: true,
      isBookmarked: !!bookmark
    });

  } catch (error) {
    console.error('Error checking bookmark status:', error);
    res.status(500).json({ error: 'Failed to check bookmark status' });
  }
};