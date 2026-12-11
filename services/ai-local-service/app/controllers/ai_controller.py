import base64
import logging
import time
from typing import Optional

from fastapi import UploadFile

from app.models.schemas import (
    GradeDictationRequest,
    GradeListeningSegmentRequest,
    GradeMeaningRequest,
    GradeReadingAnswerRequest,
    GradeWritingRequest,
    TranslateRequest,
    UpdateAiConfigRequest,
)
from app.services.gemini_service import gemini_service
from app.views.ai_presenter import AiPresenterView

logger = logging.getLogger(__name__)


class AiController:
    """Gemini MVC controller."""

    @staticmethod
    def health():
        status = gemini_service.status()
        return AiPresenterView.ok({"status": "healthy" if status["configured"] else "missing_api_key", "port": 5001, **status})

    @staticmethod
    def status():
        gemini = gemini_service.status()
        return AiPresenterView.ok({
            "config": {
                "whisper_model": gemini["model"],
                "whisper_device": "gemini-cloud",
                "translator_model": gemini["model"],
                "semantic_model": gemini["model"],
                "ollama_url": "",
                "ollama_model": "",
                "use_ollama": False,
            },
            "whisper": {
                "status": gemini["status"],
                "configured_model": gemini["model"],
                "loaded_model": gemini["model"],
                "device": "gemini-cloud",
                "compute_type": "api",
                "error": None if gemini["configured"] else "GEMINI_API_KEY chưa được cấu hình",
            },
            "translator": {"status": gemini["status"], "model": gemini["model"], "device": "gemini-cloud", "error": None},
            "semantic": {"status": gemini["status"], "model": gemini["model"], "device": "gemini-cloud", "error": None},
            "ocr": {"status": "removed", "engine": "gemini", "error": None},
            "ollama": {"connected": False, "enabled": False, "url": "", "configured_model": "", "model_available": False, "available_models": []},
        })

    @staticmethod
    def update_config(payload: UpdateAiConfigRequest):
        return AiPresenterView.ok(gemini_service.status())

    @staticmethod
    def warmup(include_whisper: bool = True, include_translator: bool = True, include_semantic: bool = True):
        return AiPresenterView.ok({"status": gemini_service.status(), "message": "Gemini API không cần nạp model local."})

    @staticmethod
    async def transcribe_segment(
        file: UploadFile,
        model_size: Optional[str] = None,
        language: Optional[str] = "en",
        max_segment_seconds: float = 10.0,
        translate_to_vi: bool = True,
    ):
        started = time.time()
        try:
            content = await file.read()
            mime_type = file.content_type or "audio/mpeg"
            prompt = f"""Transcribe this audio exactly in {language}. Split it into natural spoken segments.
Maximum each segment duration: {max_segment_seconds} seconds.
Return ONLY JSON with this schema:
{{"duration": number, "language": "{language}", "full_transcript": string, "segments": [
  {{"start_time": number, "end_time": number, "transcript": string, "translation_vi": string,
    "words": [{{"word": string, "start": number, "end": number, "probability": 1}}],
    "blanks_easy": [], "blanks_medium": [], "blanks_hard": []}}
]}}
{"Translate each transcript segment to natural Vietnamese." if translate_to_vi else "Set translation_vi to empty."}
Do not add markdown or extra text."""
            data = await gemini_service.generate(prompt, [{
                "inline_data": {
                    "mime_type": mime_type,
                    "data": base64.b64encode(content).decode("ascii"),
                }
            }])
            segments = data.get("segments") or []
            result = {
                "duration": data.get("duration") or 0,
                "language": data.get("language") or language,
                "full_transcript": data.get("full_transcript") or " ".join(s.get("transcript", "") for s in segments),
                "segment_count": len(segments),
                "segments": segments,
                "processing_seconds": round(time.time() - started, 2),
                "translation_engine": "gemini-cloud",
                "model_used": gemini_service.status()["model"],
                "device_used": "gemini-cloud",
            }
            return AiPresenterView.ok(result)
        except Exception as exc:
            logger.exception("Transcription & segmentation error")
            return AiPresenterView.error(f"Không thể xử lý file âm thanh: {exc}", status_code=500)

    @staticmethod
    def grade_dictation(payload: GradeDictationRequest):
        import re
        expected = payload.blanks_expected if payload.blanks_expected is not None else re.findall(r"\b[\w'-]+\b", payload.reference_text)
        actual = payload.blanks_user if payload.blanks_user is not None else re.findall(r"\b[\w'-]+\b", payload.user_text)
        diffs = []
        correct = 0
        for i in range(max(len(expected), len(actual))):
            exp = expected[i] if i < len(expected) else ""
            got = actual[i] if i < len(actual) else ""
            if exp.lower() == got.lower() and exp:
                status = "correct"
                correct += 1
            elif not exp:
                status = "extra"
            elif not got:
                status = "missing"
            else:
                status = "wrong"
            diffs.append({"index": i, "expected": exp, "actual": got, "status": status, "similarity": 1.0 if status == "correct" else 0.0})
        score = round(correct / max(1, len(expected)) * 100)
        verdict = "correct" if score >= 90 else "partial" if score >= 55 else "incorrect"
        return AiPresenterView.ok({
            "mode": "blanks" if payload.blanks_expected is not None else "full",
            "score": score,
            "verdict": verdict,
            "total_words": len(expected),
            "correct_words": correct,
            "typo_words": sum(1 for d in diffs if d["status"] == "wrong"),
            "word_diffs": diffs,
            "feedback_vi": "Đạt yêu cầu." if verdict == "correct" else "Hãy nghe lại từng đoạn và sửa các từ sai.",
        })

    @staticmethod
    async def grade_meaning(payload: GradeMeaningRequest):
        try:
            prompt = f"""Grade a Vietnamese meaning of the English word: "{payload.source_english}".
Reference meaning: "{payload.reference_vietnamese}".
User meaning: "{payload.user_vietnamese}".
Return JSON with exact keys:
{{"score":0-100,"verdict":"correct|partial|incorrect","semantic_vi_vi":0-100,
"semantic_vi_en":0-100,"lexical_overlap":0-100,"engine":"gemini",
"feedback_vi":"Vietnamese feedback","reference_vietnamese":"{payload.reference_vietnamese}"}}"""
            return AiPresenterView.ok(await gemini_service.generate(prompt))
        except Exception as exc:
            return AiPresenterView.error(str(exc), 500)

    @staticmethod
    async def grade_listening_segment(payload: GradeListeningSegmentRequest):
        try:
            prompt = f"""Grade an English listening segment.
Reference transcript: "{payload.reference_text}"
Reference Vietnamese meaning: "{payload.reference_vietnamese}"
User dictation: "{payload.user_dictation}"
User meaning: "{payload.user_meaning}"
Return JSON:
{{"dictation":{{"mode":"blanks|full","score":0-100,"verdict":"correct|partial|incorrect","feedback_vi":"...","word_diffs":[]}},
"meaning":{{"score":0-100,"verdict":"correct|partial|incorrect","semantic_vi_vi":0-100,"semantic_vi_en":0-100,"lexical_overlap":0-100,"engine":"gemini","feedback_vi":"...","reference_vietnamese":"{payload.reference_vietnamese}"}},
"overall_score":0-100,"verdict":"correct|partial|incorrect","reference_transcript":"{payload.reference_text}","reference_vietnamese":"{payload.reference_vietnamese}"}}"""
            return AiPresenterView.ok(await gemini_service.generate(prompt))
        except Exception as exc:
            return AiPresenterView.error(str(exc), 500)

    @staticmethod
    async def translate(payload: TranslateRequest):
        try:
            prompt = f"""Translate from English to Vietnamese for English learners.
Text: "{payload.text}"
Context: "{payload.context or ''}"
Return JSON:
{{"source_text":"{payload.text}","translation_vi":"natural Vietnamese",
"note_vi":"brief useful grammar/vocabulary note","word_count":number,"engine":"gemini"}}"""
            return AiPresenterView.ok(await gemini_service.generate(prompt))
        except Exception as exc:
            return AiPresenterView.error(str(exc), 500)

    @staticmethod
    async def grade_speaking(
        file: UploadFile,
        target_text: str,
        use_ollama: Optional[bool] = None,
    ):
        try:
            content = await file.read()
            prompt = f"""Listen to the recording and compare it with target text:
"{target_text}"
Return JSON:
{{"overall_score":0-100,"accuracy_score":0-100,"fluency_score":0-100,"wpm":number,
"duration_seconds":number,"verdict":"correct|partial|incorrect","spoken_transcript":"...",
"word_diffs":[],"missed_words":[],"feedback_vi":"Vietnamese feedback","engine":"gemini"}}"""
            result = await gemini_service.generate(prompt, [{
                "inline_data": {
                    "mime_type": file.content_type or "audio/webm",
                    "data": base64.b64encode(content).decode("ascii"),
                }
            }])
            return AiPresenterView.ok(result)
        except Exception as exc:
            logger.exception("Speaking evaluation error")
            return AiPresenterView.error(f"Không thể chấm bài nói: {exc}", status_code=500)

    @staticmethod
    async def grade_writing(payload: GradeWritingRequest):
        try:
            prompt = f"""Grade this English essay for an {payload.target_level} learner.
Prompt title: {payload.prompt_title}
Prompt instruction: {payload.prompt_instruction}
Minimum words: {payload.min_words}
Essay:
{payload.essay_text}
Return JSON:
{{"overall_score":0-100,"estimated_level":"A1-C1","grammar_score":0-100,"vocabulary_score":0-100,
"coherence_score":0-100,"task_score":0-100,
"metrics":{{"word_count":number,"sentence_count":number,"avg_sentence_length":number,"lexical_diversity":number,"linking_words_used":[],"prompt_relevance":0-100}},
"corrections":[{{"original":"...","suggestion":"...","explanation_vi":"..."}}],
"summary_vi":"...","improved_version":"...","engine":"gemini"}}"""
            return AiPresenterView.ok(await gemini_service.generate(prompt))
        except Exception as exc:
            return AiPresenterView.error(str(exc), 500)

    @staticmethod
    async def grade_reading_answer(payload: GradeReadingAnswerRequest):
        try:
            prompt = f"""Grade a reading comprehension answer.
Passage: {payload.passage}
Question: {payload.question}
Reference answer: {payload.reference_answer}
User answer: {payload.user_answer}
Return JSON:
{{"score":0-100,"verdict":"correct|partial|incorrect","feedback_vi":"Vietnamese feedback",
"reference_answer":"{payload.reference_answer}","engine":"gemini"}}"""
            return AiPresenterView.ok(await gemini_service.generate(prompt))
        except Exception as exc:
            return AiPresenterView.error(str(exc), 500)
