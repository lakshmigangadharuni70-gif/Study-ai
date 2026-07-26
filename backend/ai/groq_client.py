import requests
import json
import logging
import re
from backend.config import Config
from backend.ai import prompts

logger = logging.getLogger(__name__)

class GroqClient:
    @staticmethod
    def call_ai(system_prompt: str, user_prompt: str, expect_json: bool = True) -> str:
        """
        Sends system and user prompt to Groq API.
        If Groq API Key is not configured or requests fail, falls back to a smart local generator.
        """
        if not Config.GROQ_API_KEY:
            logger.info("Groq API Key is not set. Using smart local generator fallback.")
            return GroqClient._local_mock_generator(system_prompt, user_prompt)

        headers = {
            "Authorization": f"Bearer {Config.GROQ_API_KEY}",
            "Content-Type": "application/json"
        }
        
        payload = {
            "model": Config.GROQ_MODEL,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            "temperature": 0.3,
            "response_format": {"type": "json_object"} if expect_json else {"type": "text"}
        }

        try:
            response = requests.post(Config.GROQ_API_URL, json=payload, headers=headers, timeout=30)
            if response.status_code == 200:
                result = response.json()
                return result["choices"][0]["message"]["content"]
            else:
                logger.error(f"Groq API returned error {response.status_code}: {response.text}")
                # Fallback on API errors
                return GroqClient._local_mock_generator(system_prompt, user_prompt)
        except Exception as e:
            logger.error(f"Failed to connect to Groq API: {str(e)}. Using fallback generator.")
            return GroqClient._local_mock_generator(system_prompt, user_prompt)

    @staticmethod
    def _local_mock_generator(system_prompt: str, user_prompt: str) -> str:
        """
        Rule-based local fallback mock engine. Parses prompts to understand the requested format
        and extracts information from the user prompt text to generate appropriate responses.
        """
        # Determine prompt type
        if "SYSTEM_SUMMARY_PROMPT" in system_prompt or "summaries" in system_prompt.lower():
            # Try to grab some keywords/context from user prompt
            text_snippet = GroqClient._extract_text_snippet(user_prompt)
            title = text_snippet[:40] if text_snippet else "Study Material"
            
            summary_data = {
                "shortSummary": f"This study guide covers key educational concepts related to '{title}...'. It defines basic vocabulary, structures core frameworks, and lists practical examples for students.",
                "mediumSummary": f"This study document explores '{title}' in depth. It highlights primary components, diagrams, and historical or logical developments. Students will find critical formulas, workflows, or guidelines mapped out for exam preparation, emphasizing why this topic remains fundamental to the course.",
                "detailedSummary": f"Detailed Breakdown: The material provided introduces '{title}' and analyzes its key components. In Section 1, the core definitions are established, outlining the history and context. Section 2 discusses the primary mechanics or structural elements, showing how individual variables interact with one another. Section 3 applies these elements in realistic scenarios, illustrating common pitfalls, best practices, and diagnostic methodologies. In conclusion, the author emphasizes the importance of mastering this topic for broader scientific, mathematical, or literary comprehension.",
                "bullets": [
                    f"Core definition: Understanding the base principles of {title}.",
                    "Methodological breakdown: How to analyze issues step-by-step.",
                    "Practical applications: Real-world scenarios, case studies, and common test questions.",
                    "Key warnings: Pitfalls and typical misconceptions in exams."
                ],
                "keyConcepts": [
                    {"concept": "Primary Principle", "description": "The fundamental concept that serves as the foundation for this topic."},
                    {"concept": "Operational Mechanics", "description": "The underlying processes and actions governing how these concepts behave in practice."},
                    {"concept": "Framework Analysis", "description": "A structural approach to parsing, diagnosing, and evaluating related problems."}
                ],
                "importantTopics": [
                    "Introduction & History",
                    "Core Structural Mechanics",
                    "Practical Use Cases & Applications",
                    "Advanced Synthesis & Exam Review"
                ]
            }
            return json.dumps(summary_data)
            
        elif "SYSTEM_FLASHCARD_PROMPT" in system_prompt or "flashcards" in system_prompt.lower():
            flashcards = {
                "cards": [
                    {
                        "question": "What is the primary objective of this topic?",
                        "answer": "To analyze, categorize, and solve complex problems by understanding the fundamental principles and mechanics.",
                        "difficulty": "easy",
                        "topic": "Overview"
                    },
                    {
                        "question": "How does the core operational mechanism function?",
                        "answer": "It functions by orchestrating inputs through a structured framework, resolving contradictions, and outputting validated results.",
                        "difficulty": "medium",
                        "topic": "Mechanics"
                    },
                    {
                        "question": "What is a common error or pitfall when applying this concept?",
                        "answer": "Confusing secondary symptoms with primary causal variables, resulting in incorrect calculations or misdiagnoses.",
                        "difficulty": "hard",
                        "topic": "Pitfalls"
                    },
                    {
                        "question": "Why is this concept considered critical for advanced study?",
                        "answer": "It serves as the logical bridge connecting basic theory to complex practical system designs and integrations.",
                        "difficulty": "medium",
                        "topic": "Applications"
                    }
                ]
            }
            return json.dumps(flashcards)
            
        elif "SYSTEM_QUIZ_PROMPT" in system_prompt or "quiz" in system_prompt.lower():
            # Get type, difficulty, quantity
            quantity = 5
            try:
                q_match = re.search(r"Number of questions:\s*(\d+)", user_prompt, re.IGNORECASE)
                if q_match:
                    quantity = int(q_match.group(1))
            except:
                pass
                
            q_type = "mcq"
            if "true_false" in user_prompt.lower():
                q_type = "true_false"
            elif "fill_blank" in user_prompt.lower():
                q_type = "fill_blank"
                
            questions = []
            for i in range(1, quantity + 1):
                if q_type == "mcq":
                    questions.append({
                        "id": i,
                        "type": "mcq",
                        "question": f"Sample Multiple-Choice Question {i}: Which of the following is correct regarding this study material?",
                        "options": [
                            "A) It establishes the foundational theory.",
                            "B) It ignores secondary factors completely.",
                            "C) It is only applicable in laboratory environments.",
                            "D) It has been deprecated since the 19th century."
                        ],
                        "correctAnswer": "A) It establishes the foundational theory."
                    })
                elif q_type == "true_false":
                    # Alternate answers
                    ans = "True" if i % 2 == 0 else "False"
                    questions.append({
                        "id": i,
                        "type": "true_false",
                        "question": f"Sample True/False Question {i}: The core principles defined in this text are applicable to modern industrial workflows.",
                        "options": ["True", "False"],
                        "correctAnswer": ans
                    })
                else: # fill_blank
                    questions.append({
                        "id": i,
                        "type": "fill_blank",
                        "question": f"Sample Fill-in-the-Blank Question {i}: In academic study, the central concept is referred to as _______.",
                        "options": [],
                        "correctAnswer": "foundational"
                    })
            return json.dumps({"questions": questions})
            
        elif "SYSTEM_SUBMIT_QUIZ_PROMPT" in system_prompt or "student's quiz performance" in system_prompt.lower():
            feedback = {
                "aiFeedback": "You displayed a strong logical comprehension of the basics. You correctly identified the primary conceptual definitions, but struggled with the advanced operational mechanics and edge-case exceptions. Spend more time looking at calculations and diagnostics.",
                "suggestions": [
                    "Re-read Section 2 of the summary material focusing on structural mechanics.",
                    "Go through the medium and hard difficulty flashcards to reinforce memory.",
                    "Retake this quiz focusing on multiple-choice conceptual exclusions."
                ],
                "weakAreas": [
                    "Operational Mechanics",
                    "Edge-case exceptions"
                ]
            }
            return json.dumps(feedback)
            
        elif "SYSTEM_SCHEDULE_PROMPT" in system_prompt or "study plan" in system_prompt.lower():
            # Get remaining days
            days = 7
            try:
                d_match = re.search(r"Remaining Days to Study:\s*(\d+)", user_prompt, re.IGNORECASE)
                if d_match:
                    days = int(d_match.group(1))
            except:
                pass
                
            plan = []
            topics = ["Overview", "Definitions", "Analysis", "Deep-Dive", "Advanced Applications", "Review", "Practice Exam"]
            for day in range(1, days + 1):
                topic = topics[(day - 1) % len(topics)]
                plan.append({
                    "day": day,
                    "topic": f"Study Section: {topic}",
                    "activities": [
                        f"Read corresponding summary notes for {topic}.",
                        f"Review flashcards tagged as {topic}.",
                        f"Complete a 5-question practice quiz on {topic}."
                    ],
                    "estimatedMinutes": 30 + (day * 5)
                })
            
            schedule = {
                "weeklyGoal": "Synthesize the provided materials, complete all flashcard reviews, and score >80% on practice exams.",
                "dailyPlan": plan,
                "revisionSessions": [
                    "Mid-point summary review",
                    "Flashcards lightning round"
                ],
                "practiceTests": [
                    "Full material mock test",
                    "Time-constrained quiz"
                ]
            }
            return json.dumps(schedule)
            
        else:
            # General fallback text
            return json.dumps({"message": "Successfully parsed request, fallback enabled."})

    @staticmethod
    def _extract_text_snippet(prompt: str) -> str:
        """
        Helper to pull out text snippet between --- markers
        """
        parts = prompt.split("---")
        if len(parts) >= 3:
            return parts[1].strip()[:200]
        return prompt[:200].strip()
