
from agents.interviewer import generate_question
from agents.technical_evaluator import evaluate_technical,  evaluate_voice_interview
from agents.coding_evaluator import evaluate_code
from agents.communication_hr import evaluate_communication


def get_interview_question(
    role,
    experience,
    difficulty,
    topic=None,
    resume_analysis=None
):

    return generate_question(
        role=role,
        experience=experience,
        difficulty=difficulty,
        topic=topic,
        resume_analysis=resume_analysis
    )


def evaluate_interview_answer(
    answer_type,
    question,
    answer,
    role="Software Developer",
    language="Python",
    execution_results="Not executed"
    ):

    answer_type = answer_type.lower()

    if answer_type == "technical":

        return evaluate_technical(
            question,
            answer,
            role
        )

    elif answer_type == "coding":

        return evaluate_code(
            question,
            answer,
            language,
            execution_results
        )

    elif answer_type == "hr":

        return evaluate_communication(
            question,
            answer
        )
    elif answer_type == "voice":

        return evaluate_voice_interview(
        answer,
        role
        )

    else:
        raise ValueError(
            "Invalid answer type. Use technical, coding, hr or voice."
        )


