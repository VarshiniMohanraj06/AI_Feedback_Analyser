
import json
import re
import hashlib
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, date
from collections import Counter
from typing import List, Optional

import pandas as pd
import requests

from fastapi import FastAPI, UploadFile, File, HTTPException
from pydantic import BaseModel, Field


app = FastAPI(title="AI Feedback Analyser")
@app.get("/")
def home():
    return {"message": "AI Feedback Analyser API is running"}

OLLAMA_URL = "http://localhost:11434/api/generate"
MODEL_NAME = "gemma3:4b"

SENTIMENTS = ["Positive", "Neutral", "Negative"]

TOPICS = [
    "Price",
    "Staff",
    "Quality",
    "Delivery",
    "Cleanliness",
    "Other"
]


class ReviewInput(BaseModel):
    text: str
    rating: Optional[float] = None
    date: Optional[str] = None
    source: Optional[str] = "Manual"


class BatchInput(BaseModel):
    reviews: List[ReviewInput]


class SavedReviewInput(BaseModel):
    text: str
    sentiment: str
    topics: List[str]
    date: Optional[str] = None
    rating: Optional[float] = None
    source: Optional[str] = "Manual"


class SavedReviewsInput(BaseModel):
    reviews: List[SavedReviewInput]


class ManualLabel(BaseModel):
    text: str
    sentiment: str
    topics: List[str]


class EvaluationInput(BaseModel):
    reviews: List[ManualLabel]



def clean_text(text):
    if not isinstance(text, str):
        return ""

    return " ".join(text.strip().split())


def review_hash(text):
    normalized = clean_text(text).lower()
    return hashlib.sha256(normalized.encode("utf-8")).hexdigest()

def analyse_with_gemma(review):
   
    prompt = f"""
You are a strict customer feedback analysis system.

Analyse this customer review:
{review}

Return ONLY a valid JSON object with these exact fields:
- sentiment: string, exactly Positive, Neutral, or Negative
- topics: list containing Price, Staff, Quality, Delivery, Cleanliness, or Other
- confidence: number between 0 and 1

STRICT RULES FOR TOPICS:
1. Select only topics clearly mentioned in the review.
2. Never guess or add topics based on assumptions.
3. If the review mentions only Quality, return ["Quality"].
4. Do not add Staff unless the review specifically refers to staff or their service.
5. Do not add Price unless price, cost, or value is discussed.
6. Do not add Delivery unless delivery or shipping is discussed.
7. Do not add Cleanliness unless cleanliness or hygiene is discussed.
8. Multiple topics are allowed only when each is clearly mentioned.
9. Use Other only when no specific topic applies.
10. Positive or negative sentiment alone does not determine the topic.

Example:
Review: "The product quality is excellent."
Output: {{"sentiment":"Positive","topics":["Quality"],"confidence":0.95}}

Review: "Good product and friendly staff."
Output: {{"sentiment":"Positive","topics":["Quality","Staff"],"confidence":0.95}}

Do not return null values.
Do not return explanations.
"""
    for attempt in range(2):
        try:
            response = requests.post(
                OLLAMA_URL,
                json={
                    "model": MODEL_NAME,
                    "prompt": prompt,
                    "stream": False,
                    "format": "json",
                    "options": {
                        "temperature": 0
                    }
                },
                timeout=180
            )

            response.raise_for_status()

            result = json.loads(response.json()["response"])

            sentiment = result.get("sentiment")

            if not isinstance(sentiment, str):
                prompt += """
Your previous response had an invalid sentiment.
Return sentiment as a string: Positive, Neutral, or Negative.
Try again and return valid JSON only.
"""
                continue

            sentiment = sentiment.strip().lower()

            if "positive" in sentiment:
                sentiment = "Positive"
            elif "negative" in sentiment:
                sentiment = "Negative"
            elif "neutral" in sentiment:
                sentiment = "Neutral"
            else:
                prompt += """
Your previous sentiment was invalid.
Choose exactly Positive, Neutral, or Negative.
Return valid JSON only.
"""
                continue

            topics = result.get("topics", [])

            if isinstance(topics, str):
                topics = [topics]

            if not isinstance(topics, list):
                topics = []

            valid_topics = {
                topic.lower(): topic
                for topic in TOPICS
            }

            topics = [
                valid_topics[topic.strip().lower()]
                for topic in topics
                if isinstance(topic, str)
                and topic.strip().lower() in valid_topics
            ]

            topics = list(dict.fromkeys(topics))

            review_lower = review.lower()

            topic_keywords = {
                "Price": ["price", "cost", "expensive", "cheap", "worth the price", "value for money"],
                "Staff": ["staff", "employee", "employees", "waiter", "waitress", "service by staff", "support team"],
                "Quality": ["quality", "product", "food", "taste", "excellent product", "poor product"],
                "Delivery": ["delivery", "delivered", "shipping", "shipment", "late delivery"],
                "Cleanliness": ["clean", "dirty", "hygiene", "hygienic", "cleanliness"]
            }

            detected_topics = []

            for topic, keywords in topic_keywords.items():
                if any(keyword in review_lower for keyword in keywords):
                    detected_topics.append(topic)

            topics = [topic for topic in topics if topic in detected_topics]

            if not topics:
                topics = detected_topics if detected_topics else ["Other"]

            try:
                confidence = float(result.get("confidence", 0))
            except (ValueError, TypeError):
                confidence = 0.0

            confidence = max(0.0, min(1.0, confidence))

            return {
                "sentiment": sentiment,
                "topics": topics,
                "confidence": confidence
            }

        except requests.RequestException as e:
            raise RuntimeError(f"Ollama connection failed: {e}")

        except (ValueError, KeyError, TypeError) as e:
            if attempt == 1:
                raise RuntimeError(f"Invalid AI response: {e}")

    raise RuntimeError("AI failed to return a valid sentiment after retry")

def analyse_reviews(reviews):
    results = []
    seen = set()

    skipped_empty = 0
    skipped_duplicate = 0
    failed = 0

    for index, review in enumerate(reviews):

        text = clean_text(review.text)

        if not text:
            skipped_empty += 1
            continue

        review_id = review_hash(text)

        if review_id in seen:
            skipped_duplicate += 1
            continue

        seen.add(review_id)

        try:
            ai_result = analyse_with_gemma(text)

            results.append({
                "review_id": review_id,
                "text": text,
                "rating": review.rating,
                "date": review.date,
                "source": review.source,
                "sentiment": ai_result["sentiment"],
                "topics": ai_result["topics"],
                "confidence": ai_result["confidence"]
            })

        except RuntimeError as e:
            failed += 1

            results.append({
                "review_id": review_id,
                "text": text,
                "rating": review.rating,
                "date": review.date,
                "source": review.source,
                "sentiment": None,
                "topics": [],
                "confidence": 0.0,
                "error": str(e)
            })

    return {
        "total_input": len(reviews),
        "processed": len(results) - failed,
        "skipped_empty": skipped_empty,
        "skipped_duplicate": skipped_duplicate,
        "failed": failed,
        "results": results
    }


def calculate_dashboard(results):

    valid_results = [
        r for r in results
        if r.get("sentiment") in SENTIMENTS
    ]

    total = len(valid_results)

    sentiment_counts = Counter(
        r["sentiment"] for r in valid_results
    )

    sentiment_percentages = {}

    for sentiment in SENTIMENTS:
        count = sentiment_counts[sentiment]

        percentage = (
            round(count / total * 100, 2)
            if total > 0 else 0
        )

        sentiment_percentages[sentiment] = percentage

    topic_counts = Counter()
    topic_sentiments = Counter()

    for review in valid_results:
        for topic in review["topics"]:

            topic_counts[topic] += 1

            topic_sentiments[
                (topic, review["sentiment"])
            ] += 1

    complaints = []

    for topic, count in topic_counts.items():

        negative_count = topic_sentiments[
            (topic, "Negative")
        ]

        if negative_count > 0:

            complaints.append({
                "topic": topic,
                "count": negative_count
            })

    complaints.sort(
        key=lambda x: x["count"],
        reverse=True
    )

    praise = []

    for topic, count in topic_counts.items():

        positive_count = topic_sentiments[
            (topic, "Positive")
        ]

        if positive_count > 0:

            praise.append({
                "topic": topic,
                "count": positive_count
            })

    praise.sort(
        key=lambda x: x["count"],
        reverse=True
    )

    weekly_trend = {}

    for review in valid_results:

        review_date = review.get("date")

        if not review_date:
            continue

        try:
            parsed_date = datetime.strptime(
                review_date[:10],
                "%Y-%m-%d"
            )

            week = parsed_date.strftime("%G-W%V")

            if week not in weekly_trend:
                weekly_trend[week] = Counter()

            weekly_trend[week][review["sentiment"]] += 1

        except ValueError:
            continue

    weekly_trend = {
        week: dict(counts)
        for week, counts in sorted(weekly_trend.items())
    }

    return {
        "total_reviews": total,
        "sentiment_counts": dict(sentiment_counts),
        "sentiment_percentages": sentiment_percentages,
        "topic_counts": dict(topic_counts),
        "top_complaints": complaints[:5],
        "top_praise": praise[:5],
        "weekly_trend": weekly_trend
    }


def generate_summary(dashboard, results):

    if dashboard["total_reviews"] == 0:
        return {
            "summary": "No successfully analysed reviews available.",
            "suggestions": []
        }

    negative_topics = dashboard["top_complaints"][:3]
    positive_topics = dashboard["top_praise"][:3]

    sample_reviews = [
        {
            "sentiment": r["sentiment"],
            "topics": r["topics"],
            "text": r["text"][:300]
        }
        for r in results
        if r.get("sentiment") in SENTIMENTS
    ][:5]

    prompt = f"""
You are a customer feedback business analyst.

Analyse these actual review statistics and sample reviews.

Statistics:
{json.dumps(dashboard, ensure_ascii=False)}

Sample reviews:
{json.dumps(sample_reviews, ensure_ascii=False)}

Write:
1. A short summary of customer feedback.
2. Exactly three practical improvement suggestions.

Use only the provided statistics and review samples.
Do not invent numbers or claim that all customers said something.
Mention positive feedback as well as complaints when relevant.

Return JSON only:
{{
    "summary": "Short summary",
    "suggestions": [
        "Suggestion one",
        "Suggestion two",
        "Suggestion three"
    ]
}}
"""

    try:
        response = requests.post(
            OLLAMA_URL,
            json={
                "model": MODEL_NAME,
                "prompt": prompt,
                "stream": False,
                "format": "json",
                "options": {
                    "temperature": 0
                }
            },
            timeout=180
        )

        response.raise_for_status()

        result = json.loads(
            response.json()["response"]
        )

        summary = result.get("summary", "")

        suggestions = result.get("suggestions", [])

        if not isinstance(summary, str):
            summary = ""

        if not isinstance(suggestions, list):
            suggestions = []

        suggestions = [
            str(s).strip()
            for s in suggestions[:3]
            if str(s).strip()
        ]

        while len(suggestions) < 3:
            suggestions.append(
                "Review customer feedback regularly "
                "and investigate recurring issues."
            )

        return {
            "summary": summary,
            "suggestions": suggestions[:3]
        }

    except Exception:
        return {
            "summary": (
                "Summary generation failed. "
                "The calculated review statistics "
                "are still available."
            ),
            "suggestions": [
                "Investigate the most frequent negative feedback.",
                "Continue improving topics receiving positive feedback.",
                "Review customer comments regularly."
            ]
        }


@app.get("/health")
def health():

    try:
        response = requests.get(
            "http://localhost:11434/api/tags",
            timeout=10
        )

        response.raise_for_status()

        models = response.json().get("models", [])

        available = any(
            model.get("name") == MODEL_NAME
            or model.get("name", "").startswith(MODEL_NAME + ":")
            for model in models
        )

        return {
            "status": "running",
            "ollama": "connected",
            "model": MODEL_NAME,
            "model_available": available
        }

    except requests.RequestException:
        return {
            "status": "running",
            "ollama": "disconnected",
            "model": MODEL_NAME,
            "model_available": False
        }


@app.post("/analyze-review")
def analyze_review(review: ReviewInput):

    if not clean_text(review.text):
        raise HTTPException(
            status_code=400,
            detail="Review text cannot be empty"
        )

    try:
        result = analyse_with_gemma(
            clean_text(review.text)
        )

        return {
            "text": clean_text(review.text),
            "rating": review.rating,
            "date": review.date,
            "source": review.source,
            **result
        }

    except RuntimeError as e:
        raise HTTPException(
            status_code=503,
            detail=str(e)
        )


@app.post("/analyze-batch")
def analyze_batch(data: BatchInput):

    if len(data.reviews) > 500:
        raise HTTPException(
            status_code=400,
            detail="Maximum 500 reviews per request"
        )

    return analyse_reviews(data.reviews)


@app.post("/upload-csv")
async def upload_csv(file: UploadFile = File(...)):

    if not file.filename.lower().endswith(".csv"):
        raise HTTPException(
            status_code=400,
            detail="Please upload a CSV file"
        )

    try:
        df = pd.read_csv(file.file)

        if "text" not in df.columns:
            raise HTTPException(
                status_code=400,
                detail="CSV must contain a text column"
            )

        reviews = []

        for _, row in df.iterrows():

            text = row.get("text", "")

            if pd.isna(text):
                text = ""

            rating = row.get("rating")

            if pd.isna(rating):
                rating = None

            review_date = row.get("date")

            if pd.isna(review_date):
                review_date = None
            elif isinstance(review_date, (datetime, date)):
                review_date = review_date.isoformat()
            else:
                review_date = str(review_date)

            source = row.get("source", "CSV")

            if pd.isna(source):
                source = "CSV"

            reviews.append(
                ReviewInput(
                    text=str(text),
                    rating=rating,
                    date=review_date,
                    source=str(source)
                )
            )

        if len(reviews) > 500:
            raise HTTPException(
                status_code=400,
                detail="Maximum 500 reviews per upload"
            )

        return analyse_reviews(reviews)

    except HTTPException:
        raise

    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=f"CSV processing error: {e}"
        )


@app.post("/dashboard")
def dashboard(data: BatchInput):

    batch = analyse_reviews(data.reviews)

    statistics = calculate_dashboard(
        batch["results"]
    )

    return {
        "processing": {
            "total_input": batch["total_input"],
            "processed": batch["processed"],
            "skipped_empty": batch["skipped_empty"],
            "skipped_duplicate": batch["skipped_duplicate"],
            "failed": batch["failed"]
        },
        "dashboard": statistics,
        "reviews": batch["results"]
    }


@app.post("/summary")
def summary(data: BatchInput):

    batch = analyse_reviews(data.reviews)

    statistics = calculate_dashboard(
        batch["results"]
    )

    generated = generate_summary(
        statistics,
        batch["results"]
    )

    return {
        "period": "All uploaded reviews",
        "summary": generated["summary"],
        "suggestions": generated["suggestions"],
        "date": datetime.now().isoformat(),
        "statistics": statistics
    }
@app.post("/summary-saved")
def summary_saved(data: SavedReviewsInput):

    results = []

    for review in data.reviews:
        results.append({
            "text": review.text,
            "sentiment": review.sentiment,
            "topics": review.topics,
            "date": review.date or datetime.now().isoformat(),
            "rating": review.rating,
            "source": review.source
        })

    statistics = calculate_dashboard(results)

    generated = generate_summary(
        statistics,
        results
    )

    return {
        "period": "All saved reviews",
        "summary": generated["summary"],
        "suggestions": generated["suggestions"],
        "date": datetime.now().isoformat(),
        "statistics": statistics
    }
@app.post("/evaluate")
def evaluate(data: EvaluationInput):

    total = len(data.reviews)

    if total < 1 or total > 200:
        raise HTTPException(
            status_code=400,
            detail="Provide between 1 and 200 manually labelled reviews"
        )

    batch_size = 20

    sentiment_matches = 0
    topic_matches = 0
    full_matches = 0
    failed = 0
    results = []

    for start in range(0, total, batch_size):

        batch = data.reviews[start:start + batch_size]

        review_texts = [
            {
                "index": i,
                "text": clean_text(review.text)
            }
            for i, review in enumerate(batch)
        ]
        prompt = f"""
Classify each customer review independently.

Reviews:
{json.dumps(review_texts, ensure_ascii=False)}

Allowed sentiment: Positive, Neutral, Negative.
Allowed topics: Price, Staff, Quality, Delivery, Cleanliness, Other.

Return exactly one result per review, preserving its index.
Do not add topics unless clearly mentioned.
Return only JSON in this format:

{{
    "results": [
        {{
            "index": 0,
            "sentiment": "Positive",
            "topics": ["Quality"]
        }}
    ]
}}
"""

        try:

            response = requests.post(
                OLLAMA_URL,
                json={
                    "model": MODEL_NAME,
                    "prompt": prompt,
                    "stream": False,
                    "format": "json",
                    "options": {
                        "temperature": 0
                    }
                },
                timeout=300
            )

            response.raise_for_status()

            ai_data = json.loads(
                response.json()["response"]
            )

            ai_results = ai_data.get("results", [])

            ai_map = {}

            for item in ai_results:

                if not isinstance(item, dict):
                    continue

                index = item.get("index")

                if isinstance(index, int):
                    ai_map[index] = item

        except Exception as e:

            for review in batch:
                failed += 1

                results.append({
                    "text": review.text,
                    "error": str(e)
                })

            print(
                f"Evaluation batch {start // batch_size + 1} failed"
            )

            continue

        for i, review in enumerate(batch):

            try:

                ai_result = ai_map.get(i)

                if not ai_result:
                    raise ValueError("AI result missing for review")

                ai_sentiment = ai_result.get("sentiment")

                if not isinstance(ai_sentiment, str):
                    raise ValueError("Invalid sentiment")

                ai_sentiment = ai_sentiment.strip().title()

                if ai_sentiment not in SENTIMENTS:
                    raise ValueError("Unknown sentiment")

                ai_topics = ai_result.get("topics", [])

                if isinstance(ai_topics, str):
                    ai_topics = [ai_topics]

                if not isinstance(ai_topics, list):
                    raise ValueError("Invalid topics")

                ai_topics = list(dict.fromkeys(
                    topic for topic in ai_topics
                    if isinstance(topic, str)
                    and topic in TOPICS
                ))

                if not ai_topics:
                    ai_topics = ["Other"]

                manual_sentiment = review.sentiment.strip().title()

                manual_topics = set(review.topics)
                predicted_topics = set(ai_topics)

                sentiment_match = (
                    ai_sentiment == manual_sentiment
                )

                topic_match = (
                    predicted_topics == manual_topics
                )

                full_match = (
                    sentiment_match and topic_match
                )

                if sentiment_match:
                    sentiment_matches += 1

                if topic_match:
                    topic_matches += 1

                if full_match:
                    full_matches += 1

                results.append({
                    "text": review.text,
                    "manual_sentiment": manual_sentiment,
                    "ai_sentiment": ai_sentiment,
                    "sentiment_match": sentiment_match,
                    "manual_topics": sorted(manual_topics),
                    "ai_topics": sorted(predicted_topics),
                    "topic_match": topic_match,
                    "full_match": full_match
                })

            except Exception as e:

                failed += 1

                results.append({
                    "text": review.text,
                    "error": str(e)
                })

        print(
            f"Evaluation progress: "
            f"{min(start + batch_size, total)}/{total}"
        )

    successful = total - failed

    return {
        "total_manual_reviews": total,
        "successfully_evaluated": successful,
        "failed": failed,
        "sentiment_accuracy": round(
            sentiment_matches / successful * 100, 2
        ) if successful else 0,
        "topic_accuracy": round(
            topic_matches / successful * 100, 2
        ) if successful else 0,
        "full_match_accuracy": round(
            full_matches / successful * 100, 2
        ) if successful else 0,
        "sentiment_matches": sentiment_matches,
        "topic_matches": topic_matches,
        "full_matches": full_matches,
        "results": results
    }
