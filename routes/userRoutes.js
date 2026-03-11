const router = require('express').Router();
const userController = require('../controllers/userController');
const auth = require('../middleware/auth');

const uploadImage = require('../middleware/uploadImage');

router.get('/suggestions', auth, userController.getSuggestedUsers);
router.get('/:id', userController.getUserProfile);
router.put('/follow/:id', auth, userController.followUser);
router.put('/unfollow/:id', auth, userController.unfollowUser);
router.post('/upload-profile-pic', auth, uploadImage.single('image'), userController.uploadProfilePic);
router.post('/support', auth, userController.createSupportTicket);
router.get('/support/tickets', auth, userController.getUserTickets);

module.exports = router;
