const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const dotenv = require('dotenv');

dotenv.config();

cloudinary.config({
    secure: true
});

console.log('Cloudinary Config:', cloudinary.config());

const storage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
        folder: 'meemo_videos',
        resource_type: 'video',
        allowed_formats: ['mp4', 'mov', 'avi', 'mkv'],
    },
});

const upload = multer({ storage: storage });

module.exports = upload;
