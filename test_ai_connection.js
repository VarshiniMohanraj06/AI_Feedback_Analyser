
async function testAI() {
    try {
        const response = await fetch("http://127.0.0.1:8000/analyze-review", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                text: "The food was tasty and staff were friendly."
            })
        });

        const result = await response.json();

        console.log("Sentiment:", result.sentiment);
        console.log("Topics:", result.topics);
        console.log("Confidence:", result.confidence);

    } catch (error) {
        console.log("AI server connection failed");
    }
}

testAI();
