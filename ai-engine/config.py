import os
from pathlib import Path

from dotenv import load_dotenv
from agno.models.google import Gemini


# Current ai-engine folder ka path
BASE_DIR = Path(__file__).resolve().parent

# ai-engine/.env load karo
load_dotenv(BASE_DIR / ".env")

# Environment variables read karo
GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash")


def get_gemini_model():

    if not GOOGLE_API_KEY:
        raise ValueError(
            "GOOGLE_API_KEY missing. Check ai-engine/.env"
        )

    return Gemini(
        id=GEMINI_MODEL,
        api_key=GOOGLE_API_KEY
    )

    GEMINI_LIVE_MODEL = os.getenv(
    "GEMINI_LIVE_MODEL",
    "gemini-live-1"
    )