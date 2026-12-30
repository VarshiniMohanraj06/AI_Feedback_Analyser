# AI Feedback Analyser

## Project Overview
AI Feedback Analyser is an AI-powered customer feedback analysis system designed to help small businesses understand customer opinions and improve their services.

The AI module uses Gemma 3 through Ollama to analyse customer reviews, identify sentiment, and classify feedback into relevant topics.

## Features
- Sentiment classification: Positive, Negative, Neutral
- Topic classification: Price, Staff, Quality, Delivery, Cleanliness, Other
- Single review analysis
- Batch review analysis
- CSV review upload and processing
- Empty and duplicate review handling
- Dashboard statistics API
- AI-generated feedback summary
- Three improvement suggestions
- Evaluation against manually labelled reviews

## Technologies Used
- Python
- FastAPI
- Gemma 3 (4B)
- Ollama
- Pandas
- Requests
- Pydantic
- Node.js (AI service connection)

## Project Structure
```text
AI_Feedback_Analyser/
├── ai_analyser.py
├── aiService.js
├── requirements.txt
├── sample_reviews.csv
├── manual_test_reviews.csv
├── AI_EVALUATION_REPORT.md
├── API_HANDOFF.md
├── test_ai_connection.js
├── test_ai_service.js
├── test_evaluate.py
├── test_manual_evaluate.py
├── test_reviews.csv
└── README.md
```

## Installation

### 1. Clone the repository
```bash
git clone https://github.com/VarshiniMohanraj06/AI_Feedback_Analyser.git
cd AI_Feedback_Analyser
```

### 2. Create a virtual environment
```bash
python -m venv .venv
```

### 3. Activate the environment (Windows)
```powershell
.venv\Scripts\activate
```

### 4. Install dependencies
```bash
python -m pip install -r requirements.txt
```

### 5. Install Ollama
Download Ollama from https://ollama.com

### 6. Download the Gemma model
```bash
ollama pull gemma3:4b
```

## Run the AI Server
```bash
python -m uvicorn ai_analyser:app --reload
```

Server URL:
http://127.0.0.1:8000

API documentation:
http://127.0.0.1:8000/docs

## API Endpoints
| Endpoint | Method | Purpose |
|---|---|---|
| `/` | GET | Welcome message |
| `/health` | GET | Check server and Ollama status |
| `/analyze-review` | POST | Analyse one review |
| `/analyze-batch` | POST | Analyse multiple reviews |
| `/upload-csv` | POST | Upload CSV reviews |
| `/dashboard` | POST | Get dashboard statistics |
| `/summary` | POST | Generate summary and suggestions |
| `/evaluate` | POST | Evaluate AI against manual labels |

## Evaluation Results
The AI module was tested using 100 manually labelled sample reviews.

| Metric | Result |
|---|---:|
| Total Reviews | 100 |
| Successfully Evaluated | 100 |
| Failed | 0 |
| Sentiment Accuracy | 90% |
| Topic Accuracy | 84% |
| Full Match Accuracy | 77% |

These results represent performance on the sample evaluation dataset and may differ on real-world customer feedback.

## Team Integration
The AI module exposes FastAPI endpoints for integration with the project's backend.

The Node.js AI service wrapper is provided in `aiService.js`.

## Developer
Varshini M
