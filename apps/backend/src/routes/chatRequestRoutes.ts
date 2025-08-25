import express from "express";
import { verifyToken } from "../controllers/authController";
import {
  sendChatRequest,
  getIncomingRequests,
  getSentRequests,
  acceptChatRequest,
  declineChatRequest,
  cancelChatRequest,
} from "../controllers/chatRequestController";

const router = express.Router();

// Chat request routes
router.post("/", verifyToken, sendChatRequest);                    // Send a chat request
router.get("/incoming", verifyToken, getIncomingRequests);         // Get received requests
router.get("/sent", verifyToken, getSentRequests);                // Get sent requests
router.post("/:requestId/accept", verifyToken, acceptChatRequest); // Accept a request
router.post("/:requestId/decline", verifyToken, declineChatRequest); // Decline a request
router.delete("/:requestId", verifyToken, cancelChatRequest);      // Cancel a sent request

export default router;