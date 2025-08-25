import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { OneSignalService } from '../config/onesignal';

const prisma = new PrismaClient();

interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
  };
}

export const registerDevice = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { playerId } = req.body;
    const userId = req.user?.id;

    if (!userId || !playerId) {
      return res.status(400).json({ 
        success: false, 
        message: 'User ID and player ID are required' 
      });
    }

    // Update user's OneSignal player ID
    await prisma.user.update({
      where: { id: userId },
      data: { oneSignalPlayerId: playerId }
    });

    res.json({ 
      success: true, 
      message: 'Device registered successfully' 
    });
  } catch (error) {
    console.error('Error registering device:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to register device' 
    });
  }
};

export const sendNotification = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { userIds, message, heading, data } = req.body;

    if (!userIds || !message) {
      return res.status(400).json({ 
        success: false, 
        message: 'User IDs and message are required' 
      });
    }

    // Send notification to specified users
    const result = await OneSignalService.sendToUserIds(
      userIds,
      message,
      heading,
      data
    );

    res.json({ 
      success: true, 
      message: 'Notification sent successfully',
      data: result
    });
  } catch (error) {
    console.error('Error sending notification:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to send notification' 
    });
  }
};

export const sendToAll = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { message, heading, data } = req.body;

    if (!message) {
      return res.status(400).json({ 
        success: false, 
        message: 'Message is required' 
      });
    }

    // Send notification to all users
    const result = await OneSignalService.sendToAll(message, heading, data);

    res.json({ 
      success: true, 
      message: 'Notification sent to all users',
      data: result
    });
  } catch (error) {
    console.error('Error sending notification to all:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to send notification' 
    });
  }
};

// Helper function to send friend request notification
export const sendFriendRequestNotification = async (senderId: string, receiverId: string) => {
  try {
    // Get sender and receiver info
    const [sender, receiver] = await Promise.all([
      prisma.user.findUnique({ where: { id: senderId } }),
      prisma.user.findUnique({ where: { id: receiverId } })
    ]);

    if (!sender || !receiver) {
      return;
    }

    // Create notification record
    await createNotificationRecord({
      userId: receiverId,
      type: 'friend_request',
      title: `${sender.name} sent you a friend request`,
      senderId,
      data: JSON.stringify({ senderName: sender.name, senderImage: sender.image })
    });

    if (receiver.oneSignalPlayerId) {
      // Send notification to receiver
      await OneSignalService.sendToUsers(
        [receiver.oneSignalPlayerId],
        `${sender.name} sent you a friend request`,
        'New Friend Request',
        {
          type: 'friend_request',
          senderId,
          senderName: sender.name,
          senderImage: sender.image
        }
      );
    }
  } catch (error) {
    console.error('Error sending friend request notification:', error);
  }
};

// Helper function to send follow request notification
export const sendFollowRequestNotification = async (senderId: string, receiverId: string) => {
  try {
    // Get sender and receiver info
    const [sender, receiver] = await Promise.all([
      prisma.user.findUnique({ where: { id: senderId } }),
      prisma.user.findUnique({ where: { id: receiverId } })
    ]);

    if (!sender || !receiver) {
      return;
    }

    // Create notification record
    await createNotificationRecord({
      userId: receiverId,
      type: 'follow_request',
      title: `${sender.name} wants to follow you`,
      senderId,
      data: JSON.stringify({ senderName: sender.name, senderImage: sender.image })
    });

    // Send push notification
    await sendToUsersSmart(
      [receiverId],
      `${sender.name} wants to follow you`,
      'New Follow Request',
      {
        type: 'follow_request',
        senderId,
        senderName: sender.name,
        senderImage: sender.image
      }
    );
  } catch (error) {
    console.error('Error sending follow request notification:', error);
  }
};

// Helper function to send message notification
export const sendMessageNotification = async (senderId: string, receiverId: string, messagePreview: string) => {
  try {
    // Get sender and receiver info
    const [sender, receiver] = await Promise.all([
      prisma.user.findUnique({ where: { id: senderId } }),
      prisma.user.findUnique({ where: { id: receiverId } })
    ]);

    if (!sender || !receiver) {
      return;
    }

    // Respect notification preferences: none → no push, messages_only/all → allow
    const pref = (receiver.notificationPreferences || 'all').toLowerCase();
    if (pref === 'none') return;
    // messages_only and all are allowed for chat

    // Send notification to receiver (smart: external ids + any known player ids)
    await sendToUsersSmart(
      [receiverId],
      messagePreview,
      sender.name || undefined,
      {
        type: 'message',
        senderId,
        senderName: sender.name,
        senderImage: sender.image
      }
    );
  } catch (error) {
    console.error('Error sending message notification:', error);
  }
};

// Helper function to send like notification
export const sendLikeNotification = async (likerId: string, postOwnerId: string, postId: string) => {
  try {
    console.log('[Notify][Like] likerId=', likerId, 'postOwnerId=', postOwnerId, 'postId=', postId);
    // Don't send notification if user likes their own post
    if (likerId === postOwnerId) {
      console.log('[Notify][Like] skipping self-like');
      return;
    }

    // Get liker and post owner info
    const [liker, postOwner] = await Promise.all([
      prisma.user.findUnique({ where: { id: likerId } }),
      prisma.user.findUnique({ where: { id: postOwnerId } })
    ]);

    if (!liker || !postOwner) {
      console.log('[Notify][Like] liker or postOwner not found');
      return;
    }

    // Create notification record
    await createNotificationRecord({
      userId: postOwnerId,
      type: 'like',
      title: `${liker.name} liked your post`,
      senderId: likerId,
      postId,
      data: JSON.stringify({ likerName: liker.name, likerImage: liker.image })
    });

    // Respect notification preferences: only send for 'all'
    const pref = (postOwner.notificationPreferences || 'all').toLowerCase();
    if (pref !== 'all') return;

    // Send notification to post owner
    console.log('[Notify][Like] dispatching to userId=', postOwnerId, 'playerId=', postOwner.oneSignalPlayerId);
    await sendToUsersSmart(
      [postOwnerId],
      `${liker.name} liked your post`,
      undefined,
      {
        type: 'like',
        likerId,
        likerName: liker.name,
        likerImage: liker.image,
        postId
      }
    );
    console.log('[Notify][Like] sent');
  } catch (error) {
    console.error('Error sending like notification:', error);
  }
};

// Smart sender: tries external user IDs and known player IDs for reliability
export const sendToUsersSmart = async (userIds: string[], message: string, heading?: string, data?: Record<string, any>) => {
  try {
    // Fetch player IDs for targets (if available)
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, oneSignalPlayerId: true, notificationPreferences: true }
    });
    // Preference-based filtering
    const isMessage = (data as any)?.type === 'message';
    const allowedUsers = users.filter(u => {
      const pref = (u.notificationPreferences || 'all').toLowerCase();
      if (pref === 'none') return false;
      if (isMessage) return pref === 'messages_only' || pref === 'all';
      return pref === 'all';
    });
    if (allowedUsers.length === 0) {
      return { skipped: true, reason: 'no-allowed-users' } as any;
    }
    const allowedUserIds = allowedUsers.map(u => u.id);
    const playerIds = allowedUsers.map(u => u.oneSignalPlayerId).filter(Boolean) as string[];

    // Send one payload that includes both external and player ids for maximum delivery
    return OneSignalService.sendNotification({
      app_id: process.env.ONESIGNAL_APP_ID || '',
      include_external_user_ids: allowedUserIds,
      include_player_ids: playerIds.length ? playerIds : undefined,
      contents: { en: message },
      headings: heading ? { en: heading } : undefined,
      data,
    });
  } catch (error) {
    console.error('[OneSignal] sendToUsersSmart error:', error);
    throw error;
  }
};

// Helper: comment notification to post owner
export const sendCommentNotification = async (commenterId: string, postOwnerId: string, postId: string, preview: string) => {
  try {
    console.log('[Notify][Comment] commenterId=', commenterId, 'postOwnerId=', postOwnerId, 'postId=', postId, 'preview=', preview);
    if (commenterId === postOwnerId) return;

    const [commenter, owner] = await Promise.all([
      prisma.user.findUnique({ where: { id: commenterId } }),
      prisma.user.findUnique({ where: { id: postOwnerId } })
    ]);

    if (!commenter || !owner) {
      console.log('[Notify][Comment] commenter or owner not found');
      return;
    }

    const shortPreview = preview.length > 120 ? preview.slice(0, 117) + '...' : preview;
    
    // Create notification record
    await createNotificationRecord({
      userId: postOwnerId,
      type: 'comment',
      title: `${commenter.name} commented on your post`,
      message: shortPreview,
      senderId: commenterId,
      postId,
      data: JSON.stringify({ senderName: commenter.name, senderImage: commenter.image, commentPreview: preview })
    });

    // Respect notification preferences: only send for 'all'
    const pref = (owner.notificationPreferences || 'all').toLowerCase();
    if (pref !== 'all') return;

    console.log('[Notify][Comment] dispatching to userId=', postOwnerId);
    await sendToUsersSmart(
      [postOwnerId],
      shortPreview,
      `${commenter.name} commented on your post`,
      { type: 'comment', postId, senderId: commenterId, senderName: commenter.name, senderImage: commenter.image, commentPreview: preview }
    );
    console.log('[Notify][Comment] sent');
  } catch (error) {
    console.error('Error sending comment notification:', error);
  }
};

// Helper: poll vote notification to post owner
export const sendPollVoteNotification = async (voterId: string, postOwnerId: string, postId: string, optionText?: string) => {
  try {
    console.log('[Notify][PollVote] voterId=', voterId, 'postOwnerId=', postOwnerId, 'postId=', postId);
    if (voterId === postOwnerId) return;

    const [voter, owner] = await Promise.all([
      prisma.user.findUnique({ where: { id: voterId } }),
      prisma.user.findUnique({ where: { id: postOwnerId } })
    ]);

    if (!voter || !owner) {
      console.log('[Notify][PollVote] voter or owner not found');
      return;
    }

    // Respect notification preferences: only send for 'all'
    const pref = (owner.notificationPreferences || 'all').toLowerCase();
    if (pref !== 'all') return;

    console.log('[Notify][PollVote] dispatching to userId=', postOwnerId);
    const title = optionText ? `${voter.name || 'Someone'} voted "${optionText}" on your post` : `${voter.name || 'Someone'} voted on your post`;
    await sendToUsersSmart(
      [postOwnerId],
      title,
      undefined,
      { type: 'poll_vote', postId, senderId: voterId, senderName: voter.name, senderImage: voter.image, optionText }
    );
    console.log('[Notify][PollVote] sent');
  } catch (error) {
    console.error('Error sending poll vote notification:', error);
  }
};

// Helper: mention notification to mentioned user
export const sendMentionNotification = async (mentionerId: string, mentionedUserId: string, postId: string, context: 'post' | 'comment') => {
  try {
    console.log('[Notify][Mention] mentionerId=', mentionerId, 'mentionedUserId=', mentionedUserId, 'postId=', postId, 'context=', context);
    if (mentionerId === mentionedUserId) return;

    const [mentioner, mentioned] = await Promise.all([
      prisma.user.findUnique({ where: { id: mentionerId } }),
      prisma.user.findUnique({ where: { id: mentionedUserId } })
    ]);

    if (!mentioner || !mentioned) {
      console.log('[Notify][Mention] mentioner or mentioned not found');
      return;
    }

    // Create notification record
    await createNotificationRecord({
      userId: mentionedUserId,
      type: 'mention',
      title: `${mentioner.name || 'Someone'} mentioned you in a post`,
      senderId: mentionerId,
      postId,
      data: JSON.stringify({ senderName: mentioner.name, senderImage: mentioner.image, context })
    });

    // Respect notification preferences: only send for 'all'
    const pref = (mentioned.notificationPreferences || 'all').toLowerCase();
    if (pref !== 'all') return;

    console.log('[Notify][Mention] dispatching to userId=', mentionedUserId);
    await sendToUsersSmart(
      [mentionedUserId],
      `${mentioner.name || 'Someone'} mentioned you in a post`,
      undefined,
      { type: 'mention', postId, senderId: mentionerId, senderName: mentioner.name, senderImage: mentioner.image, context }
    );
    console.log('[Notify][Mention] sent');
  } catch (error) {
    console.error('Error sending mention notification:', error);
  }
};

// New follower notification (title only). Do not re-send if user unfollows and re-follows later
export const sendNewFollowerNotification = async (followerId: string, targetUserId: string) => {
  try {
    if (followerId === targetUserId) return;
    const [follower, target] = await Promise.all([
      prisma.user.findUnique({ where: { id: followerId } }),
      prisma.user.findUnique({ where: { id: targetUserId } })
    ]);
    if (!follower || !target) return;

    // Create notification record
    await createNotificationRecord({
      userId: targetUserId,
      type: 'new_follower',
      title: `${follower.name || 'Someone'} follows you`,
      senderId: followerId,
      data: JSON.stringify({ senderName: follower.name, senderImage: follower.image })
    });

    await sendToUsersSmart(
      [targetUserId],
      `${follower.name || 'Someone'} follows you`,
      undefined,
      { type: 'follow', senderId: followerId, senderName: follower.name, senderImage: follower.image }
    );
  } catch (error) {
    console.error('Error sending new follower notification:', error);
  }
};

// Helper function to create notification records in database
export const createNotificationRecord = async (notification: {
  userId: string;
  type: string;
  title: string;
  message?: string;
  senderId?: string;
  postId?: string;
  data?: string;
}) => {
  try {
    await prisma.notification.create({
      data: notification
    });
  } catch (error) {
    console.error('Error creating notification record:', error);
  }
};

// Get user notifications
export const getUserNotifications = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;

    const notifications = await prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    });

    // Get sender information for notifications that have senderId
    const notificationsWithSenders = await Promise.all(
      notifications.map(async (notification) => {
        if (notification.senderId) {
          const sender = await prisma.user.findUnique({
            where: { id: notification.senderId },
            select: { id: true, name: true, image: true, username: true }
          });
          return { ...notification, sender };
        }
        return notification;
      })
    );

    res.json({
      success: true,
      notifications: notificationsWithSenders,
      pagination: {
        page,
        limit,
        hasMore: notifications.length === limit
      }
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch notifications' });
  }
};

// Mark notifications as read
export const markNotificationsAsRead = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    const { notificationIds } = req.body;

    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    if (notificationIds && Array.isArray(notificationIds)) {
      // Mark specific notifications as read
      await prisma.notification.updateMany({
        where: {
          id: { in: notificationIds },
          userId
        },
        data: { isRead: true }
      });
    } else {
      // Mark all notifications as read
      await prisma.notification.updateMany({
        where: { userId },
        data: { isRead: true }
      });
    }

    res.json({ success: true, message: 'Notifications marked as read' });
  } catch (error) {
    console.error('Error marking notifications as read:', error);
    res.status(500).json({ success: false, message: 'Failed to mark notifications as read' });
  }
};

// Get unread notification count
export const getUnreadCount = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const count = await prisma.notification.count({
      where: { userId, isRead: false }
    });

    res.json({ success: true, count });
  } catch (error) {
    console.error('Error getting unread count:', error);
    res.status(500).json({ success: false, message: 'Failed to get unread count' });
  }
};

// Get user profile info for notifications screen
export const getUserProfile = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { 
        id: true, 
        name: true, 
        username: true, 
        image: true, 
        isPrivateAccount: true 
      }
    });

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({ success: true, user });
  } catch (error) {
    console.error('Error getting user profile:', error);
    res.status(500).json({ success: false, message: 'Failed to get user profile' });
  }
};
