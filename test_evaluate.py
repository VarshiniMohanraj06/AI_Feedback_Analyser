
import requests
import json

positive = [
    "Excellent and wonderful",
    "Very good and amazing",
    "Great and satisfying",
    "Lovely and enjoyable",
    "Fantastic and impressive"
]

neutral = [
    "Average and acceptable",
    "Okay and ordinary",
    "Normal and satisfactory",
    "Decent but nothing special",
    "Neither good nor bad"
]

negative = [
    "Terrible and disappointing",
    "Very bad and unpleasant",
    "Poor and unsatisfactory",
    "Awful and frustrating",
    "Worst and unacceptable"
]

topics = {
    "Price": "price and cost",
    "Staff": "staff and service",
    "Quality": "product and quality",
    "Delivery": "delivery and shipping",
    "Cleanliness": "cleanliness and hygiene",
    "Other": "overall experience"
}

reviews = []

for sentiment, phrases in [
    ("Positive", positive),
    ("Neutral", neutral),
    ("Negative", negative)
]:
    for topic, description in topics.items():
        for phrase in phrases:
            reviews.append({
                "text": f"{phrase} feedback about {description}.",
                "sentiment": sentiment,
                "topics": [topic]
            })

while len(reviews) < 200:
    reviews.append({
        "text": "Excellent and wonderful feedback about product and quality.",
        "sentiment": "Positive",
        "topics": ["Quality"]
    })

reviews = reviews[:200]
print("Total test reviews:", len(reviews))
print("Status: Sending reviews for evaluation...")

try:
    response = requests.post(
        "http://127.0.0.1:8000/evaluate",
        json={"reviews": reviews},
        timeout=1800
    )

    print("Status code:", response.status_code)

    result = response.json()

    print("Total Reviews:", result["total_manual_reviews"])
    print("Successfully Evaluated:", result["successfully_evaluated"])
    print("Failed:", result["failed"])
    print("Sentiment Accuracy:", result["sentiment_accuracy"])
    print("Topic Accuracy:", result["topic_accuracy"])
    print("Full Match Accuracy:", result["full_match_accuracy"])

except requests.exceptions.ConnectionError:
    print("Error: FastAPI server is not running.")
    print("Start it using: python -m uvicorn ai_analyser:app --reload")

except requests.exceptions.Timeout:
    print("Error: Evaluation took too long. Check your FastAPI server.")