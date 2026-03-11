const Message = require('../models/Message');

// Get Chat History with a specific user
exports.getChatHistory = async (req, res) => {
    try {
        const { userId } = req.params;
        const currentUserId = req.user.id;

        const messages = await Message.find({
            $or: [
                { sender: currentUserId, receiver: userId },
                { sender: userId, receiver: currentUserId }
            ]
        }).sort({ createdAt: 1 }).populate({
            path: 'sharedVideo',
            populate: { path: 'userId', select: 'username profilePic' }
        });

        res.json(messages);
    } catch (err) {
        res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

// Save Message (triggered via HTTP or can be called internally if socket handles saving)
// Here we use HTTP for simplicity in file upload handling alongside message
exports.sendMessage = async (req, res) => {
    try {
        const { receiver, text, sharedVideo } = req.body;
        let imageUrl = '';

        if (req.file) {
            imageUrl = req.file.path;
        }

        const newMessageData = {
            sender: req.user.id,
            receiver,
            text,
            image: imageUrl
        };

        if (sharedVideo) {
            newMessageData.sharedVideo = sharedVideo;
        }

        const newMessage = new Message(newMessageData);

        await newMessage.save();

        // Populate before sending back to clients so realtime socket gets full video object
        await newMessage.populate({
            path: 'sharedVideo',
            populate: { path: 'userId', select: 'username profilePic' }
        });

        res.status(201).json(newMessage);
    } catch (err) {
        res.status(500).json({ message: 'Server Error', error: err.message });
    }
};
