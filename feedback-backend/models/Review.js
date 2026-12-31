
const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
    {
        businessId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        reviewText: {
            type: String,
            required: true,
            trim: true
        },

        sentiment: {
            type: String,
            enum: ["Positive", "Negative", "Neutral", "Pending"],
            default: "Pending"
        },

        topic: {
            type: String,
            default: "Uncategorized",
            trim: true
        }
    },
    {
        timestamps: true
    }
);

reviewSchema.index({
    businessId: 1,
    createdAt: -1
});

module.exports = mongoose.model("Review", reviewSchema);
