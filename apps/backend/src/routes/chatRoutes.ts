import express from "express";
import { verifyToken } from "../controllers/authController";
import {
  upsertConversation,
  listConversations,
  sendMessage,
  listMessages,
  markRead,
  startConversation,
  hasUnread,
  getUnreadCounts,
} from "../controllers/chatController";

const router = express.Router();

// Conversations
router.post("/conversations", verifyToken, upsertConversation);
router.get("/conversations", verifyToken, listConversations);
router.post("/start", verifyToken, startConversation);
router.get("/has-unread", verifyToken, hasUnread);
router.get("/unread-counts", verifyToken, getUnreadCounts);

// Messages
router.post("/messages", verifyToken, sendMessage);
router.get("/conversations/:conversationId/messages", verifyToken, listMessages);
router.post("/conversations/:conversationId/read", verifyToken, markRead);

export default router;


