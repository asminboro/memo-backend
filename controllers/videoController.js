const Video = require('../models/Video');
const Interaction = require('../models/Interaction');
const Report = require('../models/Report');

// Upload Video
exports.uploadVideo = async (req, res) => {
    try {
        const { title, description } = req.body;
        if (!req.file) return res.status(400).json({ message: 'No video uploaded' });

        const newVideo = new Video({
            userId: req.user.id,
            title,
            description,
            videoUrl: req.file.path // Cloudinary URL
        });

        await newVideo.save();
        res.status(201).json(newVideo);
    } catch (err) {
        console.error('Error in uploadVideo:', err);
        res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

// Get Video Feed (Infinite Scroll)
exports.getFeed = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        const videos = await Video.find()
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .populate('userId', 'username profilePic');

        res.json(videos);
    } catch (err) {
        console.error('Error in getFeed:', err);
        res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

// Get Single Video by Id
exports.getVideoById = async (req, res) => {
    try {
        const video = await Video.findById(req.params.id).populate('userId', 'username profilePic');
        if (!video) return res.status(404).json({ message: 'Video not found' });
        res.json(video);
    } catch (err) {
        console.error('Error in getVideoById:', err);
        res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

// Get Videos by User
exports.getVideosByUser = async (req, res) => {
    try {
        console.log(`Fetching videos for user: ${req.params.userId}`);
        const videos = await Video.find({ userId: req.params.userId }).sort({ createdAt: -1 });
        console.log(`Found ${videos.length} videos for user ${req.params.userId}`);
        res.json(videos);
    } catch (err) {
        console.error('Error in getVideosByUser:', err);
        res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

// Like Video
exports.likeVideo = async (req, res) => {
    try {
        console.log('Like request for video:', req.params.id, 'User:', req.user);
        const video = await Video.findById(req.params.id);
        if (!video) return res.status(404).json({ message: 'Video not found' });

        if (video.likes.includes(req.user.id)) {
            video.likes = video.likes.filter(id => id.toString() !== req.user.id);
            // Optionally remove interaction here if we want to clean it up
        } else {
            video.likes.push(req.user.id);
            // Log this like interaction for the AI recommendation
            await Interaction.findOneAndUpdate(
                { userId: req.user.id, videoId: video._id, type: 'like' },
                { userId: req.user.id, videoId: video._id, type: 'like' },
                { upsert: true, new: true }
            );
        }

        await video.save();
        res.json(video);
    } catch (err) {
        console.error('Error in likeVideo:', err);
        res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

// Comment on Video
exports.commentVideo = async (req, res) => {
    try {
        const video = await Video.findById(req.params.id);
        if (!video) return res.status(404).json({ message: 'Video not found' });

        const newComment = {
            userId: req.user.id,
            text: req.body.text
        };

        video.comments.push(newComment);
        await video.save();
        res.json(video);
    } catch (err) {
        res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

// Reply to Comment
exports.replyComment = async (req, res) => {
    try {
        const video = await Video.findById(req.params.id);
        if (!video) return res.status(404).json({ message: 'Video not found' });

        const comment = video.comments.id(req.params.commentId);
        if (!comment) return res.status(404).json({ message: 'Comment not found' });

        const newReply = {
            userId: req.user.id,
            text: req.body.text
        };

        comment.replies.push(newReply);
        await video.save();
        res.json(video);
    } catch (err) {
        res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

// Edit Comment
exports.editComment = async (req, res) => {
    try {
        const video = await Video.findById(req.params.id);
        if (!video) return res.status(404).json({ message: 'Video not found' });

        const comment = video.comments.id(req.params.commentId);
        if (!comment) return res.status(404).json({ message: 'Comment not found' });

        if (comment.userId.toString() !== req.user.id) {
            return res.status(403).json({ message: 'Unauthorized' });
        }

        comment.text = req.body.text;
        await video.save();
        res.json(video);
    } catch (err) {
        res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

// Delete Comment
exports.deleteComment = async (req, res) => {
    try {
        const video = await Video.findById(req.params.id);
        if (!video) return res.status(404).json({ message: 'Video not found' });

        const comment = video.comments.id(req.params.commentId);
        if (!comment) return res.status(404).json({ message: 'Comment not found' });

        if (comment.userId.toString() !== req.user.id && !req.user.isAdmin) {
            return res.status(403).json({ message: 'Unauthorized' });
        }

        comment.deleteOne();
        await video.save();
        res.json(video);
    } catch (err) {
        res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

// Delete Video (Owner or Admin)
exports.deleteVideo = async (req, res) => {
    try {
        const video = await Video.findById(req.params.id);
        if (!video) return res.status(404).json({ message: 'Video not found' });

        if (video.userId.toString() !== req.user.id && !req.user.isAdmin) {
            return res.status(403).json({ message: 'Unauthorized' });
        }

        await video.deleteOne();
        res.json({ message: 'Video deleted' });
    } catch (err) {
        res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

// Log Interaction (View, Share, WatchTime)
exports.logInteraction = async (req, res) => {
    try {
        const { videoId, type, watchTime } = req.body;
        const userId = req.user.id;

        // Find existing interaction of same type and update watch time, or create new
        if (type === 'view') {
            await Interaction.findOneAndUpdate(
                { userId, videoId, type: 'view' },
                { $max: { watchTime: watchTime || 0 } }, // Keep the highest watch time recorded for this video
                { upsert: true, new: true }
            );
        } else {
            await Interaction.findOneAndUpdate(
                { userId, videoId, type },
                { userId, videoId, type },
                { upsert: true, new: true }
            );
        }

        res.status(200).json({ message: 'Interaction logged' });
    } catch (err) {
        console.error('Error logging interaction:', err);
        res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

// Recommended Feed (AI Algorithm)
exports.getRecommendedFeed = async (req, res) => {
    try {
        const userId = req.user?.id;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        if (!userId) {
            // Fallback to generic feed if not authenticated
            return exports.getFeed(req, res);
        }

        // 1. Get User's Interactions (Learn what they like)
        const recentInteractions = await Interaction.find({ userId })
            .sort({ createdAt: -1 })
            .limit(100)
            .populate({ path: 'videoId', select: 'userId likes' });

        // 2. Identify favorite creators (whose videos they liked or viewed long enough)
        const creatorScores = {};
        const seenVideoIds = new Set();

        recentInteractions.forEach(interaction => {
            if (!interaction.videoId) return;
            if (!interaction.videoId.userId) return;

            const creatorId = interaction.videoId.userId.toString();
            seenVideoIds.add(interaction.videoId._id.toString());
            
            if (!creatorScores[creatorId]) creatorScores[creatorId] = 0;

            if (interaction.type === 'like') creatorScores[creatorId] += 5;
            if (interaction.type === 'comment') creatorScores[creatorId] += 3;
            if (interaction.type === 'share') creatorScores[creatorId] += 10;
            if (interaction.type === 'view') {
                // Example: 1 point for every 5 seconds watched
                creatorScores[creatorId] += Math.min(10, Math.floor(interaction.watchTime / 5)); 
            }
        });

        // Get top 5 favorite creators
        const favoriteCreators = Object.entries(creatorScores)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([id]) => id);

        // 3. Find Candidate Videos
        let candidateVideos = [];
        
        // Fetch fresh unseen videos from favorite creators
        const favoriteCreatorVideos = await Video.find({
            userId: { $in: favoriteCreators },
            _id: { $nin: Array.from(seenVideoIds) }
        }).sort({ createdAt: -1 }).limit(limit).populate('userId', 'username profilePic');

        candidateVideos = [...favoriteCreatorVideos];

        // Fill remaining slots with trending/recent unseen videos across the platform
        const needed = limit - candidateVideos.length;
        if (needed > 0) {
            const genericVideos = await Video.find({
                _id: { $nin: [...Array.from(seenVideoIds), ...candidateVideos.map(v => v._id)] }
            }).sort({ createdAt: -1 }).limit(needed).populate('userId', 'username profilePic');
            
            candidateVideos = [...candidateVideos, ...genericVideos];
        }

        // If we still need more videos (e.g. they watched everything unseen), just start recycling popular seen ones
        if (candidateVideos.length < limit) {
             const fallbackNeeded = limit - candidateVideos.length;
             const fallbackVideos = await Video.find({
                 _id: { $nin: candidateVideos.map(v => v._id) }
             }).sort({ createdAt: -1 }).limit(fallbackNeeded).populate('userId', 'username profilePic');
             candidateVideos = [...candidateVideos, ...fallbackVideos];
        }

        // Shuffle the results slightly to avoid seeing blocks of the same creator
        candidateVideos = candidateVideos.sort(() => Math.random() - 0.5);

        res.json(candidateVideos);

    } catch (err) {
        console.error('Error fetching recommended feed:', err);
        res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

// Report Video
exports.reportVideo = async (req, res) => {
    try {
        const { reason } = req.body;
        const videoId = req.params.id;
        const userId = req.user.id;

        const video = await Video.findById(videoId);
        if (!video) return res.status(404).json({ message: 'Video not found' });

        const existingReport = await Report.findOne({ userId, videoId });
        if (existingReport) {
            return res.status(400).json({ message: 'You have already reported this video' });
        }

        const newReport = new Report({ userId, videoId, reason });
        await newReport.save();

        res.status(201).json({ message: 'Video reported successfully' });
    } catch (err) {
        console.error('Error reporting video:', err);
        res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

// Search Videos
exports.searchVideos = async (req, res) => {
    try {
        const query = req.query.q || '';
        if (!query.trim()) return res.json([]);

        // Search by video title (case-insensitive)
        const videos = await Video.find({
            title: { $regex: query, $options: 'i' }
        })
        .populate('userId', 'username profilePic')
        .sort({ createdAt: -1 })
        .limit(20);

        res.json(videos);
    } catch (err) {
        console.error('Error in searchVideos:', err);
        res.status(500).json({ message: 'Server Error', error: err.message });
    }
};
