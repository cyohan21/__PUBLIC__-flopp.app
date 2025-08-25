import { Schema, model, Types } from "mongoose";

const MessageSchema = new Schema({
    conversationId: {type: Types.ObjectId, ref: "Conversation", required: true, index: true},
    senderId: {type: String, required: true}, // PSQL user_id
    text: {type: String, trim: true, default: ""},
    createdAt: {type: Date, default: () => new Date(), index: true},
    readByIds: {type: [String], default: []}
});

MessageSchema.index({conversationId: 1, createdAt: -1});

const Message = model("Message", MessageSchema);
export default Message;