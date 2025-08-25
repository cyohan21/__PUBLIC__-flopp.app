import { Schema, model } from "mongoose";

const ConversationSchema = new Schema(
  {
    // Store Better-Auth/PSQL user IDs as strings
    memberIds: {
      type: [String],
      required: true,
      index: true,
      validate: {
        validator: (arr: string[]) => arr.length === 2,
        message: "Conversation must have exactly 2 members",
      },
    },
    lastMessageAt: { type: Date, default: () => new Date(), index: true },
  },
  { timestamps: true } // For read receipts
);

// Ensure a stable order for uniqueness and querying
ConversationSchema.pre("validate", function (next) {
  if (Array.isArray((this as any).memberIds)) {
    (this as any).memberIds = [...(this as any).memberIds].sort();
  }
  next();
});

// Unique by ordered pair of members
ConversationSchema.index({ memberIds: 1 }, { unique: true });

const Conversation = model("Conversation", ConversationSchema);
export default Conversation;