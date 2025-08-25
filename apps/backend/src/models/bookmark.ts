import mongoose, { Document, Schema } from 'mongoose';

export interface IBookmark extends Document {
  _id: string;
  userId: string;
  postId: string;
  createdAt: Date;
}

const BookmarkSchema = new Schema<IBookmark>({
  userId: {
    type: String,
    required: true,
    index: true
  },
  postId: {
    type: String,
    required: true,
    index: true
  }
}, {
  timestamps: true,
  collection: 'bookmarks'
});

// Ensure a user can't bookmark the same post twice
BookmarkSchema.index({ userId: 1, postId: 1 }, { unique: true });

// Index for efficient queries
BookmarkSchema.index({ createdAt: -1 });

export const Bookmark = mongoose.model<IBookmark>('Bookmark', BookmarkSchema);