
from fastapi import (
    FastAPI,
    HTTPException,
    UploadFile,
    File,
    WebSocket,
    WebSocketDisconnect
)
from pydantic import BaseModel
from typing import Literal
from agents.resume_analyzer import analyze_resume as analyze_resume_with_ai
from agents.technical_evaluator import evaluate_voice_interview
from services.interview_controller import (
    get_interview_question,
    evaluate_interview_answer
)
from services.resume_parser import extract_resume_text
import asyncio
import base64

from google import genai
from google.genai import types

from services.live_interview import (
    create_live_client,
    create_interview_config
)


app = FastAPI(
    title="InterviewArena AI Engine",
    version="1.0.0"
)

class QuestionRequest(BaseModel):
    role: str
    experience: str
    difficulty: str
    topic: str = "Resume-based technical interview"
    resume_analysis: dict | None = None


class EvaluationRequest(BaseModel):
    answer_type: Literal["technical", "coding", "hr", "voice"]
    question: str
    answer: str
    role: str = "Software Developer"
    language: str = "Python"
    execution_results: str = "Not executed"


@app.get("/health")
def health_check():

    return {
        "status": "success",
        "message": "InterviewArena AI Engine is running"
    }



@app.post("/resume/analyze")
async def analyze_resume(file: UploadFile = File(...)):

    try:
        filename = file.filename or ""

        if not filename.lower().endswith((".pdf", ".docx")):
            raise HTTPException(
                status_code=400,
                detail="Only PDF and DOCX files are supported."
            )

        file_bytes = await file.read()

        if not file_bytes:
            raise HTTPException(
                status_code=400,
                detail="Uploaded file is empty."
            )

        if len(file_bytes) > 5 * 1024 * 1024:
            raise HTTPException(
                status_code=413,
                detail="Resume size must be less than 5 MB."
            )

        resume_text = extract_resume_text(
            file_bytes,
            filename
        )

        # AI Resume Analysis
        analysis = analyze_resume_with_ai(resume_text)

        print("Analysis type:", type(analysis))

        return {
            "status": "success",
            "filename": filename,
            "resume_analysis": analysis
        }

    except HTTPException:
        raise

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:
        print("Resume Analysis Error:", repr(error))

        raise HTTPException(
            status_code=500,
            detail="Unable to analyze resume."
        )


@app.post("/question")
def create_question(data: QuestionRequest):

    try:
        result = get_interview_question(
            role=data.role,
            experience=data.experience,
            difficulty=data.difficulty,
            topic=data.topic,
            resume_analysis=data.resume_analysis
        )

        return {
            "status": "success",
            "question": result
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )


@app.post("/evaluate")
def evaluate_answer(data: EvaluationRequest):

    try:
        result = evaluate_interview_answer(
            answer_type=data.answer_type,
            question=data.question,
            answer=data.answer,
            role=data.role,
            language=data.language,
            execution_results=data.execution_results
        )

        return {
            "status": "success",
            "evaluation": result
        }

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )



class VoiceEvaluationRequest(BaseModel):
    role: str = "Software Developer"
    transcript: str


@app.post("/voice/evaluate")
def evaluate_complete_voice_interview(data: VoiceEvaluationRequest):
    if not data.transcript.strip():
        raise HTTPException(status_code=400, detail="Interview transcript is required.")
    try:
        result = evaluate_voice_interview(data.transcript, data.role)
        return {"status": "success", "evaluation": result}
    except Exception as error:
        print("Voice Evaluation Error:", repr(error))
        raise HTTPException(status_code=500, detail="Unable to evaluate voice interview.")


@app.websocket("/ws/voice-interview")
async def voice_interview_socket(websocket: WebSocket):

    await websocket.accept()
    client = None
    audio_task = None
    response_task = None

    try:
        # Receive interview configuration
        interview_data = await websocket.receive_json()

        role = interview_data.get("role", "Software Developer")
        experience = interview_data.get("experience", "Fresher")
        difficulty = interview_data.get("difficulty", "Easy")
        resume_analysis = interview_data.get("resume_analysis")

        # Create Gemini Live client
        client = create_live_client()

        config = create_interview_config(
            role=role,
            experience=experience,
            difficulty=difficulty,
            resume_analysis=resume_analysis
        )

        async with client.aio.live.connect(
            model="gemini-live-1",
            config=config
        ) as session:

            await websocket.send_json({
                "type": "connected",
                "message": "Gemini Live interview connected."
            })

            # Start interview
            await session.send_realtime_input(
                text="Start the interview now. Greet the candidate and ask your first question."
            )

            # Receive audio from browser
            async def receive_browser_audio():

                while True:
                    message = await websocket.receive()

                    if message["type"] == "websocket.disconnect":
                        return

                    if message.get("bytes") is not None:
                        await session.send_realtime_input(
                            audio=types.Blob(
                                data=message["bytes"],
                                mime_type="audio/pcm;rate=16000"
                            )
                        )

                    elif message.get("text") is not None:
                        import json

                        control = json.loads(message["text"])

                        if control.get("type") == "end":
                            await session.send_realtime_input(
                                audio_stream_end=True
                            )
                            return

            # Receive responses from Gemini
            async def receive_gemini_response():

                while True:

                    async for response in session.receive():

                        server_content = response.server_content

                        if not server_content:
                            continue

                        # Generated AI audio
                        if server_content.model_turn:

                            for part in server_content.model_turn.parts:

                                if part.inline_data:

                                    await websocket.send_json({
                                        "type": "audio",
                                        "data": base64.b64encode(
                                            part.inline_data.data
                                        ).decode("utf-8"),
                                        "mime_type": part.inline_data.mime_type
                                    })

                        # Candidate transcription
                        if server_content.input_transcription:

                            text = server_content.input_transcription.text

                            if text:
                                await websocket.send_json({
                                    "type": "user_transcription",
                                    "text": text
                                })

                        # AI transcription
                        if server_content.output_transcription:

                            text = server_content.output_transcription.text

                            if text:
                                await websocket.send_json({
                                    "type": "ai_transcription",
                                    "text": text
                                })

                        # AI turn completed
                        if server_content.turn_complete:

                            await websocket.send_json({
                                "type": "turn_complete"
                            })

                        # Candidate interrupted AI
                        if server_content.interrupted:

                            await websocket.send_json({
                                "type": "interrupted"
                            })

            # Start both tasks
            audio_task = asyncio.create_task(
                receive_browser_audio()
            )

            response_task = asyncio.create_task(
                receive_gemini_response()
            )

            # Wait until one task finishes
            done, pending = await asyncio.wait(
                [audio_task, response_task],
                return_when=asyncio.FIRST_COMPLETED
            )

            # Check completed task errors
            for task in done:
                task.result()

            # Cancel remaining tasks
            for task in pending:
                task.cancel()

            await asyncio.gather(
                *pending,
                return_exceptions=True
            )

    except WebSocketDisconnect:
        print("Voice interview disconnected.")

    except Exception as error:
        print("Voice Interview Error:", repr(error))

        try:
            await websocket.send_json({
                "type": "error",
                "message": str(error)
            })
        except Exception:
            pass

    finally:

        for task in [audio_task, response_task]:
            if task and not task.done():
                task.cancel()

        if audio_task or response_task:
            await asyncio.gather(
                *(task for task in [audio_task, response_task] if task),
                return_exceptions=True
            )

        if client:
            await client.aio.aclose()
