
from agents.resume_analyzer import analyze_resume


sample_resume = """
B.Tech Computer Science Student.

Technical Skills:
Java, Python, JavaScript, SQL, React, Tailwind CSS.

Projects:

1. AI ChatBot
Technologies: React, Vite, JavaScript.
Built an AI-powered chatbot with API integration.

2. Sudoku Solver
Technologies: HTML, CSS, JavaScript.
Implemented a Sudoku solver using backtracking.

Education:
B.Tech in Computer Science and Engineering.
"""


try:
    result = analyze_resume(sample_resume)

    print("\n===== RESUME ANALYSIS =====")
    print(result)

except Exception as error:
    print("\nResume Analysis Failed:")
    print(error)
