import { RequestHandler } from "express";
import ChatRequest from "../models/chatRequest";
import Conversation from "../models/convo";
import Message from "../models/message";
import { PrismaClient } from "@prisma/client";
import { sendMessageNotification } from "./notificationController";

const prisma = new PrismaClient();

// Helper to get user ID from request
function getUserId(req: any): string {
  return req.user?.id;
}

// Send a chat request
export const sendChatRequest: RequestHandler = async (req, res, next) => {
  try {
    const currentUserId = getUserId(req);
    const { receiverId, message } = req.body as { receiverId: string; message?: string };

    if (!receiverId || !currentUserId) {
      const error = new Error("receiverId is required");
      (error as any).status = 400;
      throw error;
    }

    if (receiverId === currentUserId) {
      const error = new Error("Cannot send chat request to yourself");
      (error as any).status = 400;
      throw error;
    }

    // Check if receiver exists
    const receiver = await prisma.user.findUnique({
      where: { id: receiverId },
      select: { id: true, name: true, username: true }
    });

    if (!receiver) {
      const error = new Error("User not found");
      (error as any).status = 404;
      throw error;
    }

    // Check if request already exists
    const existingRequest = await ChatRequest.findOne({
      $or: [
        { senderId: currentUserId, receiverId },
        { senderId: receiverId, receiverId: currentUserId }
      ]
    });

    if (existingRequest) {
      const error = new Error("Chat request already exists between these users");
      (error as any).status = 409;
      throw error;
    }

    // Check if conversation already exists (users are already chatting)
    const existingConversation = await Conversation.findOne({
      memberIds: { $all: [currentUserId, receiverId] }
    });

    if (existingConversation) {
      const error = new Error("Conversation already exists with this user");
      (error as any).status = 409;
      throw error;
    }

    // Create chat request
    const chatRequest = await ChatRequest.create({
      senderId: currentUserId,
      receiverId,
      message: message || ""
    });

    res.status(201).json({ 
      chatRequest,
      receiver: {
        id: receiver.id,
        name: receiver.name,
        username: receiver.username
      }
    });
  } catch (err) {
    next(err);
  }
};

// Get incoming chat requests (received)
export const getIncomingRequests: RequestHandler = async (req, res, next) => {
  try {
    const currentUserId = getUserId(req);
    const { cursor, limit } = req.query as { cursor?: string; limit?: string };

    const pageSize = Math.min(Math.max(parseInt(limit as any) || 20, 1), 100);

    const filter: any = { 
      receiverId: currentUserId,
      status: 'pending'
    };

    if (cursor) {
      filter.createdAt = { $lt: new Date(cursor) };
    }

    const requests = await ChatRequest.find(filter)
      .sort({ createdAt: -1 })
      .limit(pageSize + 1);

    const hasNextPage = requests.length > pageSize;
    const items = requests.slice(0, pageSize);

    // Get sender details for each request
    const requestsWithSenders = await Promise.all(
      items.map(async (request) => {
        const sender = await prisma.user.findUnique({
          where: { id: request.senderId },
          select: { id: true, name: true, username: true }
        });

        return {
          ...request.toObject(),
          sender: sender || { id: request.senderId, name: 'Unknown User', username: 'unknown' }
        };
      })
    );

    const nextCursor = items.length ? items[items.length - 1].createdAt.toISOString() : null;

    res.json({ 
      items: requestsWithSenders, 
      nextCursor, 
      hasNextPage 
    });
  } catch (err) {
    next(err);
  }
};

// Get sent chat requests
export const getSentRequests: RequestHandler = async (req, res, next) => {
  try {
    const currentUserId = getUserId(req);
    const { cursor, limit } = req.query as { cursor?: string; limit?: string };

    const pageSize = Math.min(Math.max(parseInt(limit as any) || 20, 1), 100);

    const filter: any = { 
      senderId: currentUserId
    };

    if (cursor) {
      filter.createdAt = { $lt: new Date(cursor) };
    }

    const requests = await ChatRequest.find(filter)
      .sort({ createdAt: -1 })
      .limit(pageSize + 1);

    const hasNextPage = requests.length > pageSize;
    const items = requests.slice(0, pageSize);

    // Get receiver details for each request
    const requestsWithReceivers = await Promise.all(
      items.map(async (request) => {
        const receiver = await prisma.user.findUnique({
          where: { id: request.receiverId },
          select: { id: true, name: true, username: true }
        });

        return {
          ...request.toObject(),
          receiver: receiver || { id: request.receiverId, name: 'Unknown User', username: 'unknown' }
        };
      })
    );

    const nextCursor = items.length ? items[items.length - 1].createdAt.toISOString() : null;

    res.json({ 
      items: requestsWithReceivers, 
      nextCursor, 
      hasNextPage 
    });
  } catch (err) {
    next(err);
  }
};

// Accept a chat request
export const acceptChatRequest: RequestHandler = async (req, res, next) => {
  try {
    const currentUserId = getUserId(req);
    const { requestId } = req.params;

    const chatRequest = await ChatRequest.findById(requestId);

    if (!chatRequest) {
      const error = new Error("Chat request not found");
      (error as any).status = 404;
      throw error;
    }

    // Only the receiver can accept
    if (chatRequest.receiverId !== currentUserId) {
      const error = new Error("You can only accept requests sent to you");
      (error as any).status = 403;
      throw error;
    }

    if (chatRequest.status !== 'pending') {
      const error = new Error("Chat request has already been responded to");
      (error as any).status = 400;
      throw error;
    }

    // Update request status
    chatRequest.status = 'accepted';
    chatRequest.respondedAt = new Date();
    await chatRequest.save();

    // Create conversation
    const memberIds = [chatRequest.senderId, chatRequest.receiverId].sort();
    
    const conversation = await Conversation.findOneAndUpdate(
      { memberIds },
      { 
        $setOnInsert: { memberIds }, 
        $set: { lastMessageAt: new Date() } 
      },
      { upsert: true, new: true }
    );

    // Create the first message from the original chat request message (if it exists)
    let firstMessage = null;
    if (chatRequest.message && chatRequest.message.trim().length > 0) {
      firstMessage = await Message.create({
        conversationId: conversation._id.toString(),
        senderId: chatRequest.senderId,
        text: chatRequest.message.trim(),
        createdAt: chatRequest.createdAt // Use the original chat request timestamp
      });

      // Update conversation's lastMessageAt to reflect the original message time
      await Conversation.findByIdAndUpdate(conversation._id, { 
        $set: { lastMessageAt: chatRequest.createdAt }
      });

      // Send notification about the accepted message to the receiver (person who accepted)
      try {
        await sendMessageNotification(
          chatRequest.senderId, 
          chatRequest.receiverId, 
          chatRequest.message.trim()
        );
      } catch (notifyError) {
        console.error('Failed to send chat acceptance notification:', notifyError);
      }
    }

    res.json({ 
      chatRequest,
      conversation,
      firstMessage,
      message: "Chat request accepted successfully"
    });
  } catch (err) {
    next(err);
  }
};

// Decline a chat request
export const declineChatRequest: RequestHandler = async (req, res, next) => {
  try {
    const currentUserId = getUserId(req);
    const { requestId } = req.params;

    const chatRequest = await ChatRequest.findById(requestId);

    if (!chatRequest) {
      const error = new Error("Chat request not found");
      (error as any).status = 404;
      throw error;
    }

    // Only the receiver can decline
    if (chatRequest.receiverId !== currentUserId) {
      const error = new Error("You can only decline requests sent to you");
      (error as any).status = 403;
      throw error;
    }

    if (chatRequest.status !== 'pending') {
      const error = new Error("Chat request has already been responded to");
      (error as any).status = 400;
      throw error;
    }

    // Update request status
    chatRequest.status = 'declined';
    chatRequest.respondedAt = new Date();
    await chatRequest.save();

    res.json({ 
      chatRequest,
      message: "Chat request declined successfully"
    });
  } catch (err) {
    next(err);
  }
};

// Cancel a sent chat request
export const cancelChatRequest: RequestHandler = async (req, res, next) => {
  try {
    const currentUserId = getUserId(req);
    const { requestId } = req.params;

    const chatRequest = await ChatRequest.findById(requestId);

    if (!chatRequest) {
      const error = new Error("Chat request not found");
      (error as any).status = 404;
      throw error;
    }

    // Only the sender can cancel
    if (chatRequest.senderId !== currentUserId) {
      const error = new Error("You can only cancel requests you sent");
      (error as any).status = 403;
      throw error;
    }

    if (chatRequest.status !== 'pending') {
      const error = new Error("Cannot cancel a request that has been responded to");
      (error as any).status = 400;
      throw error;
    }

    // Delete the request
    await ChatRequest.findByIdAndDelete(requestId);

    res.json({ 
      message: "Chat request cancelled successfully"
    });
  } catch (err) {
    next(err);
  }
};