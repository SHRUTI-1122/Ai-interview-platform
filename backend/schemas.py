from datetime import datetime
from typing import List, Optional, Any
from pydantic import BaseModel, EmailStr


# Auth Schemas
class UserCreate(BaseModel):
    email: EmailStr
    password: str


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: int
    email: str
    created_at: datetime

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class TokenData(BaseModel):
    email: Optional[str] = None


# Resume Schemas
class ResumeParsedResponse(BaseModel):
    id: int
    filename: str
    skills: List[str]
    experience: List[str]
    suggested_role: str
    raw_text: Optional[str] = None

    class Config:
        from_attributes = True


class ResumeConfirmRequest(BaseModel):
    skills: List[str]
    experience: List[str]
    suggested_role: str


# Interview Schemas
class InterviewStartRequest(BaseModel):
    resume_id: Optional[int] = None
    target_role: str


class InterviewQuestionOut(BaseModel):
    id: int
    question_order: int
    question_type: str
    question_text: str
    user_answer: Optional[str] = None
    score_clarity: Optional[float] = None
    score_depth: Optional[float] = None
    score_relevance: Optional[float] = None
    feedback: Optional[str] = None

    class Config:
        from_attributes = True


class InterviewSessionOut(BaseModel):
    id: int
    target_role: str
    status: str
    overall_score: Optional[float] = None
    clarity_avg: Optional[float] = None
    depth_avg: Optional[float] = None
    relevance_avg: Optional[float] = None
    created_at: datetime
    questions: List[InterviewQuestionOut] = []

    class Config:
        from_attributes = True


class AnswerSubmissionRequest(BaseModel):
    question_id: int
    user_answer: str


class AnswerSubmissionResponse(BaseModel):
    status: str
    question_id: int
    message: str


class SessionHistoryItem(BaseModel):
    id: int
    target_role: str
    status: str
    overall_score: Optional[float] = None
    created_at: datetime
    question_count: int

    class Config:
        from_attributes = True
