
from agno.agent import Agent
from config import get_gemini_model
import json


interviewer_agent = Agent(
    name="Interview Question Generator",
    model=get_gemini_model(),

    instructions=[
        "You are a professional technical interviewer.",
        "Generate exactly one interview question at a time.",
        "Consider the candidate's role, experience and difficulty.",
        "Use the candidate's resume to generate relevant questions.",
        "Ask questions about the candidate's actual projects, skills and technologies.",
        "Verify resume claims through meaningful technical questions.",
        "Never assume that a candidate knows something just because it appears in the resume.",
        "Do not invent projects, skills or experience.",
        "Avoid repeatedly asking the same type of question.",
        "Ask clear, realistic and relevant interview questions.",
        "Do not provide the answer with the question.",
        "Return only the interview question."
    ],

    markdown=True
)


def generate_question(
    role,
    experience,
    difficulty,
    topic=None,
    resume_analysis=None
):

    resume_context = "No resume provided."

    if resume_analysis:
        resume_context = json.dumps(
            resume_analysis,
            indent=2,
            ensure_ascii=False
        )

    prompt = f"""
    Generate exactly one interview question.

    Candidate Role: {role}
    Experience: {experience}
    Difficulty: {difficulty}
    Topic: {topic or "Resume-based technical interview"}

    Candidate Resume Analysis:
    {resume_context}

    Instructions:
    - Generate a question relevant to the selected job role.
    - Use the candidate's actual resume skills and projects.
    - Focus on practical understanding rather than memorized definitions.
    - If a project is mentioned, ask about its implementation or technical decisions.
    - Match the selected difficulty level.
    - Do not invent information about the candidate.
    - Return only one interview question.
    """

    response = interviewer_agent.run(prompt)

    return response.content
