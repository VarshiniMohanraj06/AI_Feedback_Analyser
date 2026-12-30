# AI Feedback Analyser – Evaluation Report

## 1. AI Model
- Model: Gemma 3:4b
- Runtime: Ollama
- API Framework: FastAPI
- Evaluation Endpoint: `/evaluate`

## 2. Evaluation Dataset
- Total labelled reviews: 94
- Dataset type: Varied sample customer reviews
- Sentiment labels: Positive, Negative, Neutral
- Topics: Price, Staff, Quality, Delivery, Cleanliness, Other

## 3. Evaluation Results

| Metric | Result |
|---|---:|
| Total Reviews | 94 |
| Successfully Evaluated | 94 |
| Failed | 0 |
| Sentiment Accuracy | 90.43% |
| Topic Accuracy | 81.91% |
| Full Match Accuracy | 75.53% |

## 4. Conclusion

The AI Feedback Analyser successfully evaluated all 94 labelled sample reviews.

The model achieved 90.43% sentiment accuracy and 81.91% topic accuracy. The evaluation provides a baseline for further improvement in AI review classification.

The dataset contains sample reviews and does not represent actual customer feedback.
