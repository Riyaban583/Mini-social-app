const mongoose = require('mongoose');

/**
 * Embedded subdocuments keep the entire database strictly to TWO collections:
 * `users` and `posts` (no separate likes or comments collections).
 */
const likeSubSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    username: {
      type: String,
      required: true,
      trim: true,
    },
    avatarColor: {
      type: String,
      default: '#2563EB',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const commentSubSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    username: {
      type: String,
      required: true,
      trim: true,
    },
    avatarColor: {
      type: String,
      default: '#2563EB',
    },
    text: {
      type: String,
      required: [true, 'Comment text is required'],
      trim: true,
      maxlength: [500, 'Comment cannot exceed 500 characters'],
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

/**
 * Post Schema — Collection 2 of 2 (`posts`)
 * A user can post text, image, or both (at least one is mandatory).
 * Likes and comments store usernames directly inside the post document.
 */
const postSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    username: {
      type: String,
      required: true,
      trim: true,
    },
    avatarColor: {
      type: String,
      default: '#2563EB',
    },
    text: {
      type: String,
      default: '',
      trim: true,
      maxlength: [2000, 'Post text cannot exceed 2000 characters'],
    },
    image: {
      type: String,
      default: '',
      trim: true,
    },
    likes: {
      type: [likeSubSchema],
      default: [],
    },
    comments: {
      type: [commentSubSchema],
      default: [],
    },
    // Denormalized counters make sorting by most liked/commented fast for pagination
    likesCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    commentsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    collection: 'posts',
    timestamps: true,
  }
);

// Enforce that at least text OR image is provided
postSchema.pre('validate', function ensureContent(next) {
  const hasText = Boolean(this.text && this.text.trim().length > 0);
  const hasImage = Boolean(this.image && this.image.trim().length > 0);
  if (!hasText && !hasImage) {
    this.invalidate('text', 'A post must contain either text, an image, or both.');
  }
  next();
});

// Keep denormalized counts accurate before every save
postSchema.pre('save', function syncCounts(next) {
  this.likesCount = this.likes.length;
  this.commentsCount = this.comments.length;
  next();
});

// Indexes for fast feed sorting and pagination
postSchema.index({ createdAt: -1 });
postSchema.index({ likesCount: -1, createdAt: -1 });
postSchema.index({ commentsCount: -1, createdAt: -1 });
postSchema.index({ author: 1, createdAt: -1 });

module.exports = mongoose.model('Post', postSchema);
