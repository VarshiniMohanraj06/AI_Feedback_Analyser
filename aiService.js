async function analyzeReview(text) {
    const response = await fetch("http://127.0.0.1:8000/analyze-review", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ text })
    });

    if (!response.ok) {
        throw new Error("AI analysis failed");
    }

    return await response.json();
}

async function generateSummary(reviews) {
    const response = await fetch("http://127.0.0.1:8000/summary-saved", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ reviews })
    });

    if (!response.ok) {
        throw new Error("AI summary generation failed");
    }

    return await response.json();
}

module.exports = {
    analyzeReview,
    generateSummary
};