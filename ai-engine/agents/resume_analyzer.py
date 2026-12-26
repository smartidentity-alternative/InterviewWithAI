
from agno.agent import Agent
from config import get_gemini_model
import json


resume_analyzer_agent = Agent(
    name="Resume Analyzer",
    model=get_gemini_model(),

    instructions=[
        "You are an expert technical resume analyzer.",
        "Analyze the candidate's resume carefully.",
        "Extract only information explicitly supported by the resume.",
        "Never invent skills, experience, projects or achievements.",
        "Ignore personal contact information such as phone, email and address.",
        "Identify programming languages, frameworks, tools, technical concepts, projects and education.",
        "For each project, identify its technologies and actual contributions.",
        "Return valid JSON only.",
        "Do not use Markdown code fences.",
        "If information is missing, return an empty list or an empty string."
    ],

    markdown=False
)


def analyze_resume(resume_text):

    prompt = f"""
    Analyze the following candidate resume.

    RESUME:
    {resume_text}

    Return the analysis in exactly this JSON structure:

    {{
        "skills": [],
        "programming_languages": [],
        "frameworks_and_libraries": [],
        "developer_tools": [],
        "technical_concepts": [],
        "projects": [
            {{
                "name": "",
                "technologies": [],
                "description": ""
            }}
        ],
        "education": [],
        "experience_level": ""
    }}

    Important:
    - Extract only verified information from the resume.
    - Do not assume professional work experience from academic projects.
    - Keep project descriptions concise.
    - Ignore phone numbers, email addresses and home addresses.
    """

    try:
        response = resume_analyzer_agent.run(prompt)
    except Exception as error:
        raise RuntimeError(f"Resume AI analysis failed: {error}") from error

    result = response.content

    if isinstance(result, dict):
        return result

    try:
        return json.loads(result)
    except (json.JSONDecodeError, TypeError):
        raise ValueError("AI returned an invalid resume analysis format.")
