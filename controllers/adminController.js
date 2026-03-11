const User = require('../models/User');
const Video = require('../models/Video');
const SupportTicket = require('../models/SupportTicket');
const Report = require('../models/Report');

// Get All Users
exports.getAllUsers = async (req, res) => {
    try {
        const users = await User.find().select('-password');
        res.json(users);
    } catch (err) {
        res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

// Delete User (Ban)
exports.deleteUser = async (req, res) => {
    try {
        await User.findByIdAndDelete(req.params.id);
        // Optionally delete all videos by this user
        await Video.deleteMany({ userId: req.params.id });
        res.json({ message: 'User deleted' });
    } catch (err) {
        res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

// Get All Videos (Admin View)
exports.getAllVideos = async (req, res) => {
    try {
        const videos = await Video.find().populate('userId', 'username');
        res.json(videos);
    } catch (err) {
        res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

// Delete Video (Admin)
exports.deleteVideo = async (req, res) => {
    try {
        await Video.findByIdAndDelete(req.params.id);
        res.json({ message: 'Video deleted' });
    } catch (err) {
        res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

// Get All Support Tickets
exports.getAllTickets = async (req, res) => {
    try {
        const tickets = await SupportTicket.find()
            .populate('userId', 'username email profilePic')
            .sort({ createdAt: -1 });
        res.json(tickets);
    } catch (err) {
        res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

// Reply to Support Ticket
exports.replyToTicket = async (req, res) => {
    try {
        const { adminReply } = req.body;
        const ticketId = req.params.id;

        const ticket = await SupportTicket.findById(ticketId);
        if (!ticket) return res.status(404).json({ message: 'Ticket not found' });

        ticket.adminReply = adminReply;
        ticket.status = 'resolved';
        await ticket.save();

        res.json({ message: 'Replied to ticket successfully', ticket });
    } catch (err) {
        res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

// Get All Reports
exports.getReports = async (req, res) => {
    try {
        const reports = await Report.find()
            .populate('userId', 'username email')
            .populate({
                path: 'videoId',
                select: 'title videoUrl userId',
                populate: { path: 'userId', select: 'username email' }
            })
            .sort({ createdAt: -1 });
        res.json(reports);
    } catch (err) {
        res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

// Warn User based on a Report
exports.warnUser = async (req, res) => {
    try {
        const { reportId } = req.params;
        const { warningMessage } = req.body;

        const report = await Report.findById(reportId).populate('videoId');
        if (!report) return res.status(404).json({ message: 'Report not found' });

        if (!report.videoId || !report.videoId.userId) {
             return res.status(404).json({ message: 'Video or Author missing' });
        }

        const videoAuthorId = report.videoId.userId;
        const user = await User.findById(videoAuthorId);
        
        if (!user) return res.status(404).json({ message: 'Reported user not found' });

        // Add warning to user
        user.warnings.push(warningMessage || 'You have received a warning regarding your content.');
        await user.save();

        // Mark report as resolved
        report.status = 'resolved';
        await report.save();

        res.json({ message: 'User warned successfully and report resolved' });
    } catch (err) {
        res.status(500).json({ message: 'Server Error', error: err.message });
    }
};
