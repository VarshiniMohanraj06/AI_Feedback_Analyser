
const { analyzeReview } = require("./aiService");

async function testAI() {
    try {
        const result = await analyzeReview(
            "The food was tasty and staff were friendly."
        );

        console.log("Sentiment:", result.sentiment);
        console.log("Topics:", result.topics);
        console.log("Confidence:", result.confidence);

    } catch (error) {
        console.log("Error:", error.message);
    }
}

testAI();
