const mongoose = require('mongoose');
const Post = require('../models/Post');
const User = require('../models/User');
const { isValidImageSource } = require('../utils/validators');

/**
 * Formats a post document for the API response, adding `isLiked`
 * for the active user and keeping usernames of likers/commenters intact.
 */
function serializePost(post, currentUserId) {
  const likes = Array.isArray(post.likes) ? post.likes : [];
  const comments = Array.isArray(post.comments) ? post.comments : [];
  const userIdStr = currentUserId ? String(currentUserId) : null;

  const isLiked = userIdStr
    ? likes.some((like) => String(like.user) === userIdStr)
    : false;

  return {
    id: post._id,
    authorId: post.author,
    username: post.username,
    avatarColor: post.avatarColor || '#2563EB',
    text: post.text || '',
    image: post.image || '',
    likesCount: typeof post.likesCount === 'number' ? post.likesCount : likes.length,
    commentsCount:
      typeof post.commentsCount === 'number' ? post.commentsCount : comments.length,
    isLiked,
    likes: likes.map((like) => ({
      userId: like.user,
      username: like.username,
      avatarColor: like.avatarColor || '#2563EB',
      createdAt: like.createdAt,
    })),
    comments: comments.map((comment) => ({
      id: comment._id,
      userId: comment.user,
      username: comment.username,
      avatarColor: comment.avatarColor || '#2563EB',
      text: comment.text,
      createdAt: comment.createdAt,
    })),
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
  };
}

/**
 * GET /api/posts
 * Public paginated social feed with optional sort, search, and "mine" filter.
 * Query params: page, limit, sort (latest|mostLiked|mostCommented), search, mine
 */
async function getPosts(req, res, next) {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 8, 1), 30);
    const sortParam = req.query.sort || 'latest';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const mine = req.query.mine === 'true';

    const filter = {};

    if (mine) {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Please log in to view your posts.',
        });
      }
      filter.author = req.user._id;
    }

    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { text: { $regex: escaped, $options: 'i' } },
        { username: { $regex: escaped, $options: 'i' } },
      ];
    }

    let sortQuery = { createdAt: -1 };
    if (sortParam === 'mostLiked') {
      sortQuery = { likesCount: -1, createdAt: -1 };
    } else if (sortParam === 'mostCommented') {
      sortQuery = { commentsCount: -1, createdAt: -1 };
    }

    const skip = (page - 1) * limit;

    const [posts, totalPosts, totalUsers] = await Promise.all([
      Post.find(filter).sort(sortQuery).skip(skip).limit(limit).lean(),
      Post.countDocuments(filter),
      User.estimatedDocumentCount(),
    ]);

    const totalPages = Math.max(Math.ceil(totalPosts / limit), 1);
    const hasMore = page < totalPages;

    return res.status(200).json({
      success: true,
      posts: posts.map((post) => serializePost(post, req.user?._id)),
      pagination: {
        page,
        limit,
        totalPosts,
        totalPages,
        hasMore,
      },
      stats: {
        totalUsers,
        totalPosts,
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/posts/:id
 * Returns a single post for shareable deep links.
 */
async function getPostById(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid post ID.' });
    }

    const post = await Post.findById(id).lean();
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found.' });
    }

    return res.status(200).json({
      success: true,
      post: serializePost(post, req.user?._id),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/posts
 * Creates a post containing text, image (file upload or URL/data URI), or both.
 * Uploaded images are stored as validated base64 data URIs inside the `posts`
 * collection so they persist reliably on stateless hosts like Render free tier.
 */
async function createPost(req, res, next) {
  try {
    const text = typeof req.body.text === 'string' ? req.body.text.trim() : '';
    let image = '';

    if (req.file) {
      const mimeType = req.file.mimetype;
      const base64 = req.file.buffer.toString('base64');
      image = `data:${mimeType};base64,${base64}`;
    } else if (typeof req.body.image === 'string' && req.body.image.trim()) {
      const candidate = req.body.image.trim();
      if (!isValidImageSource(candidate)) {
        return res.status(400).json({
          success: false,
          message: 'Please provide a valid image URL (http/https) or upload an image file.',
        });
      }
      image = candidate;
    }

    if (!text && !image) {
      return res.status(400).json({
        success: false,
        message: 'Please add some text or an image before posting.',
      });
    }

    if (text.length > 2000) {
      return res.status(400).json({
        success: false,
        message: 'Post text cannot exceed 2000 characters.',
      });
    }

    const post = await Post.create({
      author: req.user._id,
      username: req.user.username,
      avatarColor: req.user.avatarColor,
      text,
      image,
    });

    return res.status(201).json({
      success: true,
      message: 'Post published successfully.',
      post: serializePost(post, req.user._id),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/posts/:id
 * Deletes a post (only the post owner is permitted).
 */
async function deletePost(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid post ID.' });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found.' });
    }

    if (String(post.author) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'You can only delete your own posts.',
      });
    }

    await post.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Post deleted.',
      postId: id,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/posts/:id/like
 * Toggles the logged-in user's like on a post and persists their username.
 */
async function toggleLike(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid post ID.' });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found.' });
    }

    const existingIndex = post.likes.findIndex(
      (like) => String(like.user) === String(req.user._id)
    );

    if (existingIndex >= 0) {
      post.likes.splice(existingIndex, 1);
    } else {
      post.likes.push({
        user: req.user._id,
        username: req.user.username,
        avatarColor: req.user.avatarColor,
        createdAt: new Date(),
      });
    }

    await post.save();

    return res.status(200).json({
      success: true,
      liked: existingIndex < 0,
      post: serializePost(post, req.user._id),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/posts/:id/comments
 * Appends a new comment containing the commenter's username to the post.
 */
async function addComment(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid post ID.' });
    }

    const text = typeof req.body.text === 'string' ? req.body.text.trim() : '';
    if (!text) {
      return res.status(400).json({
        success: false,
        message: 'Comment text cannot be empty.',
      });
    }

    if (text.length > 500) {
      return res.status(400).json({
        success: false,
        message: 'Comment cannot exceed 500 characters.',
      });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found.' });
    }

    post.comments.push({
      user: req.user._id,
      username: req.user.username,
      avatarColor: req.user.avatarColor,
      text,
      createdAt: new Date(),
    });

    await post.save();

    return res.status(201).json({
      success: true,
      message: 'Comment added.',
      post: serializePost(post, req.user._id),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/posts/:id/comments/:commentId
 * Allows comment author or post owner to remove a comment.
 */
async function deleteComment(req, res, next) {
  try {
    const { id, commentId } = req.params;
    if (
      !mongoose.Types.ObjectId.isValid(id) ||
      !mongoose.Types.ObjectId.isValid(commentId)
    ) {
      return res.status(400).json({ success: false, message: 'Invalid ID.' });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found.' });
    }

    const comment = post.comments.id(commentId);
    if (!comment) {
      return res.status(404).json({ success: false, message: 'Comment not found.' });
    }

    const isCommentOwner = String(comment.user) === String(req.user._id);
    const isPostOwner = String(post.author) === String(req.user._id);

    if (!isCommentOwner && !isPostOwner) {
      return res.status(403).json({
        success: false,
        message: 'You are not allowed to delete this comment.',
      });
    }

    comment.deleteOne();
    await post.save();

    return res.status(200).json({
      success: true,
      message: 'Comment deleted.',
      post: serializePost(post, req.user._id),
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getPosts,
  getPostById,
  createPost,
  deletePost,
  toggleLike,
  addComment,
  deleteComment,
};
