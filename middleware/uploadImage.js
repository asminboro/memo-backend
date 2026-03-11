const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const dotenv = require('dotenv');

dotenv.config();

// Cloudinary config is already set in uploads.js or here
// Best practice: Ensure it's configured. 
cloudinary.config({
    secure: true
});

const storage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
        folder: 'meemo_profiles',
        allowed_formats: ['jpg', 'png', 'jpeg', 'webp'],
    },
});

const uploadImage = multer({ storage: storage });

module.exports = uploadImage;
