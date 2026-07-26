from flask import Blueprint, request, jsonify
import uuid
import datetime
import os
import json
import logging
from backend.config import Config
from backend.services.parser import DocumentParser
from backend.services.store import StoreManager
from backend.ai.groq_client import GroqClient
from backend.ai import prompts

logger = logging.getLogger(__name__)
study_bp = Blueprint('study', __name__)

@study_bp.route('/upload', methods=['POST'])
def upload_material():
    """
    Handle document upload, extract content, and store metadata.
    """
    userId = request.form.get("userId") or request.headers.get("Authorization")
    if not userId:
        return jsonify({"error": "Missing userId. Unauthorized."}), 401
    
    if userId.startswith("Bearer "):
        userId = userId[7:]

    if 'file' not in request.files:
        return jsonify({"error": "No file part in request"}), 400
        
    file = request.files['file']
    if file.filename == '':
        return jsonify({"error": "No file selected"}), 400

    filename = f"{uuid.uuid4()}_{file.filename}"
    temp_path = os.path.join(Config.UPLOAD_FOLDER, filename)

    try:
        # Save locally first to parse
        file.save(temp_path)
        file_size = os.path.getsize(temp_path)
        
        # Parse content
        extracted_text = DocumentParser.extract_text(temp_path)
        
        # Upload to Firebase Storage / copy to Local uploads
        file_url = StoreManager.upload_file(temp_path, f"materials/{userId}/{filename}")
        
        # Save to database
        material_id = f"mat_{uuid.uuid4().hex[:12]}"
        material_doc = {
            "id": material_id,
            "userId": userId,
            "fileName": file.filename,
            "fileUrl": file_url,
            "fileSize": file_size,
            "extractedText": extracted_text,
            "uploadedAt": datetime.datetime.utcnow().isoformat() + "Z"
        }
        
        StoreManager.save_document("materials", material_id, material_doc)
        logger.info(f"Successfully processed material {file.filename} for user {userId}")
        
        # Clean up local temporary file if we uploaded to Firebase
        if not Config.USE_LOCAL_FALLBACK and os.path.exists(temp_path):
            os.remove(temp_path)

        return jsonify({
            "success": True,
            "material": material_doc
        }), 200

    except Exception as e:
        logger.error(f"Error handling upload: {str(e)}")
        if os.path.exists(temp_path):
            os.remove(temp_path)
        return jsonify({"error": str(e)}), 500


@study_bp.route('/summary', methods=['POST'])
def generate_summary():
    """
    Generate summary from text using Groq Llama 3.3.
    """
    data = request.json or {}
    material_id = data.get("materialId")
    text = data.get("text")
    user_id = data.get("userId")

    if not text:
        return jsonify({"error": "No text provided for summary generation"}), 400

    try:
        system_prompt = prompts.SYSTEM_SUMMARY_PROMPT
        user_prompt = prompts.USER_SUMMARY_PROMPT.format(text=text[:12000]) # Limit length to prevent context limit errors
        
        ai_response = GroqClient.call_ai(system_prompt, user_prompt)
        
        # Attempt to parse json
        try:
            # clean potential markdown code block backticks
            cleaned = ai_response.strip()
            if cleaned.startswith("```json"):
                cleaned = cleaned[7:]
            if cleaned.endswith("```"):
                cleaned = cleaned[:-3]
            summary_data = json.loads(cleaned.strip())
        except Exception as json_err:
            logger.error(f"Failed parsing summary AI JSON response: {ai_response}. Error: {json_err}")
            # Try to build fallback JSON object manually if it returned bad formatting
            summary_data = {
                "shortSummary": "Failed to format summary response from AI.",
                "mediumSummary": ai_response[:1000],
                "detailedSummary": ai_response,
                "bullets": ["Could not parse structured bullet list."],
                "keyConcepts": [],
                "importantTopics": []
            }

        # Store in db
        summary_id = f"sum_{uuid.uuid4().hex[:12]}"
        summary_doc = {
            "id": summary_id,
            "materialId": material_id or "custom",
            "userId": user_id or "anonymous",
            **summary_data,
            "generatedAt": datetime.datetime.utcnow().isoformat() + "Z"
        }
        
        StoreManager.save_document("summaries", summary_id, summary_doc)
        return jsonify({"success": True, "summary": summary_doc}), 200

    except Exception as e:
        logger.error(f"Summary generation error: {str(e)}")
        return jsonify({"error": str(e)}), 500


@study_bp.route('/flashcards', methods=['POST'])
def generate_flashcards():
    """
    Generate flashcards from text using Groq Llama 3.3.
    """
    data = request.json or {}
    material_id = data.get("materialId")
    text = data.get("text")
    user_id = data.get("userId")

    if not text:
        return jsonify({"error": "No text provided for flashcards"}), 400

    try:
        system_prompt = prompts.SYSTEM_FLASHCARD_PROMPT
        user_prompt = prompts.USER_FLASHCARD_PROMPT.format(text=text[:12000])
        
        ai_response = GroqClient.call_ai(system_prompt, user_prompt)
        
        try:
            cleaned = ai_response.strip()
            if cleaned.startswith("```json"):
                cleaned = cleaned[7:]
            if cleaned.endswith("```"):
                cleaned = cleaned[:-3]
            flashcard_data = json.loads(cleaned.strip())
        except Exception as json_err:
            logger.error(f"Flashcard AI response parsing error: {json_err}")
            return jsonify({"error": "Failed to parse generated flashcards from AI"}), 500

        flashcard_id = f"flash_{uuid.uuid4().hex[:12]}"
        flashcard_doc = {
            "id": flashcard_id,
            "materialId": material_id or "custom",
            "userId": user_id or "anonymous",
            "cards": [{**card, "learned": False} for card in flashcard_data.get("cards", [])],
            "generatedAt": datetime.datetime.utcnow().isoformat() + "Z"
        }
        
        StoreManager.save_document("flashcards", flashcard_id, flashcard_doc)
        return jsonify({"success": True, "flashcard": flashcard_doc}), 200

    except Exception as e:
        logger.error(f"Flashcard generation error: {str(e)}")
        return jsonify({"error": str(e)}), 500


@study_bp.route('/quiz', methods=['POST'])
def generate_quiz():
    """
    Generate quiz from text using Groq Llama 3.3.
    """
    data = request.json or {}
    material_id = data.get("materialId")
    text = data.get("text")
    user_id = data.get("userId")
    quantity = int(data.get("quantity", 5))
    quiz_type = data.get("type", "mcq") # mcq, true_false, fill_blank
    difficulty = data.get("difficulty", "medium")

    if not text:
        return jsonify({"error": "No text provided for quiz"}), 400

    try:
        system_prompt = prompts.SYSTEM_QUIZ_PROMPT
        user_prompt = prompts.USER_QUIZ_PROMPT.format(
            quantity=quantity,
            quiz_type=quiz_type,
            difficulty=difficulty,
            text=text[:12000]
        )
        
        ai_response = GroqClient.call_ai(system_prompt, user_prompt)
        
        try:
            cleaned = ai_response.strip()
            if cleaned.startswith("```json"):
                cleaned = cleaned[7:]
            if cleaned.endswith("```"):
                cleaned = cleaned[:-3]
            quiz_data = json.loads(cleaned.strip())
        except Exception as json_err:
            logger.error(f"Quiz AI response parsing error: {json_err}. AI raw response: {ai_response}")
            return jsonify({"error": "Failed to parse generated quiz from AI"}), 500

        quiz_id = f"quiz_{uuid.uuid4().hex[:12]}"
        quiz_doc = {
            "id": quiz_id,
            "materialId": material_id or "custom",
            "userId": user_id or "anonymous",
            "type": quiz_type,
            "difficulty": difficulty,
            "questions": quiz_data.get("questions", []),
            "generatedAt": datetime.datetime.utcnow().isoformat() + "Z"
        }
        
        StoreManager.save_document("quizzes", quiz_id, quiz_doc)
        return jsonify({"success": True, "quiz": quiz_doc}), 200

    except Exception as e:
        logger.error(f"Quiz generation error: {str(e)}")
        return jsonify({"error": str(e)}), 500


@study_bp.route('/submit-quiz', methods=['POST'])
def submit_quiz():
    """
    Evaluate quiz questions and provide grading & AI recommendations.
    """
    data = request.json or {}
    quiz_id = data.get("quizId")
    answers_submitted = data.get("answers", {}) # format: { "questionId": "selectedAnswer" }
    user_id = data.get("userId")

    if not quiz_id:
        return jsonify({"error": "Missing quizId"}), 400

    try:
        quiz = StoreManager.get_document("quizzes", quiz_id)
        if not quiz:
            return jsonify({"error": "Quiz not found"}), 404

        questions = quiz.get("questions", [])
        correct_count = 0
        wrong_count = 0
        total_count = len(questions)

        quiz_data_for_ai = []

        for q in questions:
            q_id = str(q.get("id"))
            correct_ans = str(q.get("correctAnswer", "")).strip().lower()
            student_ans = str(answers_submitted.get(q_id, "")).strip().lower()
            
            # Substring checking for MCQ (e.g. correct answer has letter option like 'A) It establishes...' and student sent 'a')
            is_correct = False
            if correct_ans == student_ans:
                is_correct = True
            elif len(student_ans) == 1 and correct_ans.startswith(student_ans):
                is_correct = True
            elif len(correct_ans) == 1 and student_ans.startswith(correct_ans):
                is_correct = True
            
            if is_correct:
                correct_count += 1
            else:
                wrong_count += 1

            quiz_data_for_ai.append({
                "question": q.get("question"),
                "correctAnswer": q.get("correctAnswer"),
                "studentAnswer": answers_submitted.get(q_id, ""),
                "isCorrect": is_correct
            })

        score = float(correct_count) / float(total_count) * 100.0 if total_count > 0 else 0

        # Ask AI for evaluation & feedback
        system_prompt = prompts.SYSTEM_SUBMIT_QUIZ_PROMPT
        user_prompt = prompts.USER_SUBMIT_QUIZ_PROMPT.format(
            quiz_data=json.dumps(quiz_data_for_ai, indent=2),
            student_answers=json.dumps(answers_submitted, indent=2),
            score=round(score, 1),
            correct_count=correct_count,
            wrong_count=wrong_count,
            total_count=total_count
        )

        ai_response = GroqClient.call_ai(system_prompt, user_prompt)

        try:
            cleaned = ai_response.strip()
            if cleaned.startswith("```json"):
                cleaned = cleaned[7:]
            if cleaned.endswith("```"):
                cleaned = cleaned[:-3]
            ai_eval = json.loads(cleaned.strip())
        except Exception as json_err:
            logger.error(f"Evaluation AI response parse error: {json_err}")
            ai_eval = {
                "aiFeedback": "Well done completing the practice session.",
                "suggestions": ["Review correct answers carefully and practice again."],
                "weakAreas": ["Review materials"]
            }

        result_id = f"res_{uuid.uuid4().hex[:12]}"
        result_doc = {
            "id": result_id,
            "quizId": quiz_id,
            "materialId": quiz.get("materialId"),
            "userId": user_id or quiz.get("userId"),
            "score": round(score, 1),
            "correctAnswers": correct_count,
            "wrongAnswers": wrong_count,
            "answersSubmitted": answers_submitted,
            "aiFeedback": ai_eval.get("aiFeedback"),
            "suggestions": ai_eval.get("suggestions"),
            "weakAreas": ai_eval.get("weakAreas"),
            "completedAt": datetime.datetime.utcnow().isoformat() + "Z"
        }

        StoreManager.save_document("quizResults", result_id, result_doc)
        
        # Side effect: record progress update
        cls_progress_update(user_id or quiz.get("userId"), result_doc)

        return jsonify({"success": True, "result": result_doc}), 200

    except Exception as e:
        logger.error(f"Quiz submission evaluation error: {str(e)}")
        return jsonify({"error": str(e)}), 500


@study_bp.route('/schedule', methods=['POST'])
def generate_schedule():
    """
    Generate study schedule.
    """
    data = request.json or {}
    user_id = data.get("userId")
    topics = data.get("topics", "Core concepts from uploaded materials")
    days_remaining = int(data.get("daysRemaining", 7))

    if not user_id:
        return jsonify({"error": "Missing userId"}), 400

    try:
        # Fetch recent quiz results to find weak topics
        results = StoreManager.query_documents("quizResults", [("userId", "==", user_id)])
        weak_topics = []
        recent_scores = []
        for r in sorted(results, key=lambda x: x.get("completedAt", ""), reverse=True)[:5]:
            weak_topics.extend(r.get("weakAreas", []))
            recent_scores.append(r.get("score"))
            
        weak_topics = list(set(weak_topics))[:4] # Deduplicate, take up to 4

        system_prompt = prompts.SYSTEM_SCHEDULE_PROMPT
        user_prompt = prompts.USER_SCHEDULE_PROMPT.format(
            topics=topics,
            weak_topics=", ".join(weak_topics) if weak_topics else "None identified yet",
            days_remaining=days_remaining,
            quiz_scores=", ".join([str(s) for s in recent_scores]) if recent_scores else "No quizzes taken yet"
        )

        ai_response = GroqClient.call_ai(system_prompt, user_prompt)

        try:
            cleaned = ai_response.strip()
            if cleaned.startswith("```json"):
                cleaned = cleaned[7:]
            if cleaned.endswith("```"):
                cleaned = cleaned[:-3]
            schedule_data = json.loads(cleaned.strip())
        except Exception as json_err:
            logger.error(f"Schedule AI response parsing error: {json_err}")
            return jsonify({"error": "Failed to parse schedule JSON from AI"}), 500

        schedule_id = f"sched_{uuid.uuid4().hex[:12]}"
        schedule_doc = {
            "id": schedule_id,
            "userId": user_id,
            "daysRemaining": days_remaining,
            "weakAreas": weak_topics,
            "weeklyGoal": schedule_data.get("weeklyGoal"),
            "dailyPlan": [{**day, "completed": False} for day in schedule_data.get("dailyPlan", [])],
            "revisionSessions": schedule_data.get("revisionSessions", []),
            "practiceTests": schedule_data.get("practiceTests", []),
            "generatedAt": datetime.datetime.utcnow().isoformat() + "Z"
        }

        StoreManager.save_document("schedules", schedule_id, schedule_doc)
        return jsonify({"success": True, "schedule": schedule_doc}), 200

    except Exception as e:
        logger.error(f"Schedule generation error: {str(e)}")
        return jsonify({"error": str(e)}), 500


@study_bp.route('/schedule/<schedule_id>/complete', methods=['POST'])
def complete_schedule_day(schedule_id):
    """
    Mark a day of study plan as completed.
    """
    data = request.json or {}
    day_num = int(data.get("day", 1))
    completed_status = data.get("completed", True)

    sched = StoreManager.get_document("schedules", schedule_id)
    if not sched:
        return jsonify({"error": "Schedule not found"}), 404

    daily_plan = sched.get("dailyPlan", [])
    for d in daily_plan:
        if d.get("day") == day_num:
            d["completed"] = completed_status
            break

    StoreManager.save_document("schedules", schedule_id, sched)
    return jsonify({"success": True, "schedule": sched}), 200


def cls_progress_update(user_id: str, quiz_res: dict):
    """
    Internal helper to update the aggregate progress collection when a quiz finishes.
    Tracks total study stats, strengths, streaks.
    """
    try:
        progress_docs = StoreManager.query_documents("progress", [("userId", "==", user_id)])
        if progress_docs:
            prog = progress_docs[0]
        else:
            prog = {
                "id": f"prog_{uuid.uuid4().hex[:12]}",
                "userId": user_id,
                "quizzesCompleted": 0,
                "averageScore": 0.0,
                "learningStreak": 1,
                "lastActiveDate": "",
                "totalStudyTimeMinutes": 0,
                "cardsCompleted": 0,
                "topicsAttempted": []
            }

        prev_comp = prog.get("quizzesCompleted", 0)
        prev_avg = prog.get("averageScore", 0.0)
        new_score = quiz_res.get("score", 0.0)

        prog["quizzesCompleted"] = prev_comp + 1
        prog["averageScore"] = round(((prev_avg * prev_comp) + new_score) / (prev_comp + 1), 1)

        # Update streak
        today_str = datetime.date.today().isoformat()
        last_date_str = prog.get("lastActiveDate", "")
        if last_date_str:
            last_date = datetime.date.fromisoformat(last_date_str)
            delta = datetime.date.today() - last_date
            if delta.days == 1:
                prog["learningStreak"] += 1
            elif delta.days > 1:
                prog["learningStreak"] = 1
        else:
            prog["learningStreak"] = 1
            
        prog["lastActiveDate"] = today_str

        # Accumulate concepts
        weak = quiz_res.get("weakAreas", [])
        topics = prog.get("topicsAttempted", [])
        for w in weak:
            if w not in topics:
                topics.append(w)
        prog["topicsAttempted"] = topics

        # Save back
        StoreManager.save_document("progress", prog["id"], prog)
    except Exception as e:
        logger.error(f"Failed updating progress object: {e}")
