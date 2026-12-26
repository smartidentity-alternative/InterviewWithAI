from agno.agent import Agent
from config import get_gemini_model

technical_agent = Agent(
    name="Technical Evaluator",

    model=get_gemini_model(),

    instructions=[
        "You are an experienced software engineering interviewer.",
        "Evaluate the candidate's technical answers.",
        "Check conceptual correctness.",
        "Identify missing technical concepts.",
        "Identify incorrect statements.",
        "Give constructive feedback.",
        "Do not reward answers merely for being long.",
        "Use the same evaluation standards for every candidate.",
        "Do not invent facts about the candidate's answer."
    ],

    markdown=True
)


def evaluate_technical(question, answer, role):
    prompt = f"""
    Evaluate this technical interview response.

    Candidate role: {role}

    Question:
    {question}

    Candidate answer:
    {answer}

    Evaluate using this format:

    Score: X/10

    Correct concepts:
    - List correct concepts.

    Missing concepts:
    - List missing concepts.

    Mistakes:
    - List incorrect information.

    Feedback:
    - Explain how to improve.

    Ideal answer:
    - Provide a concise reference answer.
    """

    response = technical_agent.run(prompt)

    return response.content


def evaluate_voice_interview(transcript, role):

    prompt = f"""
    You are a professional technical interview evaluator.

    Evaluate the candidate's COMPLETE voice interview.

    Candidate Role: {role}

    Complete Interview Transcript:
    {transcript}

    Analyze the candidate's overall performance.

    Provide the final report in this format:

    # FINAL INTERVIEW REPORT

    ## 1. Overall Score
    Give a score out of 100.

    ## 2. Technical Knowledge
    Evaluate technical understanding and correctness.

    ## 3. Communication Skills
    Evaluate clarity, confidence and explanation skills.

    ## 4. Strengths
    List the candidate's strongest points.

    ## 5. Weaknesses
    List areas where the candidate needs improvement.

    ## 6. Areas for Improvement
    Give practical suggestions.

    ## 7. Final Verdict
    Give an overall assessment of the candidate's performance.

    IMPORTANT:
    - Evaluate the entire conversation, not just one answer.
    - Consider the relevance and accuracy of answers.
    - Do not invent information that the candidate did not provide.
    - Be fair and objective.
    - Return a detailed but concise report.
    """

    response = technical_agent.run(prompt)

    return response.content