const router = require('express').Router();
const chatController = require('../controllers/chatController');
const auth = require('../middleware/auth');
const uploadImage = require('../middleware/uploadImage');

router.get('/history/:userId', auth, chatController.getChatHistory);
router.post('/send', auth, uploadImage.single('image'), chatController.sendMessage);

module.exports = router;
