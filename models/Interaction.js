const mongoose = require('mongoose');

const InteractionSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    videoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Video', required: true },
    type: { 
        type: String, 
        enum: ['view', 'like', 'comment', 'share'], 
        required: true 
    },
    watchTime: { type: Number, default: 0 }, // Store watch time in seconds
}, { timestamps: true });

// Prevent multiple duplicate interactions by the same user on the same video (excluding watch time updates if needed, though we will mostly append and sort by recent)
// Actually, multiple views are fine to log over time, but we'll index it for fast querying
InteractionSchema.index({ userId: 1, videoId: 1 });

module.exports = mongoose.model('Interaction', InteractionSchema);
