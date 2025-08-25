import { Request, Response } from 'express';
import prisma from '../lib/prisma';
import { PrismaClient, Prisma } from '@prisma/client';
import firebaseAdminService from '../services/firebaseAdminService';
import { Post } from '../models/post';
import { Bookmark } from '../models/bookmark';
import Message from '../models/message';
import Conversation from '../models/convo';
import ChatRequest from '../models/chatRequest';

export const deleteUser = async (req: Request, res: Response) => {
    try {
        // Get the authenticated user from the verifyToken middleware
        const user = (req as any).user;
        
        if (!user) {
            res.status(401).json({ message: 'Unauthorized' });
            return;
        }

        // Fetch user record for profile image before deletion
        const prismaUser = await prisma.user.findUnique({ where: { id: user.id }, select: { image: true } });

        // Delete all user-related data (Prisma + Mongo models support)
        await prisma.$transaction(async (tx) => {
            // Prisma relations
            try { await tx.feedback.deleteMany({ where: { /* if feedback linked */ userId: user.id as any } } as any); } catch {}
            try { await tx.follow.deleteMany({ where: { OR: [{ userId: user.id }, { targetUserId: user.id }] } }); } catch {}
            try { await tx.followRequest.deleteMany({ where: { OR: [{ senderId: user.id }, { receiverId: user.id }] } }); } catch {}
            try { await tx.followNotification.deleteMany({ where: { OR: [{ followerId: user.id }, { targetUserId: user.id }] } }); } catch {}
            try { await tx.friend.deleteMany({ where: { OR: [{ userId: user.id }, { friendId: user.id }] } }); } catch {}
            try { await tx.friendRequest.deleteMany({ where: { OR: [{ senderId: user.id }, { receiverId: user.id }] } }); } catch {}
            try { await tx.account.deleteMany({ where: { userId: user.id } }); } catch {}
            try { await tx.report.deleteMany({ where: { userId: user.id } } as any); } catch {}

            // Finally, delete the user (Prisma)
            await tx.user.delete({ where: { id: user.id } });
        });

        // Also delete Mongo models if present
        try {
            // Fetch posts first to delete any media from storage
            const posts = await Post.find({ userId: user.id } as any).lean().exec();
            const mediaUrls: string[] = [];
            for (const p of posts as any[]) {
                if (Array.isArray(p.mediaUrls)) mediaUrls.push(...p.mediaUrls);
            }

            // Delete conversations the user participated in and their messages
            const userConvos = await Conversation.find({ memberIds: user.id } as any).select({ _id: 1 }).lean().exec();
            const convoIds = userConvos.map((c: any) => c._id.toString());

            await Promise.all([
                // delete Firebase Storage files
                ...mediaUrls.map(url => firebaseAdminService.deleteFileFromStorage(url)),
                // delete Mongo docs
                Post.deleteMany({ userId: user.id } as any),
                Message.deleteMany({ conversationId: { $in: convoIds } } as any),
                Conversation.deleteMany({ _id: { $in: convoIds } } as any),
                Bookmark.deleteMany({ userId: user.id } as any),
                ChatRequest.deleteMany({ $or: [{ senderId: user.id }, { receiverId: user.id }] } as any),
            ]);
        } catch {}

        // Delete profile image from storage if present
        try {
            if (prismaUser?.image && typeof prismaUser.image === 'string' && prismaUser.image.startsWith('http')) {
                await firebaseAdminService.deleteFileFromStorage(prismaUser.image);
            }
        } catch {}

        res.status(200).json({ 
            message: 'Account deleted successfully',
            success: true
        });
        return;

    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({ 
            message: 'Internal server error',
            error: 'Failed to delete account'
        });
        return;
    }
}; 