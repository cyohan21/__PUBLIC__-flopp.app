import { Request, Response } from 'express'
import prisma from '../lib/prisma'
import { sendNewFollowerNotification, sendFollowRequestNotification } from './notificationController'

interface AuthedReq extends Request { user?: { id: string } }

export const followUser = async (req: AuthedReq, res: Response) => {
  try {
    const followerId = req.user?.id
    const { targetUserId } = req.body as { targetUserId?: string }
    if (!followerId) return res.status(401).json({ error: 'Not authenticated' })
    if (!targetUserId || targetUserId === followerId) return res.status(400).json({ error: 'Invalid target user' })

    // If target is private, create follow request if not exists
    const target = await prisma.user.findUnique({ where: { id: targetUserId } })
    if (!target) return res.status(404).json({ error: 'User not found' })

    if (target.isPrivateAccount) {
      const existing = await prisma.followRequest.findUnique({ where: { senderId_receiverId: { senderId: followerId, receiverId: targetUserId } } })
      if (existing) return res.json({ success: true, status: existing.status })
      const fr = await prisma.followRequest.create({ data: { senderId: followerId, receiverId: targetUserId } })
      
      // Send follow request notification
      await sendFollowRequestNotification(followerId, targetUserId)
      
      return res.json({ success: true, status: fr.status })
    }

    // Public: follow immediately, but only notify on first-time follow
    const existing = await prisma.follow.findUnique({ where: { userId_targetUserId: { userId: followerId, targetUserId } } })
    if (existing) {
      return res.json({ success: true, status: 'following' })
    }
    await prisma.follow.create({ data: { userId: followerId, targetUserId } })
    // Atomic gate: create marker if not exists; send only if inserted now
    try {
      const result = await prisma.followNotification.createMany({ data: { followerId, targetUserId }, skipDuplicates: true })
      if (result.count === 1) {
        await sendNewFollowerNotification(followerId, targetUserId)
      }
    } catch {}
    return res.json({ success: true, status: 'following' })
  } catch (e) {
    return res.status(500).json({ error: 'Failed to follow' })
  }
}

export const unfollowUser = async (req: AuthedReq, res: Response) => {
  try {
    const followerId = req.user?.id
    const { targetUserId } = req.body as { targetUserId?: string }
    if (!followerId) return res.status(401).json({ error: 'Not authenticated' })
    if (!targetUserId || targetUserId === followerId) return res.status(400).json({ error: 'Invalid target user' })
    await prisma.follow.deleteMany({ where: { userId: followerId, targetUserId } })
    return res.json({ success: true })
  } catch (e) {
    return res.status(500).json({ error: 'Failed to unfollow' })
  }
}

export const respondToFollowRequest = async (req: AuthedReq, res: Response) => {
  try {
    const userId = req.user?.id
    const { requestId } = req.params
    const { action } = req.body as { action?: 'accept' | 'decline' }
    if (!userId) return res.status(401).json({ error: 'Not authenticated' })
    if (!['accept', 'decline'].includes(action || '')) return res.status(400).json({ error: 'Invalid action' })
    const fr = await prisma.followRequest.findUnique({ where: { id: requestId } })
    if (!fr || fr.receiverId !== userId) return res.status(404).json({ error: 'Follow request not found' })
    if (action === 'accept') {
      await prisma.$transaction(async tx => {
        await tx.followRequest.update({ where: { id: requestId }, data: { status: 'accepted', updatedAt: new Date() } })
        const existing = await tx.follow.findUnique({ where: { userId_targetUserId: { userId: fr.senderId, targetUserId: fr.receiverId } } })
        if (!existing) {
          await tx.follow.create({ data: { userId: fr.senderId, targetUserId: fr.receiverId } })
          // Notify once per unique pair using FollowNotification (atomic)
          try {
            const inserted = await tx.followNotification.createMany({ data: { followerId: fr.senderId, targetUserId: fr.receiverId }, skipDuplicates: true })
            if (inserted.count === 1) {
              await sendNewFollowerNotification(fr.senderId, fr.receiverId)
            }
          } catch {}
        }
      })
    } else {
      await prisma.followRequest.update({ where: { id: requestId }, data: { status: 'declined', updatedAt: new Date() } })
    }
    return res.json({ success: true })
  } catch (e) {
    return res.status(500).json({ error: 'Failed to respond to follow request' })
  }
}

export const getCounts = async (req: AuthedReq, res: Response) => {
  try {
    const { userId } = req.params
    const uid = userId || req.user?.id
    if (!uid) return res.status(401).json({ error: 'Not authenticated' })
    const [followers, following] = await Promise.all([
      prisma.follow.count({ where: { targetUserId: uid } }),
      prisma.follow.count({ where: { userId: uid } })
    ])
    return res.json({ followers, following })
  } catch (e) {
    return res.status(500).json({ error: 'Failed to get counts' })
  }
}

export const getMutualFollowers = async (req: AuthedReq, res: Response) => {
  try {
    const userId = req.user?.id
    if (!userId) return res.status(401).json({ error: 'Not authenticated' })
    // users who follow me
    const followers = await prisma.follow.findMany({ where: { targetUserId: userId }, select: { userId: true } })
    const followerIds = new Set(followers.map(f => f.userId))
    // who I follow
    const following = await prisma.follow.findMany({ where: { userId }, select: { targetUserId: true } })
    const mutualIds = following.map(f => f.targetUserId).filter(id => followerIds.has(id))
    const users = await prisma.user.findMany({ where: { id: { in: mutualIds } }, select: { id: true, name: true, username: true, image: true } })
    return res.json(users)
  } catch (e) {
    return res.status(500).json({ error: 'Failed to get mutual followers' })
  }
}

export const listFollowRequests = async (req: AuthedReq, res: Response) => {
  try {
    const userId = req.user?.id
    if (!userId) return res.status(401).json({ error: 'Not authenticated' })
    const type = (req.query.type as string) || 'received'
    if (!['received', 'sent'].includes(type)) return res.status(400).json({ error: 'Invalid type' })
    const where = type === 'received' ? { receiverId: userId, status: 'pending' } : { senderId: userId, status: 'pending' }
    const requests = await prisma.followRequest.findMany({ where, orderBy: { createdAt: 'desc' } })
    const userIds = Array.from(new Set([ ...requests.map(r => r.senderId), ...requests.map(r => r.receiverId) ]))
    const users = await prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, name: true, username: true, image: true } })
    const idToUser = new Map(users.map(u => [u.id, u]))
    const enriched = requests.map(r => ({
      ...r,
      sender: idToUser.get(r.senderId) || null,
      receiver: idToUser.get(r.receiverId) || null,
      mutualFriendsCount: 0,
    }))
    return res.json(enriched)
  } catch (e) {
    return res.status(500).json({ error: 'Failed to list follow requests' })
  }
}

export const listFollowers = async (req: AuthedReq, res: Response) => {
  try {
    const userId = req.user?.id
    if (!userId) return res.status(401).json({ error: 'Not authenticated' })
    const onlyUnreciprocated = String(req.query.onlyUnreciprocated || '') === '1'
    const followers = await prisma.follow.findMany({ where: { targetUserId: userId }, orderBy: { createdAt: 'desc' } })
    const followerIds = followers.map(f => f.userId)
    let filteredIds = followerIds
    if (onlyUnreciprocated) {
      const myFollowing = await prisma.follow.findMany({ where: { userId }, select: { targetUserId: true } })
      const followingSet = new Set(myFollowing.map(f => f.targetUserId))
      filteredIds = followerIds.filter(fid => !followingSet.has(fid))
    }
    const users = await prisma.user.findMany({ where: { id: { in: filteredIds } }, select: { id: true, name: true, username: true, image: true } })
    return res.json(users)
  } catch (e) {
    return res.status(500).json({ error: 'Failed to list followers' })
  }
}

export const getFollowStatus = async (req: AuthedReq, res: Response) => {
  try {
    const userId = req.user?.id
    const { targetUserId } = req.params
    if (!userId) return res.status(401).json({ error: 'Not authenticated' })
    if (!targetUserId) return res.status(400).json({ error: 'Target user ID required' })

    // Check if we're following the target user
    const following = await prisma.follow.findUnique({
      where: { userId_targetUserId: { userId, targetUserId } }
    })

    // Check if we have a pending follow request to them
    const pendingRequest = await prisma.followRequest.findUnique({
      where: { senderId_receiverId: { senderId: userId, receiverId: targetUserId } }
    })

    // Check if target user is private
    const targetUser = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: { isPrivateAccount: true }
    })

    return res.json({
      isFollowing: !!following,
      isPrivate: !!targetUser?.isPrivateAccount,
      hasRequestPending: !!pendingRequest && pendingRequest.status === 'pending'
    })
  } catch (e) {
    return res.status(500).json({ error: 'Failed to get follow status' })
  }
}


