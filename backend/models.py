from datetime import datetime
import json
from sqlalchemy import Column, Integer, String, Text, Float, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    resumes = relationship("Resume", back_populates="user", cascade="all, delete-orphan")
    interview_sessions = relationship("InterviewSession", back_populates="user", cascade="all, delete-orphan")


class Resume(Base):
    __tablename__ = "resumes"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    filename = Column(String(255), nullable=False)
    file_path = Column(String(500), nullable=False)
    raw_text = Column(Text, nullable=True)
    _skills = Column("skills", Text, nullable=True)
    _experience = Column("experience", Text, nullable=True)
    suggested_role = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="resumes")
    interview_sessions = relationship("InterviewSession", back_populates="resume")

    @property
    def skills(self):
        if self._skills:
            try:
                return json.loads(self._skills)
            except Exception:
                return []
        return []

    @skills.setter
    def skills(self, value):
        if isinstance(value, (list, dict)):
            self._skills = json.dumps(value)
        else:
            self._skills = str(value)

    @property
    def experience(self):
        if self._experience:
            try:
                return json.loads(self._experience)
            except Exception:
                return []
        return []

    @experience.setter
    def experience(self, value):
        if isinstance(value, (list, dict)):
            self._experience = json.dumps(value)
        else:
            self._experience = str(value)


class InterviewSession(Base):
    __tablename__ = "interview_sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    resume_id = Column(Integer, ForeignKey("resumes.id"), nullable=True)
    target_role = Column(String(255), nullable=False)
    status = Column(String(50), default="in_progress")
    overall_score = Column(Float, nullable=True)
    clarity_avg = Column(Float, nullable=True)
    depth_avg = Column(Float, nullable=True)
    relevance_avg = Column(Float, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="interview_sessions")
    resume = relationship("Resume", back_populates="interview_sessions")
    questions = relationship("InterviewQuestion", back_populates="session", cascade="all, delete-orphan", order_by="InterviewQuestion.question_order")


class InterviewQuestion(Base):
    __tablename__ = "interview_questions"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("interview_sessions.id"), nullable=False)
    question_order = Column(Integer, nullable=False)
    question_type = Column(String(50), nullable=False)  # behavioral or technical
    question_text = Column(Text, nullable=False)
    user_answer = Column(Text, nullable=True)
    score_clarity = Column(Float, nullable=True)
    score_depth = Column(Float, nullable=True)
    score_relevance = Column(Float, nullable=True)
    feedback = Column(Text, nullable=True)
    answered_at = Column(DateTime, nullable=True)

    session = relationship("InterviewSession", back_populates="questions")
