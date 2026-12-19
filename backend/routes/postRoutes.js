const express = require('express');
const multer = require('multer');
const {
  getPosts,
  getPostById,
  createPost,
  deletePost,
  toggleLike,
  addComment,
  deleteComment,
} = require('../controllers/postController');
const { protect, optionalAuth } = require('../middleware/auth');
const { ALLOWED_IMAGE_MIMES } = require('../utils/validators');

// Store uploads in memory so we can persist them as validated base64 data URIs
// inside MongoDB (works seamlessly on ephemeral hosts like Render free tier).
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 3 * 1024 * 1024, // 3 MB limit
  },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_IMAGE_MIMES.has(file.mimetype)) {
      const error = new Error('Only JPG, PNG, WEBP, and GIF images are allowed.');
      error.statusCode = 400;
      return cb(error, false);
    }
    return cb(null, true);
  },
});

const router = express.Router();

// Public feed (optional auth computes `isLiked` when user is signed in)
router.get('/', optionalAuth, getPosts);
router.get('/:id', optionalAuth, getPostById);

// Protected actions
router.post('/', protect, upload.single('imageFile'), createPost);
router.delete('/:id', protect, deletePost);
router.post('/:id/like', protect, toggleLike);
router.post('/:id/comments', protect, addComment);
router.delete('/:id/comments/:commentId', protect, deleteComment);

module.exports = router;
