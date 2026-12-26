from agents.interviewer import generate_question
from agents.technical_evaluator import evaluate_technical
from agents.coding_evaluator import evaluate_code
from agents.communication_hr import evaluate_communication


def test_agent(name, function, *args):

    print("\n" + "=" * 55)
    print("TESTING:", name)
    print("=" * 55)

    try:
        result = function(*args)

        if result:
            print("STATUS: SUCCESS")
            print("\nAI RESPONSE:\n")
            print(result)
        else:
            print("STATUS: FAILED - Empty response")

    except Exception as error:
        print("STATUS: FAILED")
        print("ERROR:", str(error))


if __name__ == "__main__":

    # 1. Interviewer
    test_agent(
        "Interviewer Agent",
        generate_question,
        "Python Developer",
        "Fresher",
        "Easy",
        "Python Basics"
    )

    # 2. Technical Evaluator
    test_agent(
        "Technical Evaluator",
        evaluate_technical,
        "What is OOP?",
        "OOP is a programming approach based on classes and objects.",
        "Python Developer"
    )

    # 3. Coding Evaluator
    test_agent(
        "Coding Evaluator",
        evaluate_code,
        "Write a function to reverse a string.",
        "def reverse_string(s):\n    return s[::-1]",
        "Python"
    )

    # 4. Communication & HR
    test_agent(
        "Communication & HR Evaluator",
        evaluate_communication,
        "Tell me about yourself.",
        "I am a B.Tech student learning Python and MERN stack."
    )

    print("\n" + "=" * 55)
    print("ALL TESTS COMPLETED")
    print("=" * 55)