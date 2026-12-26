from agno.agent import Agent
from config import get_gemini_model


coding_agent = Agent(
    name="Coding Evaluator",
    model=get_gemini_model(),

    instructions=[
        "You are an expert programming interviewer.",
        "Review code for logical correctness.",
        "Check edge cases and possible bugs.",
        "Evaluate time and space complexity.",
        "Never execute code yourself.",
        "Never claim that code passed tests without actual execution results.",
        "Give a score out of 10."
    ],

    markdown=True
)


def evaluate_code(
    problem,
    code,
    language,
    execution_results="Not executed"
):

    prompt = f"""
    Evaluate this coding interview submission.

    Problem:
    {problem}

    Programming Language:
    {language}

    Candidate Code:
    {code}

    Actual Execution Results:
    {execution_results}

    Provide:
    1. Score out of 10
    2. Logic review
    3. Bugs
    4. Edge cases
    5. Time complexity
    6. Space complexity
    7. Suggestions for improvement
    """

    response = coding_agent.run(prompt)

    return response.content