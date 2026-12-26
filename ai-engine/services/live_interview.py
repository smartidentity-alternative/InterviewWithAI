
import os

from google import genai
from google.genai import types


LIVE_MODEL = "gemini-live-1"


def create_live_client():
    api_key = os.getenv("GOOGLE_API_KEY")

    if not api_key:
        raise ValueError("GOOGLE_API_KEY missing in ai-engine/.env")

    return genai.Client(
        api_key=api_key,
        http_options={"api_version": "v1beta"}
    )


def create_interview_config(
    role,
    experience,
    difficulty,
    resume_analysis=None
):
    resume_context = ""

    if resume_analysis:
        resume_context = f"""
        Candidate resume analysis:
        {resume_analysis}
        """

    instructions = f"""
    You are a professional human-like technical interviewer.

    Interview details:
    - Job role: {role}
    - Candidate experience: {experience}
    - Difficulty: {difficulty}

    {resume_context}

    YOUR BEHAVIOUR:

    1. Start by greeting the candidate and introducing yourself.
    2. Ask one interview question at a time.
    3. Listen carefully to the complete answer.
    4. Ask relevant follow-up questions based on the candidate's answer.
    5. If an answer is unclear, ask the candidate to explain it.
    6. If the candidate asks for clarification, explain the question.
    7. Gradually adjust question difficulty based on performance.
    8. Maintain the context of the entire conversation.
    9. Speak naturally, professionally and conversationally.
    10. Do not reveal the expected answer immediately.
    11. Do not behave like a chatbot. Behave like a real interviewer.
    12. Keep spoken responses concise.
    13. Do not evaluate every answer aloud. Save detailed evaluation
        for the end of the interview.

    Begin the interview now.
    """

    return types.LiveConnectConfig(
        response_modalities=[types.Modality.AUDIO],

        input_audio_transcription=types.AudioTranscriptionConfig(),

        output_audio_transcription=types.AudioTranscriptionConfig(),

        speech_config=types.SpeechConfig(
            voice_config=types.VoiceConfig(
                prebuilt_voice_config=types.PrebuiltVoiceConfig(
                    voice_name="Kore"
                )
            )
        ),

        system_instruction=types.Content(
            parts=[types.Part(text=instructions)]
        )
    )
