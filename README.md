# PERSONA:AI-Assisted Mental Wellness Application

Course project showcasing a fullstack architecture with:
- React frontend (`/src`)
- Node.js API gateway + MongoDB (`/backend-node`)
- Python FastAPI AI microservice with Gemini integration (`/backend-python`)

## Features

- Empathetic chatbot with Gemini-backed responses
- Mood-based music player with persisted user preferences
- Journal with persistent CRUD storage in MongoDB
- Meditation (Yoga + Breathing) with session tracking
- Gratitude Wall for daily gratification excercise
- Overwhelmed mode containing 54321 excercise

## Architecture

Frontend calls Node API for all user-facing endpoints.  
Node handles auth, persistence, and calls Python service for AI chat generation.

## Tech Stack

- Frontend: React + Vite + TypeScript + Tailwind
- Backend API: Express + Mongoose + JWT
- AI Service: FastAPI + Google Gemini SDK
- Database: MongoDB

## Setup

### 1) Frontend

```bash
npm install
cp .env.example .env
npm run dev
```

### 2) Node API

```bash
cd backend-node
npm install
cp .env.example .env
npm run dev
```

Required env in `backend-node/.env`:
- `PORT`
- `MONGO_URI`
- `JWT_SECRET`
- `PYTHON_SERVICE_URL`

### 3) Python AI service

```bash
cd backend-python
python -m venv .venv
.venv\\Scripts\\activate
pip install -r requirements.txt
copy .env.example .env
uvicorn main:app --reload --port 8000
```

Required env in `backend-python/.env`:
- `GEMINI_API_KEY`
- `GEMINI_MODEL` (optional)

## API Endpoints

- `POST /auth/register`
- `POST /auth/login`
- `GET /auth/me`
- `GET /journal`
- `POST /journal`
- `PUT /journal/:id`
- `DELETE /journal/:id`
- `POST /chat/message`
- `GET /music/preferences`
- `PUT /music/preferences`
- `POST /meditation/session`

## Tests

- Frontend unit tests: `npm test`
- Node backend tests: `cd backend-node && npm test`
