
const mongoose = require("mongoose");
const Review = require("../models/Review");
const csv = require("csv-parser");
const { Readable } = require("stream");

// Connect to Varshini's Python AI service
const {
    analyzeReview,
    generateSummary
} = require("../../feedback-ai/aiService");

// ANALYSE REVIEW USING GEMMA AI
const getAIResult = async (text) => {
    try {
        const result = await analyzeReview(text);

        const validSentiments = ["Positive", "Negative", "Neutral"];

        const sentiment = validSentiments.includes(result.sentiment)
            ? result.sentiment
            : "Pending";

        let topic = "Uncategorized";

        if (Array.isArray(result.topics) && result.topics.length > 0) {
            topic = result.topics[0];
        }

        return { sentiment, topic };

    } catch (error) {
        console.error("AI Analysis Error:", error.message);

        return {
            sentiment: "Pending",
            topic: "Uncategorized"
        };
    }
};


// ADD MANUAL REVIEW
exports.addReview = async (req, res) => {
    try {
        const { reviewText } = req.body;

        if (typeof reviewText !== "string" || !reviewText.trim()) {
            return res.status(400).json({
                message: "Review text is required"
            });
        }

        const cleanText = reviewText.trim();

        const aiResult = await getAIResult(cleanText);

        const review = await Review.create({
            businessId: req.user.id,
            reviewText: cleanText,
            sentiment: aiResult.sentiment,
            topic: aiResult.topic
        });

        return res.status(201).json({
            message: "Review added successfully",
            review
        });

    } catch (error) {
        console.error("Add Review Error:", error);

        return res.status(500).json({
            message: "Failed to add review"
        });
    }
};


// GENERATE AI FEEDBACK SUMMARY
exports.getFeedbackSummary = async (req, res) => {
    try {
        const reviews = await Review.find({
            businessId: req.user.id
        }).sort({ createdAt: -1 });

        const savedReviews = reviews
            .filter(review =>
                ["Positive", "Negative", "Neutral"].includes(review.sentiment)
            )
            .map(review => ({
                text: review.reviewText,
                sentiment: review.sentiment,
                topics: review.topic && review.topic !== "Uncategorized"
                    ? [review.topic]
                    : [],
                date: review.createdAt.toISOString(),
                source: "Manual"
            }));

        if (savedReviews.length === 0) {
            return res.status(200).json({
                summary: "No analysed reviews available yet.",
                suggestions: [],
                statistics: { total_reviews: 0 }
            });
        }

        const result = await generateSummary(savedReviews);

        return res.status(200).json(result);

    } catch (error) {
        console.error("Feedback Summary Error:", error.message);

        return res.status(500).json({
            message: "Failed to generate AI feedback summary."
        });
    }
};

// GET ALL REVIEWS
exports.getReviews = async (req, res) => {
    try {
        const reviews = await Review.find({
            businessId: req.user.id
        }).sort({ createdAt: -1 });

        return res.status(200).json(reviews);

    } catch (error) {
        console.error("Get Reviews Error:", error);

        return res.status(500).json({
            message: "Failed to fetch reviews"
        });
    }
};


// EDIT REVIEW
exports.editReview = async (req, res) => {
    try {
        const { id } = req.params;
        const { reviewText } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid review ID"
            });
        }

        if (typeof reviewText !== "string" || !reviewText.trim()) {
            return res.status(400).json({
                message: "Review text is required"
            });
        }

        const cleanText = reviewText.trim();

        const aiResult = await getAIResult(cleanText);

        const review = await Review.findOneAndUpdate(
            {
                _id: id,
                businessId: req.user.id
            },
            {
                reviewText: cleanText,
                sentiment: aiResult.sentiment,
                topic: aiResult.topic
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!review) {
            return res.status(404).json({
                message: "Review not found"
            });
        }

        return res.status(200).json({
            message: "Review updated successfully",
            review
        });

    } catch (error) {
        console.error("Edit Review Error:", error);

        return res.status(500).json({
            message: "Failed to update review"
        });
    }
};


// DELETE REVIEW
exports.deleteReview = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid review ID"
            });
        }

        const review = await Review.findOneAndDelete({
            _id: id,
            businessId: req.user.id
        });

        if (!review) {
            return res.status(404).json({
                message: "Review not found"
            });
        }

        return res.status(200).json({
            message: "Review deleted successfully"
        });

    } catch (error) {
        console.error("Delete Review Error:", error);

        return res.status(500).json({
            message: "Failed to delete review"
        });
    }
};


// UPLOAD CSV
exports.uploadCSV = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                message: "Please upload a CSV file"
            });
        }

        const rows = [];
        const seenReviews = new Set();

        await new Promise((resolve, reject) => {
            Readable.from([req.file.buffer])
                .pipe(csv())
                .on("data", (row) => {
                    const reviewText =
                        row.reviewText ||
                        row.ReviewText ||
                        row.review ||
                        row.Review;

                    if (typeof reviewText === "string" && reviewText.trim()) {
                        const cleanText = reviewText.trim();
                        const key = cleanText.toLowerCase();

                        if (!seenReviews.has(key)) {
                            seenReviews.add(key);
                            rows.push(cleanText);
                        }
                    }
                })
                .on("end", resolve)
                .on("error", reject);
        });

        if (rows.length === 0) {
            return res.status(400).json({
                message: "No valid reviews found. Check your CSV column name."
            });
        }

        const savedReviews = [];

        // Analyse reviews one by one to avoid overloading Ollama
        for (const text of rows) {
            const aiResult = await getAIResult(text);

            savedReviews.push({
                businessId: req.user.id,
                reviewText: text,
                sentiment: aiResult.sentiment,
                topic: aiResult.topic
            });
        }

        const result = await Review.insertMany(savedReviews);

        return res.status(201).json({
            message: "CSV uploaded successfully",
            count: result.length
        });

    } catch (error) {
        console.error("CSV Upload Error:", error);

        return res.status(500).json({
            message: "CSV upload failed"
        });
    }
};
