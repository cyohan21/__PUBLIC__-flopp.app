import { Schema, model } from "mongoose";

const ChatRequestSchema = new Schema({
  // Sender and receiver user IDs (from PostgreSQL users)
  senderId: { type: String, required: true, index: true },
  receiverId: { type: String, required: true, index: true },
  
  // Optional message with the request
  message: { type: String, trim: true, maxlength: 500 },
  
  // Request status
  status: { 
    type: String, 
    enum: ['pending', 'accepted', 'declined'], 
    default: 'pending',
    index: true
  },
  
  // Timestamps
  createdAt: { type: Date, default: () => new Date(), index: true },
  respondedAt: { type: Date }, // When accepted/declined
}, { 
  timestamps: true 
});

// Compound indexes for efficient queries
ChatRequestSchema.index({ receiverId: 1, status: 1, createdAt: -1 }); // For incoming requests
ChatRequestSchema.index({ senderId: 1, status: 1, createdAt: -1 });   // For sent requests
ChatRequestSchema.index({ senderId: 1, receiverId: 1 }, { unique: true }); // Prevent duplicate requests

// Pre-save middleware to set respondedAt when status changes
ChatRequestSchema.pre('save', function(next) {
  if (this.isModified('status') && (this.status === 'accepted' || this.status === 'declined')) {
    this.respondedAt = new Date();
  }
  next();
});

const ChatRequest = model("ChatRequest", ChatRequestSchema);
export default ChatRequest;