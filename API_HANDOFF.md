# AI Feedback Analyser – API Handoff

## AI Service
- Framework: Python FastAPI
- AI Model: Gemma 3:4b using Ollama
- Local URL: http://127.0.0.1:8000
- Swagger Documentation: http://127.0.0.1:8000/docs

## Available Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /health | Check AI service |
| POST | /analyze-review | Analyse one review |
| POST | /analyze-batch | Analyse multiple reviews |
| POST | /upload-csv | Upload CSV reviews |
| POST | /dashboard | Generate dashboard statistics |
| POST | /summary | Generate AI summary and suggestions |
| POST | /evaluate | Evaluate AI accuracy |

## Single Review Request

```json
{
  "text": "The food was tasty and staff were friendly."
}
```

## AI Service Responsibilities

- Sentiment classification
- Topic identification
- Review analysis
- Dashboard statistics
- AI-generated summary
- Improvement suggestions
- Evaluation against manual labels

## Integration

Node.js backend can call the Python FastAPI service using HTTP requests.

Note: Local URL works only when both services can access the same machine/network.
