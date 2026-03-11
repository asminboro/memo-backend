const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');

router.get('/users', auth, admin, adminController.getAllUsers);
router.delete('/users/:id', auth, admin, adminController.deleteUser);
router.get('/videos', auth, admin, adminController.getAllVideos);
router.delete('/videos/:id', auth, admin, adminController.deleteVideo);
router.get('/support', auth, admin, adminController.getAllTickets);
router.put('/support/:id', auth, admin, adminController.replyToTicket);
router.get('/reports', auth, admin, adminController.getReports);
router.post('/reports/:reportId/warn', auth, admin, adminController.warnUser);

module.exports = router;
