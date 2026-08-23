import os
import json
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks, status
from sqlalchemy.orm import Session
import openai

from database import get_db
from models import User, Resume, InterviewSession, InterviewQuestion
from auth import get_current_user
from schemas import (
    InterviewStartRequest,
    InterviewSessionOut,
    InterviewQuestionOut,
    AnswerSubmissionRequest,
    AnswerSubmissionResponse,
    SessionHistoryItem,
)

router = APIRouter(prefix="/interview", tags=["interview"])


def generate_questions_with_openai(target_role: str, skills: List[str], experience: List[str], raw_text: str = "") -> List[dict]:
    """Generates 5 tailored questions (2 behavioral, 3 technical) using OpenAI."""
    api_key = os.getenv("OPENAI_API_KEY")
    if api_key and api_key.strip() and api_key != "your_openai_api_key_here":
        try:
            client = openai.OpenAI(api_key=api_key)
            prompt = f"""You are a senior technical interviewer conducting a mock interview for the role of '{target_role}'.
Candidate Background:
- Key Skills: {', '.join(skills)}
- Experience: {', '.join(experience)}
- Resume Excerpt: {raw_text[:1000]}

Generate EXACTLY 5 tailored interview questions:
- Questions 1 & 2 must be BEHAVIORAL (testing communication, conflict, leadership, problem solving).
- Questions 3, 4 & 5 must be TECHNICAL (testing specific code, system architecture, tools, domain knowledge).

Return ONLY a JSON array of 5 objects (no markdown wrapping) with fields:
- "order": integer (1 to 5)
- "type": string ("behavioral" or "technical")
- "question": string
"""
            response = client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {"role": "system", "content": "You output only valid JSON arrays."},
                    {"role": "user", "content": prompt},
                ],
                temperature=0.7,
            )
            content = response.choices[0].message.content
            parsed = json.loads(content)
            if isinstance(parsed, dict) and "questions" in parsed:
                parsed = parsed["questions"]
            if isinstance(parsed, list) and len(parsed) >= 5:
                return [
                    {
                        "order": idx + 1,
                        "type": q.get("type", "behavioral" if idx < 2 else "technical"),
                        "text": q.get("question", q.get("text", f"Question {idx+1}")),
                    }
                    for idx, q in enumerate(parsed[:5])
                ]
        except Exception as e:
            print(f"OpenAI Question Generation Error/Fallback: {e}")

    # Fallback tailored questions if OpenAI is unavailable
    return [
        {
            "order": 1,
            "type": "behavioral",
            "text": f"Tell me about a challenging situation you faced in your previous projects related to {target_role}, and how you resolved it.",
        },
        {
            "order": 2,
            "type": "behavioral",
            "text": "Describe a time when you had a technical disagreement with a teammate. How did you handle communication and arrive at a solution?",
        },
        {
            "order": 3,
            "type": "technical",
            "text": f"How do you design scalable system architectures for {target_role}? Walk me through your key principles for performance and maintainability.",
        },
        {
            "order": 4,
            "type": "technical",
            "text": f"Given your experience with {', '.join(skills[:3]) if skills else 'core development'}, explain how you optimize database queries and handle state management.",
        },
        {
            "order": 5,
            "type": "technical",
            "text": "How do you approach debugging complex production incidents under pressure? Give an example of a tough bug you diagnosed.",
        },
    ]


def score_answer_with_openai(question_text: str, question_type: str, user_answer: str, target_role: str) -> dict:
    """Scores a user's answer (1-10) for clarity, depth, and relevance with feedback."""
    api_key = os.getenv("OPENAI_API_KEY")
    if api_key and api_key.strip() and api_key != "your_openai_api_key_here":
        try:
            client = openai.OpenAI(api_key=api_key)
            prompt = f"""You are an AI Interviewer evaluating a candidate's answer for the role of '{target_role}'.
Question ({question_type}): {question_text}
Candidate's Answer: {user_answer}

Evaluate the response objectively. Return ONLY a raw JSON object with:
{{
  "score_clarity": float (1.0 to 10.0),
  "score_depth": float (1.0 to 10.0),
  "score_relevance": float (1.0 to 10.0),
  "feedback": "Concise analysis with 2 specific actionable suggestions for improvement."
}}
"""
            response = client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {"role": "system", "content": "You output only valid JSON objects."},
                    {"role": "user", "content": prompt},
                ],
                temperature=0.3,
                response_format={"type": "json_object"},
            )
            content = response.choices[0].message.content
            parsed = json.loads(content)
            return {
                "score_clarity": round(float(parsed.get("score_clarity", 8.0)), 1),
                "score_depth": round(float(parsed.get("score_depth", 7.5)), 1),
                "score_relevance": round(float(parsed.get("score_relevance", 8.5)), 1),
                "feedback": parsed.get("feedback", "Strong response. Ensure you use the STAR method and provide specific code or metrics."),
            }
        except Exception as e:
            print(f"OpenAI Scoring Error/Fallback: {e}")

    # Fallback score heuristic based on answer detail and length
    length = len(user_answer.split())
    if length > 80:
        clarity, depth, relevance = 8.5, 9.0, 9.0
        fb = "Excellent comprehensive answer! 1) Consider highlighting measurable impact metrics. 2) Structure your STAR scenario explicitly."
    elif length > 30:
        clarity, depth, relevance = 7.5, 7.0, 8.0
        fb = "Good solid answer. 1) Deepen technical details with specific examples or architecture choices. 2) Add context on team collaboration."
    else:
        clarity, depth, relevance = 6.0, 5.0, 6.5
        fb = "Answer was brief. 1) Expand with specific technical implementations. 2) Provide a complete real-world scenario."

    return {
        "score_clarity": clarity,
        "score_depth": depth,
        "score_relevance": relevance,
        "feedback": fb,
    }


def compute_and_save_ai_score(question_id: int, db_session_factory):
    db = db_session_factory()
    try:
        q = db.query(InterviewQuestion).filter(InterviewQuestion.id == question_id).first()
        if q and q.user_answer:
            session = db.query(InterviewSession).filter(InterviewSession.id == q.session_id).first()
            target_role = session.target_role if session else "Software Engineer"
            result = score_answer_with_openai(q.question_text, q.question_type, q.user_answer, target_role)
            q.score_clarity = result["score_clarity"]
            q.score_depth = result["score_depth"]
            q.score_relevance = result["score_relevance"]
            q.feedback = result["feedback"]
            db.commit()
    finally:
        db.close()


@router.post("/start", response_model=InterviewSessionOut)
def start_interview(
    req: InterviewStartRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    resume = None
    skills, experience, raw_text = [], [], ""
    if req.resume_id:
        resume = db.query(Resume).filter(Resume.id == req.resume_id, Resume.user_id == current_user.id).first()
        if resume:
            skills = resume.skills
            experience = resume.experience
            raw_text = resume.raw_text or ""

    # Generate 5 questions via AI
    raw_questions = generate_questions_with_openai(req.target_role, skills, experience, raw_text)

    # Create InterviewSession record
    new_session = InterviewSession(
        user_id=current_user.id,
        resume_id=resume.id if resume else None,
        target_role=req.target_role,
        status="in_progress",
    )
    db.add(new_session)
    db.commit()
    db.refresh(new_session)

    # Create 5 InterviewQuestion records
    question_objs = []
    for q_data in raw_questions:
        q_obj = InterviewQuestion(
            session_id=new_session.id,
            question_order=q_data["order"],
            question_type=q_data["type"],
            question_text=q_data["text"],
        )
        db.add(q_obj)
        question_objs.append(q_obj)

    db.commit()

    # Re-query session with questions
    db.refresh(new_session)
    return new_session


@router.post("/{session_id}/answer", response_model=AnswerSubmissionResponse)
def submit_answer(
    session_id: int,
    req: AnswerSubmissionRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = db.query(InterviewSession).filter(InterviewSession.id == session_id, InterviewSession.user_id == current_user.id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found")

    question = db.query(InterviewQuestion).filter(InterviewQuestion.id == req.question_id, InterviewQuestion.session_id == session_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="Question not found in this session")

    # Update question answer & timestamp
    question.user_answer = req.user_answer
    question.answered_at = datetime.utcnow()

    # Score answer synchronously or via background task
    # For instant feedback availability on frontend, compute score right away
    target_role = session.target_role
    score_res = score_answer_with_openai(question.question_text, question.question_type, req.user_answer, target_role)
    question.score_clarity = score_res["score_clarity"]
    question.score_depth = score_res["score_depth"]
    question.score_relevance = score_res["score_relevance"]
    question.feedback = score_res["feedback"]

    db.commit()

    return AnswerSubmissionResponse(
        status="success",
        question_id=question.id,
        message="Answer submitted and AI feedback calculated successfully.",
    )


@router.post("/{session_id}/complete", response_model=InterviewSessionOut)
def complete_interview(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = db.query(InterviewSession).filter(InterviewSession.id == session_id, InterviewSession.user_id == current_user.id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found")

    questions = db.query(InterviewQuestion).filter(InterviewQuestion.session_id == session_id).all()
    answered = [q for q in questions if q.score_clarity is not None]

    if answered:
        c_avg = sum(q.score_clarity for q in answered) / len(answered)
        d_avg = sum(q.score_depth for q in answered) / len(answered)
        r_avg = sum(q.score_relevance for q in answered) / len(answered)
        overall = (c_avg + d_avg + r_avg) / 3.0

        session.clarity_avg = round(c_avg, 1)
        session.depth_avg = round(d_avg, 1)
        session.relevance_avg = round(r_avg, 1)
        session.overall_score = round(overall, 1)

    session.status = "completed"
    db.commit()
    db.refresh(session)
    return session


@router.get("/history", response_model=List[SessionHistoryItem])
def get_interview_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    sessions = (
        db.query(InterviewSession)
        .filter(InterviewSession.user_id == current_user.id)
        .order_by(InterviewSession.created_at.desc())
        .all()
    )
    res = []
    for s in sessions:
        q_count = db.query(InterviewQuestion).filter(InterviewQuestion.session_id == s.id).count()
        res.append(
            SessionHistoryItem(
                id=s.id,
                target_role=s.target_role,
                status=s.status,
                overall_score=s.overall_score,
                created_at=s.created_at,
                question_count=q_count,
            )
        )
    return res


@router.get("/{session_id}/report", response_model=InterviewSessionOut)
def get_interview_report(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = db.query(InterviewSession).filter(InterviewSession.id == session_id, InterviewSession.user_id == current_user.id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found")

    return session
