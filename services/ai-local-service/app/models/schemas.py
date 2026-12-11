from typing import Any, List, Optional
from pydantic import BaseModel, Field


class WordTimestamp(BaseModel):
    word: str
    start: float
    end: float
    probability: float = 1.0


class BlankSlot(BaseModel):
    index: int
    answer: str
    hint: str
    prefix: str = ""
    suffix: str = ""


class SegmentResult(BaseModel):
    index: int
    start_time: float
    end_time: float
    duration: float
    transcript: str
    translation_vi: str = ""
    words: List[WordTimestamp] = Field(default_factory=list)
    blanks_easy: List[BlankSlot] = Field(default_factory=list)
    blanks_medium: List[BlankSlot] = Field(default_factory=list)
    blanks_hard: List[BlankSlot] = Field(default_factory=list)


class GradeDictationRequest(BaseModel):
    reference_text: str
    user_text: str = ""
    blanks_expected: Optional[List[str]] = None
    blanks_user: Optional[List[str]] = None
    skip_lead_in: bool = False


class GradeMeaningRequest(BaseModel):
    source_english: str
    reference_vietnamese: str = ""
    user_vietnamese: str
    use_ollama: Optional[bool] = None


class GradeListeningSegmentRequest(BaseModel):
    reference_text: str
    reference_vietnamese: str = ""
    user_dictation: str = ""
    blanks_expected: Optional[List[str]] = None
    blanks_user: Optional[List[str]] = None
    user_meaning: str = ""
    skip_lead_in: bool = False
    use_ollama: Optional[bool] = None


class TranslateRequest(BaseModel):
    text: str
    context: Optional[str] = None
    source_lang: str = "en"
    target_lang: str = "vi"
    use_ollama: Optional[bool] = None


class GradeWritingRequest(BaseModel):
    prompt_title: str = ""
    prompt_instruction: str = ""
    essay_text: str
    min_words: int = 80
    target_level: str = "B1-B2"
    use_ollama: Optional[bool] = None


class GradeReadingAnswerRequest(BaseModel):
    passage: str = ""
    question: str
    reference_answer: str
    user_answer: str
    use_ollama: Optional[bool] = None


class UpdateAiConfigRequest(BaseModel):
    whisper_model: Optional[str] = None
    ollama_url: Optional[str] = None
    ollama_model: Optional[str] = None
    use_ollama: Optional[bool] = None


class StandardApiResponse(BaseModel):
    success: bool
    service: str = "ai-local-service"
    data: Any = None
    meta: Optional[dict] = None
    error: Optional[str] = None
