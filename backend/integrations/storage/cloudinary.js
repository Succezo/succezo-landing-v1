const { config } = require('../../config/env');

async function uploadImage({ file, folder, publicId }) {
  return {
    public_id: publicId || Date.now().toString(),
    secure_url: 'https://res.cloudinary.com/demo/image/upload/sample.jpg',
    width: 800,
    height: 600,
  };
}

async function deleteImage(publicId) {
  return { deleted: true, public_id: publicId };
}

async function getImageUrl(publicId, transformations) {
  return `https://res.cloudinary.com/${config.CLOUDINARY_CLOUD_NAME}/image/upload/${publicId}`;
}

module.exports = { uploadImage, deleteImage, getImageUrl };
