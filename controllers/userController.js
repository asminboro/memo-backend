const User = require('../models/User');
const SupportTicket = require('../models/SupportTicket');

// Get User Profile
exports.getUserProfile = async (req, res) => {
    try {
        const mongoose = require('mongoose');
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ message: 'Invalid user ID' });
        }

        const user = await User.findById(req.params.id)
            .select('-password')
            .populate('followers', 'username profilePic')
            .populate('following', 'username profilePic');

        if (!user) return res.status(404).json({ message: 'User not found' });
        res.json(user);
    } catch (err) {
        res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

// Follow User
exports.followUser = async (req, res) => {
    if (req.user.id === req.params.id) {
        return res.status(400).json({ message: 'You cannot follow yourself' });
    }

    try {
        const userToFollow = await User.findById(req.params.id);
        const currentUser = await User.findById(req.user.id);

        if (!userToFollow || !currentUser) return res.status(404).json({ message: 'User not found' });

        if (!userToFollow.followers.includes(req.user.id)) {
            await userToFollow.updateOne({ $push: { followers: req.user.id } });
            await currentUser.updateOne({ $push: { following: req.params.id } });
            res.json({ message: 'User followed' });
        } else {
            res.status(403).json({ message: 'You already follow this user' });
        }
    } catch (err) {
        res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

// Upload Profile Picture
exports.uploadProfilePic = async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ message: 'User not found' });

        user.profilePic = req.file.path;
        await user.save();

        res.json({ message: 'Profile picture updated', profilePic: user.profilePic });
    } catch (err) {
        res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

// Get Suggested Users
exports.getSuggestedUsers = async (req, res) => {
    try {
        const currentUser = await User.findById(req.user.id);

        // Find users not in following list and not self
        const suggestions = await User.find({
            _id: { $nin: [...currentUser.following, req.user.id] }
        })
            .limit(5)
            .select('username profilePic followers');

        res.json(suggestions);
    } catch (err) {
        res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

// Unfollow User
exports.unfollowUser = async (req, res) => {
    if (req.user.id === req.params.id) {
        return res.status(400).json({ message: 'You cannot unfollow yourself' });
    }

    try {
        const userToUnfollow = await User.findById(req.params.id);
        const currentUser = await User.findById(req.user.id);

        if (!userToUnfollow || !currentUser) return res.status(404).json({ message: 'User not found' });

        if (userToUnfollow.followers.includes(req.user.id)) {
            await userToUnfollow.updateOne({ $pull: { followers: req.user.id } });
            await currentUser.updateOne({ $pull: { following: req.params.id } });
            res.json({ message: 'User unfollowed' });
        } else {
            res.status(403).json({ message: 'You do not follow this user' });
        }
    } catch (err) {
        res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

// Create Support Ticket
exports.createSupportTicket = async (req, res) => {
    try {
        const { message } = req.body;
        if (!message) return res.status(400).json({ message: 'Message is required' });

        const ticket = new SupportTicket({
            userId: req.user.id,
            message
        });

        await ticket.save();
        res.status(201).json({ message: 'Support ticket submitted successfully', ticket });

    } catch (err) {
        console.error('Error creating support ticket:', err);
        res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

// Get User's Own Support Tickets
exports.getUserTickets = async (req, res) => {
    try {
        const tickets = await SupportTicket.find({ userId: req.user.id })
            .sort({ createdAt: -1 });
        res.json(tickets);
    } catch (err) {
        console.error('Error fetching support tickets:', err);
        res.status(500).json({ message: 'Server Error', error: err.message });
    }
};
