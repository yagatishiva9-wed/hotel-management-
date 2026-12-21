const { isConfigured, uploadImageBuffer } = require('../config/cloudinary');
const { AppError, sendSuccess } = require('../utils/apiResponse');

const uploadImage = async (req, res, next) => {
  try {
    if (!req.file) {
      return next(new AppError('Please attach an image file.', 400));
    }

    if (isConfigured) {
      const folder = req.body.folder || 'grand-horizon';
      const result = await uploadImageBuffer(req.file.buffer, folder);
      return sendSuccess(
        res,
        { url: result.secure_url, publicId: result.public_id, provider: 'cloudinary' },
        'Image uploaded to Cloudinary'
      );
    }

    // Fallback data URI when Cloudinary env keys are absent in local dev
    const base64 = req.file.buffer.toString('base64');
    const url = `data:${req.file.mimetype};base64,${base64}`;
    return sendSuccess(
      res,
      { url, provider: 'inline-dev' },
      'Image encoded locally (configure Cloudinary credentials for cloud hosting)'
    );
  } catch (err) {
    next(err);
  }
};

module.exports = { uploadImage };
