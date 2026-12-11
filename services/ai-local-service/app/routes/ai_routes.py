from typing import Optional

from fastapi import APIRouter, File, Form, UploadFile

from app.controllers.ai_controller import AiController
from app.models.schemas import (
    GradeDictationRequest,
    GradeListeningSegmentRequest,
    GradeMeaningRequest,
    GradeReadingAnswerRequest,
    GradeWritingRequest,
    TranslateRequest,
    UpdateAiConfigRequest,
)

router = APIRouter()


@router.get("/health")
def health():
    return AiController.health()


@router.get("/ai/status")
def status():
    return AiController.status()


@router.post("/ai/config")
def update_config(payload: UpdateAiConfigRequest):
    return AiController.update_config(payload)


@router.post("/ai/warmup")
def warmup(
    include_whisper: bool = True,
    include_translator: bool = True,
    include_semantic: bool = True,
):
    return AiController.warmup(
        include_whisper=include_whisper,
        include_translator=include_translator,
        include_semantic=include_semantic,
    )


@router.post("/ai/transcribe-segment")
async def transcribe_segment(
    file: UploadFile = File(...),
    model_size: Optional[str] = Form(default=None),
    language: Optional[str] = Form(default="en"),
    max_segment_seconds: float = Form(default=10.0),
    translate_to_vi: bool = Form(default=True),
):
    return await AiController.transcribe_segment(
        file=file,
        model_size=model_size,
        language=language,
        max_segment_seconds=max_segment_seconds,
        translate_to_vi=translate_to_vi,
    )


@router.post("/ai/grade-dictation")
def grade_dictation(payload: GradeDictationRequest):
    return AiController.grade_dictation(payload)


@router.post("/ai/grade-meaning")
async def grade_meaning(payload: GradeMeaningRequest):
    return await AiController.grade_meaning(payload)


@router.post("/ai/grade-listening-segment")
async def grade_listening_segment(payload: GradeListeningSegmentRequest):
    return await AiController.grade_listening_segment(payload)


@router.post("/ai/translate")
async def translate(payload: TranslateRequest):
    return await AiController.translate(payload)


@router.post("/ai/grade-speaking")
async def grade_speaking(
    file: UploadFile = File(...),
    target_text: str = Form(...),
    use_ollama: Optional[bool] = Form(default=None),
):
    return await AiController.grade_speaking(file=file, target_text=target_text, use_ollama=use_ollama)


@router.post("/ai/grade-writing")
async def grade_writing(payload: GradeWritingRequest):
    return await AiController.grade_writing(payload)


@router.post("/ai/grade-reading-answer")
async def grade_reading_answer(payload: GradeReadingAnswerRequest):
    return await AiController.grade_reading_answer(payload)
