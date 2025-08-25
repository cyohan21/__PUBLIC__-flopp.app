import { Request, Response } from 'express';
import prisma from '../lib/prisma';
// Friend request push notifications are disabled per product change
// import { sendFriendRequestNotification } from './notificationController';

interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
  };
}

export const sendFriendRequest = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { receiverId, message } = req.body;
    const senderId = req.user?.id;

    if (!senderId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    if (!receiverId) {
      return res.status(400).json({ error: 'Receiver ID is required' });
    }

    if (senderId === receiverId) {
      return res.status(400).json({ error: 'Cannot send friend request to yourself' });
    }

    // Check if receiver exists
    const receiver = await prisma.user.findUnique({
      where: { id: receiverId }
    });

    if (!receiver) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if friend request already exists
    const existingRequest = await prisma.friendRequest.findUnique({
      where: {
        senderId_receiverId: {
          senderId,
          receiverId
        }
      }
    });

    if (existingRequest) {
      return res.status(400).json({ error: 'Friend request already sent' });
    }

    // Check if they're already friends
    const existingFriendship = await prisma.friend.findFirst({
      where: {
        OR: [
          { userId: senderId, friendId: receiverId },
          { userId: receiverId, friendId: senderId }
        ]
      }
    });

    if (existingFriendship) {
      return res.status(400).json({ error: 'Already friends' });
    }

    // Create friend request
    const friendRequest = await prisma.friendRequest.create({
      data: {
        senderId,
        receiverId,
        message: message || null
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            username: true,
            image: true
          }
        },
        receiver: {
          select: {
            id: true,
            name: true,
            username: true,
            image: true
          }
        }
      }
    });

    // Friend request notifications removed (followers/following system now in place)

    res.status(201).json(friendRequest);
  } catch (error) {
    console.error('Error sending friend request:', error);
    res.status(500).json({ error: 'Failed to send friend request' });
  }
};

export const getFriendRequests = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const { type = 'received' } = req.query;

    let friendRequests;

    if (type === 'sent') {
      friendRequests = await prisma.friendRequest.findMany({
        where: {
          senderId: userId,
          status: 'pending'
        },
        include: {
          receiver: {
            select: {
              id: true,
              name: true,
              username: true,
              image: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        }
      });
    } else {
      friendRequests = await prisma.friendRequest.findMany({
        where: {
          receiverId: userId,
          status: 'pending'
        },
        include: {
          sender: {
            select: {
              id: true,
              name: true,
              username: true,
              image: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        }
      });
    }

    // Add mutual friends count for each request
    const requestsWithMutualFriends = await Promise.all(
      friendRequests.map(async (request) => {
        const otherUserId = type === 'sent' ? request.receiverId : request.senderId;
        const mutualFriendsCount = await getMutualFriendsCount(userId, otherUserId);
        
        return {
          ...request,
          mutualFriendsCount
        };
      })
    );

    res.json(requestsWithMutualFriends);
  } catch (error) {
    console.error('Error getting friend requests:', error);
    res.status(500).json({ error: 'Failed to get friend requests' });
  }
};

export const respondToFriendRequest = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { requestId } = req.params;
    const { action } = req.body; // 'accept' or 'decline'
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    if (!['accept', 'decline'].includes(action)) {
      return res.status(400).json({ error: 'Invalid action. Use "accept" or "decline"' });
    }

    // Find the friend request
    const friendRequest = await prisma.friendRequest.findUnique({
      where: { id: requestId },
      include: {
        sender: true,
        receiver: true
      }
    });

    if (!friendRequest) {
      return res.status(404).json({ error: 'Friend request not found' });
    }

    if (friendRequest.receiverId !== userId) {
      return res.status(403).json({ error: 'Not authorized to respond to this request' });
    }

    if (friendRequest.status !== 'pending') {
      return res.status(400).json({ error: 'Friend request already responded to' });
    }

    if (action === 'accept') {
      // Create friendship (bidirectional)
      await prisma.$transaction(async (tx) => {
        // Update request status
        await tx.friendRequest.update({
          where: { id: requestId },
          data: { 
            status: 'accepted',
            updatedAt: new Date()
          }
        });

        // Create friendship record
        await tx.friend.create({
          data: {
            userId: friendRequest.senderId,
            friendId: friendRequest.receiverId
          }
        });

        // Create reverse friendship record for easier querying
        await tx.friend.create({
          data: {
            userId: friendRequest.receiverId,
            friendId: friendRequest.senderId
          }
        });
      });

      res.json({ message: 'Friend request accepted', status: 'accepted' });
    } else {
      // Decline request
      await prisma.friendRequest.update({
        where: { id: requestId },
        data: { 
          status: 'declined',
          updatedAt: new Date()
        }
      });

      res.json({ message: 'Friend request declined', status: 'declined' });
    }
  } catch (error) {
    console.error('Error responding to friend request:', error);
    res.status(500).json({ error: 'Failed to respond to friend request' });
  }
};

export const getFriends = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const friends = await prisma.friend.findMany({
      where: {
        userId: userId
      },
      include: {
        friend: {
          select: {
            id: true,
            name: true,
            username: true,
            image: true,
            createdAt: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    // Add mutual friends count for each friend
    const friendsWithMutualFriends = await Promise.all(
      friends.map(async (friendship) => {
        const mutualFriendsCount = await getMutualFriendsCount(userId, friendship.friend.id);
        
        return {
          id: friendship.friend.id,
          name: friendship.friend.name,
          username: friendship.friend.username,
          image: friendship.friend.image,
          createdAt: friendship.friend.createdAt,
          friendshipCreatedAt: friendship.createdAt,
          mutualFriendsCount
        };
      })
    );

    res.json(friendsWithMutualFriends);
  } catch (error) {
    console.error('Error getting friends:', error);
    res.status(500).json({ error: 'Failed to get friends' });
  }
};

export const removeFriend = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { friendId } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    // Check if friendship exists
    const friendship = await prisma.friend.findFirst({
      where: {
        OR: [
          { userId: userId, friendId: friendId },
          { userId: friendId, friendId: userId }
        ]
      }
    });

    if (!friendship) {
      return res.status(404).json({ error: 'Friendship not found' });
    }

    // Remove both directions of the friendship
    await prisma.$transaction(async (tx) => {
      await tx.friend.deleteMany({
        where: {
          OR: [
            { userId: userId, friendId: friendId },
            { userId: friendId, friendId: userId }
          ]
        }
      });

      // Also delete any pending friend requests between them
      await tx.friendRequest.deleteMany({
        where: {
          OR: [
            { senderId: userId, receiverId: friendId },
            { senderId: friendId, receiverId: userId }
          ]
        }
      });
    });

    res.json({ message: 'Friend removed successfully' });
  } catch (error) {
    console.error('Error removing friend:', error);
    res.status(500).json({ error: 'Failed to remove friend' });
  }
};

export const searchUsers = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { query } = req.query;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    if (!query || typeof query !== 'string') {
      return res.status(400).json({ error: 'Search query is required' });
    }

    const searchTerm = query.trim().toLowerCase();

    if (searchTerm.length < 2) {
      return res.status(400).json({ error: 'Search query must be at least 2 characters' });
    }

    // Search for users by name or username (excluding current user)
    const users = await prisma.user.findMany({
      where: {
        AND: [
          {
            id: {
              not: userId
            }
          },
          {
            OR: [
              {
                name: {
                  contains: searchTerm,
                  mode: 'insensitive'
                }
              },
              {
                username: {
                  contains: searchTerm,
                  mode: 'insensitive'
                }
              }
            ]
          }
        ]
      },
      select: {
        id: true,
        name: true,
        username: true,
        image: true,
        createdAt: true
      },
      take: 20 // Limit results
    });

    // Add friendship status and mutual friends count for each user
    const usersWithStatus = await Promise.all(
      users.map(async (user) => {
        // Check if currently following
        const following = await prisma.follow.findUnique({
          where: {
            userId_targetUserId: { userId: userId, targetUserId: user.id }
          }
        });

        // Check if there's a pending follow request
        const pendingFollowRequest = await prisma.followRequest.findUnique({
          where: {
            senderId_receiverId: { senderId: userId, receiverId: user.id }
          }
        });

        // Check if they're following us back (mutual)
        const followingBack = await prisma.follow.findUnique({
          where: {
            userId_targetUserId: { userId: user.id, targetUserId: userId }
          }
        });

        const mutualFriendsCount = await getMutualFriendsCount(userId, user.id);

        let status = 'none';
        if (following && followingBack) {
          status = 'mutual';
        } else if (following) {
          status = 'following';
        } else if (pendingFollowRequest && pendingFollowRequest.status === 'pending') {
          status = 'request_sent';
        }

        return {
          ...user,
          friendshipStatus: status,
          mutualFriendsCount
        };
      })
    );

    res.json(usersWithStatus);
  } catch (error) {
    console.error('Error searching users:', error);
    res.status(500).json({ error: 'Failed to search users' });
  }
};

export const getMutualFriends = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { userId: otherUserId } = req.params;
    const currentUserId = req.user?.id;

    if (!currentUserId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    // Get mutual friends
    const mutualFriends = await prisma.friend.findMany({
      where: {
        userId: currentUserId,
        friendId: {
          in: await prisma.friend.findMany({
            where: { userId: otherUserId },
            select: { friendId: true }
          }).then(friends => friends.map(f => f.friendId))
        }
      },
      include: {
        friend: {
          select: {
            id: true,
            name: true,
            username: true,
            image: true
          }
        }
      }
    });

    const mutualFriendsData = mutualFriends.map(friendship => friendship.friend);

    // Get the target user's total friend count
    const targetUserFriendCount = await prisma.friend.count({
      where: { userId: otherUserId }
    });

    res.json({
      mutualFriends: mutualFriendsData,
      mutualCount: mutualFriendsData.length,
      totalFriendCount: targetUserFriendCount
    });
  } catch (error) {
    console.error('Error getting mutual friends:', error);
    res.status(500).json({ error: 'Failed to get mutual friends' });
  }
};

export const getUserFriends = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { userId: targetUserId } = req.params;
    const currentUserId = req.user?.id;

    if (!currentUserId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    // Check if target user exists
    const targetUser = await prisma.user.findUnique({
      where: { id: targetUserId }
    });

    if (!targetUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Get the target user's friends
    const friends = await prisma.friend.findMany({
      where: {
        userId: targetUserId
      },
      include: {
        friend: {
          select: {
            id: true,
            name: true,
            username: true,
            image: true,
            createdAt: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    // Add mutual friends count for each friend (relative to current user)
    const friendsWithMutualFriends = await Promise.all(
      friends.map(async (friendship) => {
        const mutualFriendsCount = await getMutualFriendsCount(currentUserId, friendship.friend.id);
        
        return {
          id: friendship.friend.id,
          name: friendship.friend.name,
          username: friendship.friend.username,
          image: friendship.friend.image,
          mutualFriendsCount
        };
      })
    );

    res.json(friendsWithMutualFriends);
  } catch (error) {
    console.error('Error getting user friends:', error);
    res.status(500).json({ error: 'Failed to get user friends' });
  }
};

// Helper function to calculate mutual friends count
async function getMutualFriendsCount(userId1: string, userId2: string): Promise<number> {
  try {
    // Get friends of user1
    const user1Friends = await prisma.friend.findMany({
      where: { userId: userId1 },
      select: { friendId: true }
    });

    // Get friends of user2
    const user2Friends = await prisma.friend.findMany({
      where: { userId: userId2 },
      select: { friendId: true }
    });

    const user1FriendIds = user1Friends.map(f => f.friendId);
    const user2FriendIds = user2Friends.map(f => f.friendId);

    // Find intersection (mutual friends)
    const mutualFriendIds = user1FriendIds.filter(id => user2FriendIds.includes(id));

    return mutualFriendIds.length;
  } catch (error) {
    console.error('Error calculating mutual friends:', error);
    return 0;
  }
}