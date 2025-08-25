import mongoose, { Document, Schema } from 'mongoose';

export interface IPollOption {
  id: string;
  text: string;
  votes: string[]; // Array of user IDs who voted for this option
}

export interface IPoll {
  question: string;
  options: IPollOption[];
  allowMultipleVotes: boolean;
  expiresAt?: Date;
}

export interface IPost extends Document {
  _id: string;
  userId: string;
  text: string;
  mediaUrls: string[];
  poll?: IPoll; // Optional poll data
  location?: {
    latitude: number;
    longitude: number;
    name?: string;
  };
  createdAt: Date;
  updatedAt: Date;
  likes: string[]; // Array of user IDs who liked the post
  likeNotifiedUserIds?: string[]; // Users already notified for their like
  comments: {
    _id?: string;
    userId: string;
    text: string;
    createdAt: Date;
    updatedAt?: Date;
  }[];
  isDeleted: boolean;
}

const PostSchema = new Schema<IPost>({
  userId: {
    type: String,
    required: true,
    index: true // Index for efficient queries by user
  },
  text: {
    type: String,
    required: false, // Optional for polls
    maxlength: 300, // Character limit
    trim: true,
    default: '' // Default to empty string
  },
  mediaUrls: [{
    type: String,
    required: false
  }],
  poll: {
    question: {
      type: String,
      required: false,
      maxlength: 200
    },
    options: [{
      id: {
        type: String,
        required: true
      },
      text: {
        type: String,
        required: true,
        maxlength: 100
      },
      votes: [{
        type: String, // User IDs
        required: false
      }]
    }],
    allowMultipleVotes: {
      type: Boolean,
      default: false
    },
    expiresAt: {
      type: Date,
      required: false
    }
  },
  location: {
    latitude: { type: Number, required: false },
    longitude: { type: Number, required: false },
    name: { type: String, required: false, maxlength: 120 }
  },
  likes: [{
    type: String, // User IDs
    required: false
  }],
  likeNotifiedUserIds: [{
    type: String,
    required: false,
    default: []
  }],
  comments: [{
    userId: {
      type: String,
      required: true
    },
    text: {
      type: String,
      required: true,
      maxlength: 300
    },
    createdAt: {
      type: Date,
      default: Date.now
    },
    updatedAt: {
      type: Date,
      required: false
    }
  }],
  isDeleted: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true, // Automatically adds createdAt and updatedAt
  collection: 'posts'
});

// Custom validation to ensure posts have content
PostSchema.pre('validate', function(this: IPost) {
  const hasText = this.text && this.text.trim().length > 0;
  const hasMedia = this.mediaUrls && this.mediaUrls.length > 0;
  const hasPoll = this.poll && this.poll.question && this.poll.options && this.poll.options.length >= 2;
  
  if (!hasText && !hasMedia && !hasPoll) {
    this.invalidate('content', 'Post must have text, media, or poll content');
  }
});

// Indexes for better query performance
PostSchema.index({ createdAt: -1 }); // For sorting by newest first
PostSchema.index({ userId: 1, createdAt: -1 }); // For user's posts timeline
PostSchema.index({ 'likes': 1 }); // For finding posts liked by user
PostSchema.index({ isDeleted: 1 }); // For filtering deleted posts

// Virtual for like count
PostSchema.virtual('likeCount').get(function() {
  return this.likes ? this.likes.length : 0;
});

// Virtual for comment count
PostSchema.virtual('commentCount').get(function() {
  return this.comments ? this.comments.length : 0;
});

// Virtual for total poll votes
PostSchema.virtual('totalPollVotes').get(function() {
  if (!this.poll || !this.poll.options) return 0;
  return this.poll.options.reduce((total: number, option: any) => {
    return total + (option.votes ? option.votes.length : 0);
  }, 0);
});

// Ensure virtuals are included in JSON output
PostSchema.set('toJSON', { virtuals: true });
PostSchema.set('toObject', { virtuals: true });

export const Post = mongoose.model<IPost>('Post', PostSchema);