const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");

const authMiddleware = require("../middleware/authMiddleware");

const {
    addReview,
    uploadCSV,
    getReviews,
    editReview,
    deleteReview,
    getFeedbackSummary
} = require("../controllers/reviewController");

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024
    },
    fileFilter: (req, file, cb) => {
        const extension = path.extname(file.originalname).toLowerCase();

        if (extension !== ".csv") {
            return cb(new Error("Only CSV files are allowed"));
        }

        cb(null, true);
    }
});

router.post("/manual", authMiddleware, addReview);
router.post("/upload-csv", authMiddleware, upload.single("file"), uploadCSV);
router.get("/", authMiddleware, getReviews);
router.get("/summary", authMiddleware, getFeedbackSummary);
router.put("/:id", authMiddleware, editReview);
router.delete("/:id", authMiddleware, deleteReview);

module.exports = router;
