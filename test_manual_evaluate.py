
import pandas as pd
import requests
import json

df = pd.read_csv("manual_test_reviews.csv")

reviews = []

for _, row in df.iterrows():
    topics = [topic.strip() for topic in str(row["topics"]).split(",")]

    reviews.append({
        "text": str(row["text"]),
        "sentiment": str(row["sentiment"]).strip(),
        "topics": topics
    })

print("Total manual reviews:", len(reviews))
print("Sending reviews for evaluation...")

try:
    response = requests.post(
        "http://127.0.0.1:8000/evaluate",
        json={"reviews": reviews},
        timeout=1800
    )

    print("Status code:", response.status_code)

    result = response.json()

    if response.status_code != 200:
        print(json.dumps(result, indent=2))
    else:
        print("Total Reviews:", result["total_manual_reviews"])
        print("Successfully Evaluated:", result["successfully_evaluated"])
        print("Failed:", result["failed"])
        print("Sentiment Accuracy:", result["sentiment_accuracy"])
        print("Topic Accuracy:", result["topic_accuracy"])
        print("Full Match Accuracy:", result["full_match_accuracy"])

except requests.exceptions.ConnectionError:
    print("Error: FastAPI server is not running.")

except requests.exceptions.Timeout:
    print("Evaluation took too long.")
