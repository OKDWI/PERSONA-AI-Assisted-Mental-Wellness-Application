import logging
import os
import random
from typing import Optional

import google.generativeai as genai
from dotenv import load_dotenv
from fastapi import FastAPI
from pydantic import BaseModel, Field

load_dotenv()
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="Mental Wellness AI Service")

api_key = os.getenv("GEMINI_API_KEY")
model_name = os.getenv("GEMINI_MODEL", "gemini-1.5-flash")

if api_key:
    genai.configure(api_key=api_key)
    model = genai.GenerativeModel(
        model_name,
        system_instruction=(
            "You are an empathetic mental wellness companion. "
            "Respond in a kind, warm, concise, supportive tone. "
            "Never provide medical diagnosis or clinical advice. "
            "Remember context from earlier in the conversation."
        ),
    )
else:
    model = None
    logger.warning("GEMINI_API_KEY not set — running in fallback mode")


class HistoryMessage(BaseModel):
    role: str  # "user" or "assistant"
    content: str


class ChatRequest(BaseModel):
    message: str = Field(min_length=1)
    userId: Optional[str] = None
    history: Optional[list[HistoryMessage]] = []


class ChatResponse(BaseModel):
    reply: str
    emotion: Optional[str] = None
    source: str = "fallback"


FALLBACK_RESPONSES = {
    "anxious": [
        "That sounds overwhelming. Try a 4-second inhale and a slow 6-second exhale with me.",
        "I hear the anxiety. Let's ground you: name 3 things you can see right now.",
    ],
    "sad": [
        "Thank you for sharing this. It's okay to feel low, and you don't have to carry it alone.",
        "That sounds heavy. Be kind to yourself today, even in one small way.",
    ],
    "angry": [
        "That frustration is valid. Want to pause and release it with a few deep breaths first?",
        "I can hear your intensity. Let's work through this together.",
    ],
    "default": [
        "Thank you for opening up. I'm here with you. Tell me a little more.",
        "I hear you. Your feelings matter. What feels hardest right now?",
        "You're not alone in this. We can take it one step at a time.",
    ],
}


def detect_emotion(message: str) -> str:
    text = message.lower()
    # Simple negation check — don't misclassify "not angry"
    def has_word(words):
        for w in words:
            idx = text.find(w)
            if idx == -1:
                continue
            preceding = text[max(0, idx - 15):idx]
            if any(neg in preceding for neg in ["not ", "n't ", "never ", "don't "]):
                continue
            return True
        return False

    if has_word(["anxious", "anxiety", "worried", "panic", "nervous", "scared"]):
        return "anxious"
    if has_word(["sad", "down", "depressed", "lonely", "hurt", "cry", "crying"]):
        return "sad"
    if has_word(["angry", "frustrated", "mad", "annoyed", "furious"]):
        return "angry"
    return "default"


def fallback_reply(message: str) -> ChatResponse:
    emotion = detect_emotion(message)
    options = FALLBACK_RESPONSES.get(emotion, FALLBACK_RESPONSES["default"])
    return ChatResponse(reply=random.choice(options), emotion=emotion, source="fallback")


@app.get("/health")
def health():
    return {"ok": True}


@app.post("/ai/chat", response_model=ChatResponse)
def ai_chat(payload: ChatRequest):
    if not model:
        return fallback_reply(payload.message)

    # Build conversation history for Gemini
    history = []
    for msg in (payload.history or []):
        role = "user" if msg.role == "user" else "model"
        history.append({"role": role, "parts": [msg.content]})

    try:
        chat = model.start_chat(history=history)
        response = chat.send_message(payload.message)
        text = (response.text or "").strip() or "I hear you. You are not alone."
        return ChatResponse(reply=text, emotion=detect_emotion(payload.message), source="gemini")
    except Exception as e:
        logger.error("Gemini API error: %s", e)
        return fallback_reply(payload.message)