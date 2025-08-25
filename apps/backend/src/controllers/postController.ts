import { Request, Response } from 'express';
import { Post, IPost } from '../models/post';
import { Bookmark } from '../models/bookmark';
import { getUserById } from '../lib/getUser';
import { sendLikeNotification, sendCommentNotification, sendPollVoteNotification, sendMentionNotification } from './notificationController';
import { PrismaClient } from '@prisma/client';

// Simple mention extractor: returns unique usernames without the @
const extractMentions = (text?: string): string[] => {
  if (!text) return [];
  const mentions = new Set<string>();
  const regex = /@([A-Za-z0-9_\.]+)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    if (match[1]) mentions.add(match[1]);
  }
  return Array.from(mentions);
};

interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    [key: string]: any;
  };
}

interface CreatePostRequest {
  text: string;
  mediaUrls?: string[];
  poll?: {
    question: string;
    options: {
      text: string;
    }[];
    allowMultipleVotes?: boolean;
    expiresAt?: string;
  };
  location?: {
    latitude: number;
    longitude: number;
    name?: string;
  };
}

interface GetPostsQuery {
  page?: string;
  limit?: string;
  userId?: string;
}

// Helper function to process poll data for frontend display
const processPollData = (poll: any, currentUserId: string) => {
  if (!poll || !poll.question || !poll.options || poll.options.length < 2) {
    return null;
  }
  
  const totalVotes = poll.options.reduce((sum: number, option: any) => sum + option.votes.length, 0);
  const hasExpired = poll.expiresAt ? new Date() > new Date(poll.expiresAt) : false;
  
  return {
    question: poll.question,
    options: poll.options.map((option: any) => ({
      id: option.id,
      text: option.text,
      voteCount: option.votes.length,
      percentage: totalVotes > 0 ? Math.round((option.votes.length / totalVotes) * 100) : 0,
      hasUserVoted: option.votes.includes(currentUserId)
    })),
    totalVotes,
    allowMultipleVotes: poll.allowMultipleVotes,
    expiresAt: poll.expiresAt?.toISOString ? poll.expiresAt.toISOString() : poll.expiresAt,
    hasExpired
  };
};

// Helper function to check if posts are bookmarked by current user
const checkBookmarkStatus = async (postIds: string[], currentUserId: string) => {
  const bookmarks = await Bookmark.find({
    userId: currentUserId,
    postId: { $in: postIds }
  });
  
  const bookmarkedPostIds = new Set(bookmarks.map(bookmark => bookmark.postId));
  return bookmarkedPostIds;
};

// Create a new post
export const createPost = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { text, mediaUrls = [], poll, location }: CreatePostRequest = req.body;
    const userId = req.user?.id;


    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Validate input - text is optional for polls, required for regular posts
    if (!poll && (!text || text.trim().length === 0) && mediaUrls.length === 0) {
      return res.status(400).json({ error: 'Post must have text, media, or poll content' });
    }

    if (text && text.length > 300) {
      return res.status(400).json({ error: 'Post text cannot exceed 300 characters' });
    }

    if (mediaUrls.length > 10) {
      return res.status(400).json({ error: 'Cannot have more than 10 media items per post' });
    }

    // If regular post (not poll), require location in Ottawa
    if (!poll) {
      if (!location || typeof location.latitude !== 'number' || typeof location.longitude !== 'number') {
        return res.status(400).json({ error: 'Location is required for regular posts' });
      }
      // Ottawa rough bounding box
      const inOttawa = (
        location.latitude >= 45.2 && location.latitude <= 45.6 &&
        location.longitude >= -76.1 && location.longitude <= -75.3
      );
      if (!inOttawa) {
        return res.status(400).json({ error: 'Location must be within Ottawa' });
      }
    }

    // Validate poll if provided
    let pollData = null;
    if (poll) {
      // Polls cannot have media attachments
      if (mediaUrls.length > 0) {
        return res.status(400).json({ error: 'Polls cannot have media attachments' });
      }

      if (!poll.question || poll.question.trim().length === 0) {
        return res.status(400).json({ error: 'Poll question is required' });
      }
      
      if (poll.question.length > 200) {
        return res.status(400).json({ error: 'Poll question cannot exceed 200 characters' });
      }

      if (!poll.options || poll.options.length < 2 || poll.options.length > 4) {
        return res.status(400).json({ error: 'Poll must have between 2 and 4 options' });
      }

      // Validate each option
      for (const option of poll.options) {
        if (!option.text || option.text.trim().length === 0) {
          return res.status(400).json({ error: 'All poll options must have text' });
        }
        if (option.text.length > 100) {
          return res.status(400).json({ error: 'Poll option cannot exceed 100 characters' });
        }
      }

      // Create poll data with generated IDs
      pollData = {
        question: poll.question.trim(),
        options: poll.options.map((option, index) => ({
          id: `option_${index}_${Date.now()}`,
          text: option.text.trim(),
          votes: []
        })),
        allowMultipleVotes: poll.allowMultipleVotes || false,
        expiresAt: poll.expiresAt ? new Date(poll.expiresAt) : undefined
      };

    }

    // Create new post
    const postObj = {
      userId,
      text: text ? text.trim() : '',
      mediaUrls,
      poll: pollData,
      location: location ? {
        latitude: location.latitude,
        longitude: location.longitude,
        name: location.name
      } : undefined,
      likes: [],
      comments: [],
      isDeleted: false
    };

    const newPost = new Post(postObj);
    const savedPost = await newPost.save();

    // Populate user info for response
    const user = await getUserById(userId);
    const postWithUser = {
      ...savedPost.toObject(),
      user: {
        id: user?.id,
        name: user?.name,
        username: user?.username,
        image: user?.image,
        // Don't expose sensitive info
      }
    };

    res.status(201).json({
      success: true,
      post: postWithUser
    });

    // Mentions in post text -> notify mentioned users
    try {
      const mentionUsernames = extractMentions(text);
      if (mentionUsernames.length) {
        const prisma = new PrismaClient();
        const mentionedUsers = await prisma.user.findMany({
          where: { username: { in: mentionUsernames } },
          select: { id: true }
        });
        await prisma.$disconnect();
        for (const u of mentionedUsers) {
          if (u.id && u.id !== userId) {
            await sendMentionNotification(userId, u.id, savedPost._id.toString(), 'post');
          }
        }
      }
    } catch {}

  } catch (error) {
    console.error('Error creating post:', error);
    res.status(500).json({ 
      error: 'Failed to create post',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
};

// Get posts (feed/timeline)
export const getPosts = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { page = '1', limit = '20', userId }: GetPostsQuery = req.query;
    const currentUserId = req.user?.id;

    if (!currentUserId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    // Build query
    let query: any = { isDeleted: false };
    
    // If userId is specified, get posts from that user only
    if (userId) {
      query.userId = userId;
    }

    // Get posts with pagination
    const posts = await Post.find(query)
      .sort({ createdAt: -1 }) // Newest first
      .skip(skip)
      .limit(limitNum);

    // Get bookmark status for all posts
    const postIds = posts.map(post => post._id.toString());
    const bookmarkedPostIds = await checkBookmarkStatus(postIds, currentUserId);

    // Get user info for each post and process poll data
    const postsWithUsers = await Promise.all(
      posts.map(async (post) => {
        const user = await getUserById(post.userId);
        const postObj = post.toObject();
        
        // Process poll data if it exists
        const processedPoll = processPollData(postObj.poll, currentUserId);
        
        return {
          ...postObj,
          poll: processedPoll,
          user: {
            id: user?.id,
            name: user?.name,
            username: user?.username,
            image: user?.image,
          },
          isLikedByCurrentUser: post.likes.includes(currentUserId),
          isBookmarkedByCurrentUser: bookmarkedPostIds.has(post._id.toString())
        };
      })
    );

    // Get total count for pagination info
    const totalPosts = await Post.countDocuments(query);
    const totalPages = Math.ceil(totalPosts / limitNum);

    res.json({
      success: true,
      posts: postsWithUsers,
      pagination: {
        currentPage: pageNum,
        totalPages,
        totalPosts,
        hasNextPage: pageNum < totalPages,
        hasPrevPage: pageNum > 1
      }
    });

  } catch (error) {
    console.error('Error fetching posts:', error);
    res.status(500).json({ error: 'Failed to fetch posts' });
  }
};

// Get main feed - public posts from all users
export const getMainFeed = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { page = '1', limit = '20' } = req.query;
    const currentUserId = req.user?.id;

    if (!currentUserId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const skip = (pageNum - 1) * limitNum;

    // Get all posts from public accounts (frontend will filter current user's posts)
    const posts = await Post.find({ 
      isDeleted: false
    })
    .sort({ createdAt: -1 }) // Newest first
    .skip(skip)
    .limit(limitNum);

    console.log(`Main feed query: Found ${posts.length} posts for user ${currentUserId}`);
    console.log('Post IDs:', posts.map(p => p._id));

    // Get bookmark status for all posts
    const postIds = posts.map(post => post._id.toString());
    const bookmarkedPostIds = await checkBookmarkStatus(postIds, currentUserId);

    // Filter posts based on privacy settings and get user info
    const postsWithUsers = await Promise.all(
      posts.map(async (post) => {
        const user = await getUserById(post.userId);
        
        // Skip posts from private accounts that are not friends
        if (user?.isPrivateAccount && user.id !== currentUserId) {
          // Check if current user is friends with post author
          const { PrismaClient } = await import('@prisma/client');
          const prisma = new PrismaClient();
          
          const friendship = await prisma.friend.findFirst({
            where: {
              OR: [
                { userId: currentUserId, friendId: user.id },
                { userId: user.id, friendId: currentUserId }
              ]
            }
          });
          
          await prisma.$disconnect();
          
          if (!friendship) {
            return null; // Skip this post
          }
        }

        const postObj = post.toObject();
        const processedPoll = processPollData(postObj.poll, currentUserId);
        return {
          ...postObj,
          poll: processedPoll,
          user: {
            id: user?.id,
            name: user?.name,
            username: user?.username,
            image: user?.image,
          },
          isLikedByCurrentUser: post.likes.includes(currentUserId),
          isBookmarkedByCurrentUser: bookmarkedPostIds.has(post._id.toString())
        };
      })
    );

    // Filter out null posts (private accounts that aren't friends)
    const filteredPosts = postsWithUsers.filter(post => post !== null);

    console.log(`After privacy filtering: ${filteredPosts.length} posts remain`);
    console.log('Filtered post IDs:', filteredPosts.map(p => p?._id));

    // Get total count of accessible posts
    const totalAccessiblePosts = await Post.countDocuments({ isDeleted: false });

    res.json({
      success: true,
      posts: filteredPosts,
      pagination: {
        currentPage: pageNum,
        hasNextPage: filteredPosts.length === limitNum,
        totalShown: filteredPosts.length
      }
    });

  } catch (error) {
    console.error('Error fetching main feed:', error);
    res.status(500).json({ error: 'Failed to fetch main feed' });
  }
};

// Get friends feed - posts from friends only
export const getFriendsFeed = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { page = '1', limit = '20' } = req.query;
    const currentUserId = req.user?.id;

    if (!currentUserId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const skip = (pageNum - 1) * limitNum;

    // Get friend IDs
    const { PrismaClient } = await import('@prisma/client');
    const prisma = new PrismaClient();
    
    const friends = await prisma.friend.findMany({
      where: { userId: currentUserId },
      select: { friendId: true }
    });
    
    await prisma.$disconnect();

    const friendIds = friends.map(f => f.friendId);

    if (friendIds.length === 0) {
      return res.json({
        success: true,
        posts: [],
        pagination: {
          currentPage: pageNum,
          hasNextPage: false,
          totalShown: 0
        }
      });
    }

    // Get posts from friends, excluding current user's posts
    const posts = await Post.find({ 
      userId: { $in: friendIds, $ne: currentUserId },
      isDeleted: false 
    })
    .sort({ createdAt: -1 }) // Newest first
    .skip(skip)
    .limit(limitNum);

    // Get bookmark status for all posts
    const postIds = posts.map(post => post._id.toString());
    const bookmarkedPostIds = await checkBookmarkStatus(postIds, currentUserId);

    // Get user info for each post
    const postsWithUsers = await Promise.all(
      posts.map(async (post) => {
        const user = await getUserById(post.userId);
        const postObj = post.toObject();
        const processedPoll = processPollData(postObj.poll, currentUserId);
        return {
          ...postObj,
          poll: processedPoll,
          user: {
            id: user?.id,
            name: user?.name,
            username: user?.username,
            image: user?.image,
          },
          isLikedByCurrentUser: post.likes.includes(currentUserId),
          isBookmarkedByCurrentUser: bookmarkedPostIds.has(post._id.toString())
        };
      })
    );

    res.json({
      success: true,
      posts: postsWithUsers,
      pagination: {
        currentPage: pageNum,
        hasNextPage: postsWithUsers.length === limitNum,
        totalShown: postsWithUsers.length
      }
    });

  } catch (error) {
    console.error('Error fetching friends feed:', error);
    res.status(500).json({ error: 'Failed to fetch friends feed' });
  }
};

// Get a single post by ID
export const getPostById = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { postId } = req.params;
    const currentUserId = req.user?.id;

    if (!currentUserId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const post = await Post.findOne({ _id: postId, isDeleted: false });

    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    // Get post author info
    const user = await getUserById(post.userId);

    // Attach user info to each comment
    const commentsWithUsers = await Promise.all(
      (post.comments || []).map(async (comment) => {
        const commentUser = await getUserById(comment.userId);
        return {
          _id: (comment as any)._id || undefined,
          userId: comment.userId,
          text: comment.text,
          createdAt: comment.createdAt,
          updatedAt: (comment as any).updatedAt,
          user: {
            id: commentUser?.id,
            name: commentUser?.name,
            username: commentUser?.username,
          }
        };
      })
    );

    // Check if post is bookmarked by current user
    const bookmark = await Bookmark.findOne({ userId: currentUserId, postId: post._id.toString() });

    const postObj = post.toObject();
    const processedPoll = processPollData(postObj.poll, currentUserId);
    const postWithUser = {
      ...postObj,
      poll: processedPoll,
      comments: commentsWithUsers,
      user: {
        id: user?.id,
        name: user?.name,
        username: user?.username,
      },
      isLikedByCurrentUser: post.likes.includes(currentUserId),
      isBookmarkedByCurrentUser: !!bookmark
    };

    res.json({
      success: true,
      post: postWithUser
    });

  } catch (error) {
    console.error('Error fetching post:', error);
    res.status(500).json({ error: 'Failed to fetch post' });
  }
};

// Like/unlike a post
export const toggleLike = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { postId } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const post = await Post.findOne({ _id: postId, isDeleted: false });

    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const isLiked = post.likes.includes(userId);

    if (isLiked) {
      // Unlike the post (do not clear notification record; we only notify once ever)
      post.likes = post.likes.filter(id => id !== userId);
    } else {
      // Like the post
      post.likes.push(userId);
    }

    await post.save();

    res.json({
      success: true,
      isLiked: !isLiked,
      likeCount: post.likes.length
    });

    // Notify post owner on like only once per liker (until they unlike again)
    try {
      const notified = Array.isArray((post as any).likeNotifiedUserIds) ? (post as any).likeNotifiedUserIds : [];
      const alreadyNotified = notified.includes(userId);
      if (!isLiked && !alreadyNotified && post.userId && post.userId !== userId) {
        await sendLikeNotification(userId, post.userId, postId);
        (post as any).likeNotifiedUserIds = [...notified, userId];
        await post.save();
      }
    } catch {}

  } catch (error) {
    console.error('Error toggling like:', error);
    res.status(500).json({ error: 'Failed to toggle like' });
  }
};

// Add a comment to a post
export const addComment = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { postId } = req.params;
    const { text } = req.body;
    const userId = req.user?.id;

    console.log('🔍 AddComment Debug - PostId:', postId);
    console.log('🔍 AddComment Debug - Text:', text);
    console.log('🔍 AddComment Debug - UserId:', userId);

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!text || text.trim().length === 0) {
      return res.status(400).json({ error: 'Comment text is required' });
    }

    if (text.length > 300) {
      return res.status(400).json({ error: 'Comment cannot exceed 300 characters' });
    }

    console.log('🔍 Looking for post with ID:', postId);
    const post = await Post.findOne({ _id: postId, isDeleted: false });
    console.log('🔍 Post found:', !!post);

    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const newComment = {
      userId,
      text: text.trim(),
      createdAt: new Date()
    };

    console.log('🔍 Adding comment:', newComment);
    post.comments.push(newComment);
    await post.save();
    console.log('🔍 Post saved successfully');

    // Get user info for the comment
    console.log('🔍 Fetching user info for userId:', userId);
    const user = await getUserById(userId);
    console.log('🔍 User fetched:', user ? { id: user.id, name: user.name } : 'null');
    
    const commentWithUser = {
      ...newComment,
      user: {
        id: user?.id,
        name: user?.name,
        username: user?.username,
      }
    };

    console.log('🔍 Sending response with comment:', commentWithUser);
    res.status(201).json({
      success: true,
      comment: commentWithUser
    });

    // Notify post owner of new comment
    try {
      if (post.userId && post.userId !== userId) {
        await sendCommentNotification(userId, post.userId, postId, text.trim());
      }
    } catch {}

    // Mentions in comment text -> notify mentioned users by username
    try {
      const mentionUsernames = extractMentions(text);
      if (mentionUsernames.length) {
        const prisma = new PrismaClient();
        const mentionedUsers = await prisma.user.findMany({
          where: { username: { in: mentionUsernames } },
          select: { id: true }
        });
        await prisma.$disconnect();
        for (const u of mentionedUsers) {
          if (u.id && u.id !== userId) {
            await sendMentionNotification(userId, u.id, postId, 'comment');
          }
        }
      }
    } catch {}

  } catch (error) {
    console.error('❌ Error adding comment:', error);
    console.error('❌ Error stack:', error instanceof Error ? error.stack : 'No stack trace');
    res.status(500).json({ error: 'Failed to add comment' });
  }
};

// Update a comment (only the comment author)
export const updateComment = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { postId, commentId } = req.params as { postId: string; commentId: string };
    const { text } = req.body as { text?: string };
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!text || text.trim().length === 0) {
      return res.status(400).json({ error: 'Comment text is required' });
    }

    if (text.length > 300) {
      return res.status(400).json({ error: 'Comment cannot exceed 300 characters' });
    }

    const post = await Post.findOne({ _id: postId, isDeleted: false });
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const comment = (post.comments as any[]).find((c: any) => String(c._id) === String(commentId));
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    // Only the comment author can edit their comment
    if (comment.userId !== userId) {
      return res.status(403).json({ error: 'You can only edit your own comments' });
    }

    comment.text = text.trim();
    (comment as any).updatedAt = new Date();
    await post.save();

    const user = await getUserById(comment.userId);
    const updatedComment = {
      _id: comment._id,
      userId: comment.userId,
      text: comment.text,
      createdAt: comment.createdAt,
      updatedAt: (comment as any).updatedAt,
      user: {
        id: user?.id,
        name: user?.name,
        username: user?.username,
      }
    };

    return res.json({ success: true, comment: updatedComment });
  } catch (error) {
    console.error('Error updating comment:', error);
    return res.status(500).json({ error: 'Failed to update comment' });
  }
};

// Delete a comment (post owner can delete any comment on their post; comment owner can delete their own)
export const deleteComment = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { postId, commentId } = req.params as { postId: string; commentId: string };
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const post = await Post.findOne({ _id: postId, isDeleted: false });
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const comment = (post.comments as any[]).find((c: any) => String(c._id) === String(commentId));
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    const isPostOwner = post.userId === userId;
    const isCommentOwner = comment.userId === userId;

    if (!isPostOwner && !isCommentOwner) {
      return res.status(403).json({ error: 'You do not have permission to delete this comment' });
    }

    comment.deleteOne();
    await post.save();

    return res.json({ success: true, commentId, commentCount: post.comments.length });
  } catch (error) {
    console.error('Error deleting comment:', error);
    return res.status(500).json({ error: 'Failed to delete comment' });
  }
};

// Delete a post (soft delete)
export const deletePost = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { postId } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const post = await Post.findOne({ _id: postId, isDeleted: false });

    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    // Only the post owner can delete the post
    if (post.userId !== userId) {
      return res.status(403).json({ error: 'You can only delete your own posts' });
    }

    post.isDeleted = true;
    await post.save();

    res.json({
      success: true,
      message: 'Post deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting post:', error);
    res.status(500).json({ error: 'Failed to delete post' });
  }
};

// Update a post (text-only)
export const updatePost = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { postId } = req.params as { postId: string };
    const { text } = req.body as { text?: string };
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (typeof text !== 'string' || text.trim().length === 0) {
      return res.status(400).json({ error: 'Post text is required' });
    }

    if (text.length > 300) {
      return res.status(400).json({ error: 'Post text cannot exceed 300 characters' });
    }

    const post = await Post.findOne({ _id: postId, isDeleted: false });
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    // Only owner can edit
    if (post.userId !== userId) {
      return res.status(403).json({ error: 'You can only edit your own posts' });
    }

    post.text = text.trim();
    await post.save();

    const user = await getUserById(post.userId);
    const postWithUser = {
      ...post.toObject(),
      user: {
        id: user?.id,
        name: user?.name,
        username: user?.username,
        image: user?.image,
      }
    };

    return res.json({ success: true, post: postWithUser });
  } catch (error) {
    console.error('Error updating post:', error);
    return res.status(500).json({ error: 'Failed to update post' });
  }
};

// Vote on a poll
export const voteOnPoll = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { postId } = req.params;
    const { optionIds } = req.body as { optionIds: string[] };
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!optionIds || !Array.isArray(optionIds) || optionIds.length === 0) {
      return res.status(400).json({ error: 'Option IDs are required' });
    }

    const post = await Post.findOne({ _id: postId, isDeleted: false });

    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    if (!post.poll) {
      return res.status(400).json({ error: 'This post does not have a poll' });
    }

    // Check if poll has expired
    if (post.poll.expiresAt && new Date() > post.poll.expiresAt) {
      return res.status(400).json({ error: 'This poll has expired' });
    }

    // Check if multiple votes are allowed
    if (!post.poll.allowMultipleVotes && optionIds.length > 1) {
      return res.status(400).json({ error: 'This poll only allows one vote per user' });
    }

    // Validate that all option IDs exist
    const validOptionIds = post.poll.options.map(option => option.id);
    const invalidOptions = optionIds.filter(id => !validOptionIds.includes(id));
    if (invalidOptions.length > 0) {
      return res.status(400).json({ error: 'Invalid option IDs provided' });
    }

    // Determine if user has voted before (to avoid duplicate notifications on re-vote)
    const hadVotedBefore = post.poll.options.some(opt => (opt.votes || []).includes(userId));

    // Remove user's previous votes
    for (const option of post.poll.options) {
      option.votes = option.votes.filter(voteUserId => voteUserId !== userId);
    }

    // Add new votes and capture first option text for notification
    let firstOptionText: string | undefined;
    for (const optionId of optionIds) {
      const option = post.poll.options.find(opt => opt.id === optionId);
      if (option) {
        option.votes.push(userId);
        if (!firstOptionText) firstOptionText = option.text;
      }
    }

    await post.save();

    // Process poll data for response and broadcast
    const pollData = processPollData(post.poll, userId);

    res.json({ success: true, poll: pollData });

    // Notify post owner of poll vote with option text, only if first-ever vote for this user on this poll
    try {
      if (!hadVotedBefore && post.userId && post.userId !== userId) {
        await sendPollVoteNotification(userId, post.userId, postId, firstOptionText);
      }
    } catch {}

  } catch (error) {
    console.error('Error voting on poll:', error);
    res.status(500).json({ error: 'Failed to vote on poll' });
  }
};