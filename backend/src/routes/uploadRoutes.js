const express = require('express');
const { uploadImage } = require('../controllers/uploadController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { upload } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.post(
  '/',
  protect,
  authorizeRoles('admin', 'restaurant_manager', 'receptionist'),
  upload.single('image'),
  uploadImage
);

module.exports = router;
