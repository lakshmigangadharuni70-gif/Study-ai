# StudyAI – Smart AI Education Companion & Quiz Generator

StudyAI is a production-ready, full-stack educational companion designed to transform study materials (PDF, DOCX, TXT) into smart resources: summaries, active-recall flashcard decks, custom difficulty quizzes, and adaptive calendars using Generative AI.

---

## Technical Stack

* **Frontend**: React.js, HTML5, CSS3, JavaScript (ES6+), Axios, React Router
* **Backend**: Python Flask (REST APIs, CORS configuration, local static serving)
* **Cloud Database & Storage**: Firebase Firestore + Firebase Cloud Storage
* **Local Fallback DB**: JSON File Data Store (`backend/data_store.json`) + Local Storage caching
* **AI Model Engine**: Groq API using Llama 3.3 70B Versatile (via standard HTTPS payload requests)
* **File Extractors**: PyPDF2, python-docx, TXT encoding fallbacks

---

## Architectural Interaction Layout

```text
Student Interaction (React.js Frontend on Port 3000)
       ↓  (Axios HTTP Requests)
Flask REST Controller (Python Backend on Port 5000)
       ├── Check for configuration (USE_LOCAL_FALLBACK = true/false)
       │
       ├── Remote Cloud Mode:
       │     ├── Firebase Auth JWT checks
       │     ├── Cloud Storage (saves PDFs/DOCX/TXTs)
       │     ├── Firestore Database (saves summaries, results, schedules)
       │     └── Groq AI Service API (Llama 3.3 70B JSON inference)
       │
       └── Local Fallback Mode:
             ├── Local uploads directory caching
             ├── data_store.json file database operations
             └── Deterministic Local Mock Engine (tailored template outputs)
```

---

## Installation & Launch Guide

### Prerequisites
* Python 3.9+
* Node.js 16+

### 1. Backend Setup
1. Open a terminal and navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Create and activate a virtual environment:
   ```bash
   python -m venv venv
   # On Windows (PowerShell):
   .\venv\Scripts\Activate.ps1
   # On Mac/Linux:
   source venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Configure configurations:
   * Copy `.env.example` to `.env`
   * (Optional) Set `GROQ_API_KEY`, `FIREBASE_CREDENTIALS_PATH`, and `FIREBASE_STORAGE_BUCKET`.
   * Keep `USE_LOCAL_FALLBACK=true` to test offline.
5. Launch Flask:
   ```bash
   python app.py
   ```
   * Flask will launch on **http://localhost:5000**.

### 2. Frontend Setup
1. Open a new terminal and navigate to the frontend folder:
   ```bash
   cd frontend
   ```
2. Install Node packages:
   ```bash
   npm install
   ```
3. Configure settings:
   * Copy `.env.example` to `.env`
   * Adjust `REACT_APP_API_URL` if hosting Flask elsewhere.
4. Launch React:
   ```bash
   npm start
   ```
   * React will open in your browser on **http://localhost:3000**.

---

## REST API Documentation

### 1. `POST /api/upload`
* **Purpose**: Uploads and extracts text content from document files.
* **Payload**: Form-data containing `file` (PDF, DOCX, TXT) and `userId`.
* **Response (200 OK)**:
  ```json
  {
    "success": true,
    "material": {
      "id": "mat_abc123",
      "userId": "mock_uid_email",
      "fileName": "lecture1.pdf",
      "fileUrl": "/api/uploads/uuid_lecture1.pdf",
      "fileSize": 10245,
      "extractedText": "Extracted text content...",
      "uploadedAt": "2026-07-26T12:00:00Z"
    }
  }
  ```

### 2. `POST /api/summary`
* **Purpose**: Summarizes text content into short, medium, and detailed segments.
* **Payload**:
  ```json
  {
    "materialId": "mat_abc123",
    "text": "Full document content...",
    "userId": "mock_uid_email"
  }
  ```
* **Response (200 OK)**:
  ```json
  {
    "success": true,
    "summary": {
      "id": "sum_xyz",
      "materialId": "mat_abc123",
      "userId": "mock_uid_email",
      "shortSummary": "Short 2 sentence brief.",
      "mediumSummary": "Medium 2 paragraph brief.",
      "detailedSummary": "Detailed multi-paragraph brief.",
      "bullets": ["takeaway 1", "takeaway 2"],
      "keyConcepts": [{"concept": "Name", "description": "Definition"}],
      "importantTopics": ["Topic 1", "Topic 2"],
      "generatedAt": "2026-07-26T12:01:00Z"
    }
  }
  ```

### 3. `POST /api/flashcards`
* **Purpose**: Generates interactive flashcards for active recall study.
* **Payload**: `{"materialId": "string", "text": "string", "userId": "string"}`
* **Response (200 OK)**:
  ```json
  {
    "success": true,
    "flashcard": {
      "id": "flash_123",
      "materialId": "mat_abc123",
      "userId": "user_123",
      "cards": [
        {
          "question": "What is Mitosis?",
          "answer": "A type of cell division resulting in two daughter cells.",
          "difficulty": "medium",
          "topic": "Biology",
          "learned": false
        }
      ]
    }
  }
  ```

### 4. `POST /api/quiz`
* **Purpose**: Generates dynamic quizzes matching selected quantities and levels.
* **Payload**:
  ```json
  {
    "materialId": "mat_abc123",
    "text": "Text...",
    "userId": "user_123",
    "quantity": 5,
    "type": "mcq",
    "difficulty": "medium"
  }
  ```
* **Response (200 OK)**:
  ```json
  {
    "success": true,
    "quiz": {
      "id": "quiz_123",
      "questions": [
        {
          "id": 1,
          "type": "mcq",
          "question": "What is cell division?",
          "options": ["A) Phase 1", "B) Phase 2", "C) Mitosis", "D) Synthesis"],
          "correctAnswer": "C) Mitosis"
        }
      ]
    }
  }
  ```

### 5. `POST /api/submit-quiz`
* **Purpose**: Evaluates student answer arrays, providing score and AI feedback.
* **Payload**:
  ```json
  {
    "quizId": "quiz_123",
    "answers": {
      "1": "C) Mitosis"
    },
    "userId": "user_123"
  }
  ```
* **Response (200 OK)**:
  ```json
  {
    "success": true,
    "result": {
      "id": "res_123",
      "score": 100.0,
      "correctAnswers": 1,
      "wrongAnswers": 0,
      "aiFeedback": "Excellent understanding...",
      "suggestions": ["Review Chapter 3.2"],
      "weakAreas": ["Genetics"],
      "completedAt": "2026-07-26T12:05:00Z"
    }
  }
  ```

---

## Firestore Database Schema (Collections)

* **`users`**: User registration records, displayName, configurations (weeklyGoalMinutes).
* **`materials`**: Metadata records of files, fileUrls, parsed text contents.
* **`summaries`**: Short, medium, detailed outlines and takeaway listings.
* **`flashcards`**: Lists of active recall flashcard questions/answers.
* **`quizzes`**: Set lists of test questions, options, and solutions.
* **`quizResults`**: Chronological records of completed evaluations, score percentages, and AI feedback comments.
* **`schedules`**: Study timelines containing day-by-day objectives and checklist checkboxes.
* **`progress`**: Aggregates of streak metrics, average scores, and weak topics.

---

## Performance Optimization Recommendations

1. **AI Request Truncation**: Limit text content sent to the Groq API (e.g. slicing to the first 12,000 characters) to fit context window limits and improve generation speed.
2. **Local Caching / Lazy Generation**: Check if a summary or quiz already exists for a document before calling the AI, minimizing API request overhead.
3. **Optimized SVG Renderers**: The frontend dashboard utilizes lightweight, responsive inline vectors instead of canvas libraries to prevent bundle size bloating.
