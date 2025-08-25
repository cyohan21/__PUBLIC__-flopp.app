import { RequestHandler } from "express";
import { Types } from "mongoose";
import Conversation from "../models/convo";
import Message from "../models/message";
import { parseCursor, makeCursor } from "../utils/cursor";
import prisma from "../lib/prisma";
import ChatRequest from "../models/chatRequest";
import { sendMessageNotification } from './notificationController';

// Helpers
function getUserId(req: any): string {
  return req.user?.id 
}

// Conversations
export const upsertConversation: RequestHandler = async (req, res, next) => {
  try {
    const currentUserId = getUserId(req);
    const { otherUserId } = req.body as { otherUserId: string };

    if (!otherUserId || !currentUserId) {
      const error = new Error("otherUserId is required");
      (error as any).status = 400;
      throw error;
    }

    const memberIds = [currentUserId, otherUserId].sort();

    const convo = await Conversation.findOneAndUpdate(
      { memberIds },
      { $setOnInsert: { memberIds }, $set: { lastMessageAt: new Date() } },
      { upsert: true, new: true }
    );

    res.json({ conversation: convo });
  } catch (err) {
    next(err);
  }
};

export const listConversations: RequestHandler = async (req, res, next) => {
  try {
    const currentUserId = getUserId(req);
    const { cursor, limit } = req.query as { cursor?: string; limit?: any };
    const parsed = parseCursor(cursor);

    const pageSize = Math.min(Math.max(parseInt(limit as any) || 20, 1), 100);

    const filter: any = { memberIds: currentUserId };

    if (parsed) {
      filter.$or = [
        { lastMessageAt: { $lt: parsed.createdAt } },
        { lastMessageAt: parsed.createdAt, _id: { $lt: parsed._id } },
      ];
    }

    const conversations = await Conversation.find(filter)
      .sort({ lastMessageAt: -1, _id: -1 })
      .limit(pageSize + 1);

    const hasNextPage = conversations.length > pageSize;
    const items = conversations.slice(0, pageSize);
    const nextCursor = items.length ? makeCursor({ lastMessageAt: items[items.length - 1].lastMessageAt!, _id: items[items.length - 1]._id.toString() }) : null;

    res.json({ items, nextCursor, hasNextPage });
  } catch (err) {
    next(err);
  }
};

// Messages
export const sendMessage: RequestHandler = async (req, res, next) => {
  try {
    const currentUserId = getUserId(req);
    const { conversationId, text } = req.body as { conversationId: string; text: string };

    if (!conversationId || typeof text !== "string") {
      const error = new Error("conversationId and text are required");
      (error as any).status = 400;
      throw error;
    }

    // Ensure user is part of conversation
    const convo = await Conversation.findById(conversationId);
    if (!convo || !convo.memberIds.includes(currentUserId)) {
      const error = new Error("Conversation not found or access denied");
      (error as any).status = 404;
      throw error;
    }

    const message = await Message.create({
      conversationId,
      senderId: currentUserId,
      text,
    });

    await Conversation.findByIdAndUpdate(conversationId, { $set: { lastMessageAt: new Date() } });

    // Send push notification to the other participant (respecting their notification preferences)
    try {
      const otherParticipantId = convo.memberIds.find((id) => id !== currentUserId);
      if (otherParticipantId) {
        const preview = text.length > 120 ? text.slice(0, 117) + '...' : text;
        await sendMessageNotification(currentUserId, otherParticipantId, preview);
      }
    } catch (notifyErr) {
      console.error('Failed to send message notification:', notifyErr);
    }

    res.status(201).json({ message });
  } catch (err) {
    next(err);
  }
};

export const listMessages: RequestHandler = async (req, res, next) => {
  try {
    const currentUserId = getUserId(req);
    const { conversationId } = req.params as { conversationId: string };
    const { cursor, limit } = req.query as { cursor?: string; limit?: any };

    const convo = await Conversation.findById(conversationId);
    if (!convo || !convo.memberIds.includes(currentUserId)) {
      const error = new Error("Conversation not found or access denied");
      (error as any).status = 404;
      throw error;
    }

    const parsed = parseCursor(cursor);
    const pageSize = Math.min(Math.max(parseInt(limit as any) || 50, 1), 200);

    const filter: any = { conversationId };
    if (parsed) {
      filter.$or = [
        { createdAt: { $lt: parsed.createdAt } },
        { createdAt: parsed.createdAt, _id: { $lt: parsed._id } },
      ];
    }

    const messages = await Message.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .limit(pageSize + 1);

    const hasNextPage = messages.length > pageSize;
    const items = messages.slice(0, pageSize);
    const nextCursor = items.length ? makeCursor({ createdAt: items[items.length - 1].createdAt!, _id: items[items.length - 1]._id.toString() }) : null;

    res.json({ items, nextCursor, hasNextPage });
  } catch (err) {
    next(err);
  }
};

export const markRead: RequestHandler = async (req, res, next) => {
  try {
    const currentUserId = getUserId(req);
    const { conversationId } = req.params as { conversationId: string };

    const convo = await Conversation.findById(conversationId);
    if (!convo || !convo.memberIds.includes(currentUserId)) {
      const error = new Error("Conversation not found or access denied");
      (error as any).status = 404;
      throw error;
    }

    await Message.updateMany(
      { conversationId, readByIds: { $ne: currentUserId } },
      { $addToSet: { readByIds: currentUserId } }
    );

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
};


// Start a conversation or create a chat request depending on friendship
export const startConversation: RequestHandler = async (req, res, next) => {
  try {
    const currentUserId = getUserId(req);
    const { otherUserId, text } = req.body as { otherUserId: string; text?: string };

    if (!currentUserId) {
      const error = new Error("Unauthorized");
      (error as any).status = 401;
      throw error;
    }

    if (!otherUserId) {
      const error = new Error("otherUserId is required");
      (error as any).status = 400;
      throw error;
    }

    if (otherUserId === currentUserId) {
      const error = new Error("Cannot start a conversation with yourself");
      (error as any).status = 400;
      throw error;
    }

    // Ensure the user exists
    const otherUser = await prisma.user.findUnique({ where: { id: otherUserId }, select: { id: true } });
    if (!otherUser) {
      const error = new Error("User not found");
      (error as any).status = 404;
      throw error;
    }

    // Check friendship in Prisma
    const isFriend = await prisma.friend.findFirst({
      where: {
        OR: [
          { userId: currentUserId, friendId: otherUserId },
          { userId: otherUserId, friendId: currentUserId },
        ],
      },
      select: { id: true },
    });

    if (isFriend) {
      // Upsert conversation and optionally send first message
      const memberIds = [currentUserId, otherUserId].sort();
      const conversation = await Conversation.findOneAndUpdate(
        { memberIds },
        { $setOnInsert: { memberIds }, $set: { lastMessageAt: new Date() } },
        { upsert: true, new: true }
      );

      let messageDoc: any | undefined;
      if (text && text.trim().length > 0) {
        messageDoc = await Message.create({
          conversationId: conversation._id.toString(),
          senderId: currentUserId,
          text: text.trim(),
        });
        await Conversation.findByIdAndUpdate(conversation._id, { $set: { lastMessageAt: new Date() } });
      }

      res.status(201).json({ route: "inbox", conversation, message: messageDoc });
      return;
    }

    // Not friends → create or return a pending chat request
    const existing = await ChatRequest.findOne({
      $or: [
        { senderId: currentUserId, receiverId: otherUserId },
        { senderId: otherUserId, receiverId: currentUserId },
      ],
      status: "pending",
    });

    if (existing) {
      res.status(200).json({ route: "chat_request", chatRequest: existing });
      return;
    }

    const chatRequest = await ChatRequest.create({
      senderId: currentUserId,
      receiverId: otherUserId,
      message: text?.trim() || "",
    });

    res.status(201).json({ route: "chat_request", chatRequest });
  } catch (err) {
    next(err);
  }
};

// Check if the current user has any unread messages across conversations
export const hasUnread: RequestHandler = async (req, res, next) => {
  try {
    const currentUserId = getUserId(req);
    if (!currentUserId) {
      const error = new Error("Unauthorized");
      (error as any).status = 401;
      throw error;
    }

    // Get the user's conversation IDs
    const convos = await Conversation.find({ memberIds: currentUserId }).select({ _id: 1 });
    if (!convos.length) {
      res.json({ hasUnread: false });
      return;
    }

    const convoIds = convos.map((c) => c._id as unknown as Types.ObjectId);

    // Check if there exists any message not read by the user and not sent by the user
    const exists = await Message.exists({
      conversationId: { $in: convoIds },
      readByIds: { $ne: currentUserId },
      senderId: { $ne: currentUserId },
    });

    res.json({ hasUnread: !!exists });
  } catch (err) {
    next(err);
  }
};

// Get unread counts per conversation for current user
export const getUnreadCounts: RequestHandler = async (req, res, next) => {
  try {
    const currentUserId = getUserId(req);
    if (!currentUserId) {
      const error = new Error("Unauthorized");
      (error as any).status = 401;
      throw error;
    }

    const convos = await Conversation.find({ memberIds: currentUserId }).select({ _id: 1 });
    if (!convos.length) {
      res.json({ items: [] });
      return;
    }

    const convoIds = convos.map((c) => c._id as unknown as Types.ObjectId);

    const results = await Message.aggregate([
      {
        $match: {
          conversationId: { $in: convoIds },
          readByIds: { $ne: currentUserId },
          senderId: { $ne: currentUserId },
        },
      },
      {
        $group: {
          _id: "$conversationId",
          count: { $sum: 1 },
        },
      },
    ]);

    const items = results.map((r: any) => ({ conversationId: (r._id as Types.ObjectId).toString(), unread: r.count as number }));
    res.json({ items });
  } catch (err) {
    next(err);
  }
};

