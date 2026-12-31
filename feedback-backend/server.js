
const dns = require("dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const express = require("express");
const cors = require("cors");
const multer = require("multer");

require("dotenv").config();

const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const reviewRoutes = require("./routes/reviewRoutes");

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/", (req, res) => {
    res.send("AI Feedback Analyser Backend Running!");
});

app.use("/api/auth", authRoutes);
app.use("/api/reviews", reviewRoutes);

// INVALID ROUTE
app.use((req, res) => {
    res.status(404).json({
        message: "API route not found"
    });
});

// ERROR HANDLING
app.use((err, req, res, next) => {
    console.error("Server Error:", err.message);

    if (err instanceof multer.MulterError) {
        return res.status(400).json({
            message: err.code === "LIMIT_FILE_SIZE"
                ? "File size must be below 5 MB"
                : "File upload error"
        });
    }

    if (err.message === "Only CSV files are allowed") {
        return res.status(400).json({
            message: err.message
        });
    }

    return res.status(500).json({
        message: "Internal server error"
    });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        await connectDB();

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();
