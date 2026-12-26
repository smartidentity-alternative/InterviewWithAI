from agno.agent import Agent
from config import get_gemini_model


communication_agent = Agent(
    name="Communication and HR Evaluator",
    model=get_gemini_model(),

    instructions=[
        "You are a professional HR interview evaluator.",
        "Evaluate answer clarity and structure.",
        "Check relevance to the question.",
        "Evaluate examples and explanation quality.",
        "For behavioral questions, check STAR structure.",
        "Never judge accent, identity or personality.",
        "Give a score out of 10."
    ],

    markdown=True
)


def evaluate_communication(question, answer):

    prompt = f"""
    Evaluate this HR interview answer.

    Question:
    {question}

    Candidate Answer:
    {answer}

    Provide:
    1. Score out of 10
    2. Clarity
    3. Structure
    4. Relevance
    5. Strengths
    6. Weaknesses
    7. Improvement suggestions
    """

    response = communication_agent.run(prompt)

    return response.content