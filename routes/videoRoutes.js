const express = require('express');
const router = express.Router();
const videoController = require('../controllers/videoController');
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');

router.post('/upload', auth, (req, res, next) => {
    upload.single('video')(req, res, (err) => {
        if (err) {
            console.error('Multer/Cloudinary Error:', err);
            return res.status(500).json({ message: 'Video upload failed', error: err.message });
        }
        next();
    });
}, videoController.uploadVideo);
router.get('/feed', videoController.getFeed);
router.get('/recommended', auth, videoController.getRecommendedFeed);
router.get('/search', videoController.searchVideos);
router.post('/interaction', auth, videoController.logInteraction);
router.get('/user/:userId', videoController.getVideosByUser);
router.put('/like/:id', auth, videoController.likeVideo);
router.post('/comment/:id', auth, videoController.commentVideo);
router.post('/comment/:id/reply/:commentId', auth, videoController.replyComment);
router.put('/comment/:id/:commentId', auth, videoController.editComment);
router.delete('/comment/:id/:commentId', auth, videoController.deleteComment);
router.post('/report/:id', auth, videoController.reportVideo);
router.get('/:id', videoController.getVideoById);
router.delete('/:id', auth, videoController.deleteVideo);

module.exports = router;
