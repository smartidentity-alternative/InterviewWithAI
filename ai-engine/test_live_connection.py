
import asyncio
import os
from pathlib import Path

from dotenv import load_dotenv
from google import genai
from google.genai import types

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

API_KEY = os.getenv("GOOGLE_API_KEY")
MODEL = "gemini-live-1"


async def test_connection():
    if not API_KEY:
        print("ERROR: GOOGLE_API_KEY not found in .env")
        return

    client = genai.Client(
        api_key=API_KEY,
        http_options={"api_version": "v1beta"}
    )

    config = types.LiveConnectConfig(
        response_modalities=[types.Modality.AUDIO]
    )

    try:
        async with client.aio.live.connect(
            model=MODEL,
            config=config
        ):
            print("SUCCESS: Gemini Live API connected!")
            print("Model:", MODEL)

    except Exception as error:
        print("CONNECTION FAILED:")
        print(type(error).__name__, str(error))

    finally:
        await client.aio.aclose()


if __name__ == "__main__":
    asyncio.run(test_connection())
