import difflib
import hashlib
import re
from typing import Dict, List, Optional, Tuple

from rapidfuzz import fuzz

STOPWORDS = {
    "a", "an", "the", "is", "are", "was", "were", "am", "be", "been", "being",
    "in", "on", "at", "to", "for", "of", "by", "with", "from", "up", "as",
    "and", "or", "but", "if", "so", "it", "its", "this", "that", "these", "those",
    "i", "you", "he", "she", "we", "they", "me", "him", "her", "us", "them",
    "my", "your", "his", "our", "their", "do", "does", "did", "of", "oh", "um", "uh",
}

CONTRACTIONS = {
    "i'm": "i am",
    "you're": "you are",
    "he's": "he is",
    "she's": "she is",
    "it's": "it is",
    "we're": "we are",
    "they're": "they are",
    "i've": "i have",
    "you've": "you have",
    "we've": "we have",
    "they've": "they have",
    "i'll": "i will",
    "you'll": "you will",
    "he'll": "he will",
    "she'll": "she will",
    "we'll": "we will",
    "they'll": "they will",
    "i'd": "i would",
    "you'd": "you would",
    "he'd": "he would",
    "she'd": "she would",
    "we'd": "we would",
    "they'd": "they would",
    "don't": "do not",
    "doesn't": "does not",
    "didn't": "did not",
    "won't": "will not",
    "wouldn't": "would not",
    "can't": "cannot",
    "couldn't": "could not",
    "shouldn't": "should not",
    "isn't": "is not",
    "aren't": "are not",
    "wasn't": "was not",
    "weren't": "were not",
    "haven't": "have not",
    "hasn't": "has not",
    "hadn't": "had not",
    "let's": "let us",
    "that's": "that is",
    "there's": "there is",
    "what's": "what is",
    "where's": "where is",
    "who's": "who is",
}

LINKING_WORDS = {
    "however", "therefore", "moreover", "furthermore", "consequently", "meanwhile",
    "nevertheless", "although", "though", "because", "since", "while", "whereas",
    "firstly", "secondly", "finally", "in addition", "for example", "for instance",
    "in conclusion", "on the other hand", "as a result", "in contrast", "besides",
    "additionally", "overall", "specifically", "especially",
}

COMMON_TYPOS = {
    "teh": "the",
    "recieve": "receive",
    "acheive": "achieve",
    "beleive": "believe",
    "definately": "definitely",
    "seperate": "separate",
    "occured": "occurred",
    "untill": "until",
    "wich": "which",
    "becuase": "because",
    "beacuse": "because",
    "tommorow": "tomorrow",
    "tomorow": "tomorrow",
    "enviroment": "environment",
    "goverment": "government",
    "managment": "management",
    "succesful": "successful",
    "oportunity": "opportunity",
    "accomodation": "accommodation",
    "necesary": "necessary",
    "responsable": "responsible",
    "writting": "writing",
    "begining": "beginning",
    "diffrent": "different",
    "intresting": "interesting",
    "importent": "important",
    "busness": "business",
    "experiance": "experience",
    "comunication": "communication",
    "infomation": "information",
    "profesional": "professional",
    "recomend": "recommend",
}


def normalize_word(word: str) -> str:
    w = (word or "").strip().lower().replace("’", "'").replace("`", "'")
    w = re.sub(r"^[^a-z0-9']+|[^a-z0-9']+$", "", w)
    return w


def expand_contractions_text(text: str) -> str:
    t = (text or "").lower().replace("’", "'").replace("`", "'")
    for k, v in CONTRACTIONS.items():
        t = re.sub(rf"\b{re.escape(k)}\b", v, t)
    return t


def tokenize_clean(text: str) -> List[str]:
    expanded = expand_contractions_text(text)
    tokens = re.findall(r"[a-z0-9]+(?:'[a-z]+)?", expanded)
    return [t for t in tokens if t]


LEAD_IN_SINGLE_WORDS = {
    "first", "firstly", "second", "secondly", "third", "thirdly", "fourth", "fourthly",
    "next", "then", "finally", "lastly", "well", "so", "now", "okay", "ok", "right",
    "actually", "basically", "honestly", "anyway", "anyways", "meanwhile", "however",
    "moreover", "furthermore", "therefore", "besides", "also", "additionally", "otherwise",
    "instead", "indeed", "please", "oh", "um", "uh", "ah", "hey", "hello", "hi",
    "yes", "yeah", "yep", "nope", "sure", "alright", "listen", "look",
}

LEAD_IN_PHRASES = [
    ("first", "of", "all"),
    ("to", "begin", "with"),
    ("to", "start", "with"),
    ("by", "the", "way"),
    ("on", "the", "other", "hand"),
    ("as", "a", "result"),
    ("in", "addition", "to"),
    ("in", "addition"),
    ("for", "example"),
    ("for", "instance"),
    ("in", "fact"),
    ("of", "course"),
    ("you", "know"),
    ("i", "mean"),
    ("in", "conclusion"),
    ("in", "summary"),
    ("all", "right"),
    ("good", "morning"),
    ("good", "afternoon"),
    ("good", "evening"),
    ("excuse", "me"),
    ("thank", "you"),
    ("after", "that"),
    ("let", "us", "see"),
    ("number", "one"),
    ("number", "two"),
    ("number", "three"),
    ("number", "four"),
    ("number", "five"),
    ("question", "one"),
    ("question", "two"),
    ("question", "three"),
    ("part", "one"),
    ("part", "two"),
    ("part", "three"),
    ("part", "four"),
]


def detect_lead_in_indices(tokens: List[str]) -> set:
    """Identifies token indices that are audio numbering cues or discourse/lead-in markers."""
    norms = [normalize_word(t) for t in tokens]
    lead_indices = set()
    n = len(tokens)

    # 1. Multi-word lead-in phrases
    for phrase in LEAD_IN_PHRASES:
        plen = len(phrase)
        for i in range(0, n - plen + 1):
            if tuple(norms[i : i + plen]) == phrase:
                for k in range(i, i + plen):
                    lead_indices.add(k)

    # 2. Leading numbering cues ("1.", "2.", "number 1", "question 3") and single-word discourse markers
    for i, raw in enumerate(tokens):
        w = norms[i]
        if not w:
            continue
        # Leading audio item numbering like "1.", "2)", "3:" at start of segment
        if i <= 1 and re.fullmatch(r"\d+[.):]?", raw.strip()):
            lead_indices.add(i)
            continue
        if w in {"number", "question", "part", "task", "section"} and i + 1 < n and re.fullmatch(r"\d+[.):]?", tokens[i + 1].strip()):
            lead_indices.add(i)
            lead_indices.add(i + 1)
            continue
        # Single-word discourse/transition markers (especially at sentence start or followed by comma)
        has_comma_pause = raw.strip().endswith((",", ":", ";", "."))
        at_start = i <= 2 or (i > 0 and (i - 1) in lead_indices)
        if w in LEAD_IN_SINGLE_WORDS and (at_start or has_comma_pause or w in {"please", "also", "however", "moreover", "furthermore", "therefore", "finally", "firstly", "secondly", "thirdly", "actually", "basically", "meanwhile", "um", "uh", "oh"}):
            lead_indices.add(i)

    return lead_indices


def split_token_parts(raw_token: str) -> Tuple[str, str, str]:
    match = re.match(r"^([^A-Za-z0-9']*)([A-Za-z0-9']+)([^A-Za-z0-9']*)$", raw_token)
    if not match:
        return "", raw_token, ""
    return match.group(1), match.group(2), match.group(3)


def generate_blanks_for_transcript(transcript: str) -> Dict[str, List[dict]]:
    """Generates deterministic blank slots for easy (~25%), medium (~45%), and hard (~75%) modes."""
    raw_tokens = [t for t in (transcript or "").split() if t.strip()]
    if not raw_tokens:
        return {"easy": [], "medium": [], "hard": []}

    lead_indices = detect_lead_in_indices(raw_tokens)
    eligible: List[Tuple[int, str, str, str, int]] = []
    for idx, tok in enumerate(raw_tokens):
        prefix, core, suffix = split_token_parts(tok)
        clean = normalize_word(core)
        if len(clean) < 2 or not re.search(r"[a-zA-Z]", clean):
            continue
        # Prioritize meaningful content words over lead-in/discourse markers and short function words
        if idx in lead_indices:
            priority = -1
        elif clean not in STOPWORDS and len(clean) >= 4:
            priority = 2
        elif clean not in STOPWORDS:
            priority = 1
        else:
            priority = 0
        eligible.append((idx, core, prefix, suffix, priority))

    if not eligible:
        return {"easy": [], "medium": [], "hard": []}

    def pick_slots(ratio: float) -> List[dict]:
        count = max(1, min(len(eligible), round(len(eligible) * ratio)))
        # Deterministic ordering weighted by content priority + stable hash
        ranked = sorted(
            eligible,
            key=lambda item: (
                -item[4],
                int(hashlib.md5(f"{transcript}:{item[0]}:{item[1]}".encode("utf-8")).hexdigest()[:8], 16),
            ),
        )
        chosen = sorted(ranked[:count], key=lambda x: x[0])
        slots = []
        for idx, core, prefix, suffix, _ in chosen:
            hint = f"{core[0]}{'_' * max(1, len(core) - 1)}" if len(core) > 1 else "_"
            slots.append(
                {
                    "index": idx,
                    "answer": core,
                    "hint": hint,
                    "prefix": prefix,
                    "suffix": suffix,
                }
            )
        return slots

    return {
        "easy": pick_slots(0.25),
        "medium": pick_slots(0.45),
        "hard": pick_slots(0.75),
    }


def grade_dictation(
    reference_text: str,
    user_text: str = "",
    blanks_expected: Optional[List[str]] = None,
    blanks_user: Optional[List[str]] = None,
    skip_lead_in: bool = False,
) -> dict:
    """Grades either fill-in-the-blanks mode or full-sentence dictation with word-level diffs."""
    # Mode A: Fill-in-the-blanks grading
    if blanks_expected is not None and len(blanks_expected) > 0:
        provided = blanks_user or []
        results = []
        points = 0.0
        exact_count = 0
        typo_count = 0

        for idx, exp in enumerate(blanks_expected):
            usr = provided[idx] if idx < len(provided) else ""
            exp_norm = normalize_word(expand_contractions_text(exp))
            usr_norm = normalize_word(expand_contractions_text(usr))

            if not usr_norm:
                status = "missing"
                sim = 0
            elif usr_norm == exp_norm:
                status = "correct"
                sim = 100
                points += 1.0
                exact_count += 1
            else:
                sim = int(round(fuzz.ratio(usr_norm, exp_norm)))
                if sim >= 80:
                    status = "typo"
                    points += 0.7
                    typo_count += 1
                else:
                    status = "wrong"

            results.append(
                {
                    "index": idx,
                    "expected": exp,
                    "actual": usr.strip(),
                    "status": status,
                    "similarity": sim,
                }
            )

        total = len(blanks_expected)
        score = int(round((points / total) * 100)) if total else 0
        verdict = "correct" if score >= 85 else ("partial" if score >= 55 else "incorrect")
        if score == 100:
            feedback = f"Xuất sắc! Bạn điền đúng toàn bộ {total}/{total} chỗ trống."
        elif verdict == "correct":
            feedback = f"Rất tốt! Đúng {exact_count}/{total} từ" + (
                f" (có {typo_count} từ gần đúng chính tả)." if typo_count else "."
            )
        elif verdict == "partial":
            feedback = f"Khá ổn ({exact_count}/{total} từ chính xác). Hãy nghe lại chậm 0.75x ở các từ bị tô đỏ."
        else:
            feedback = f"Mới đúng {exact_count}/{total} từ. Hãy bật lặp đoạn và nghe kỹ từng cụm từ."

        return {
            "mode": "blanks",
            "score": score,
            "verdict": verdict,
            "total_words": total,
            "correct_words": exact_count,
            "typo_words": typo_count,
            "blank_results": results,
            "word_diffs": results,
            "feedback_vi": feedback,
        }

    # Mode B: Full-sentence dictation grading
    ref_tokens = tokenize_clean(reference_text)
    usr_tokens = tokenize_clean(user_text)
    ref_lead_indices = detect_lead_in_indices(ref_tokens) if skip_lead_in else set()

    if not ref_tokens:
        return {
            "mode": "full",
            "score": 0,
            "verdict": "incorrect",
            "total_words": 0,
            "correct_words": 0,
            "typo_words": 0,
            "word_diffs": [],
            "feedback_vi": "Đoạn gốc không có nội dung để chấm.",
        }

    if not usr_tokens:
        return {
            "mode": "full",
            "score": 0,
            "verdict": "incorrect",
            "total_words": len(ref_tokens),
            "correct_words": 0,
            "typo_words": 0,
            "word_diffs": [
                {
                    "expected": w,
                    "actual": "",
                    "status": "skipped" if idx in ref_lead_indices else "missing",
                    "similarity": 0,
                }
                for idx, w in enumerate(ref_tokens)
            ],
            "feedback_vi": "Bạn chưa nhập nội dung chép chính tả.",
        }

    matcher = difflib.SequenceMatcher(None, ref_tokens, usr_tokens)
    diffs: List[dict] = []
    points = 0.0
    exact_count = 0
    typo_count = 0
    extra_count = 0
    skipped_lead_count = 0

    for tag, i1, i2, j1, j2 in matcher.get_opcodes():
        if tag == "equal":
            for r, u in zip(ref_tokens[i1:i2], usr_tokens[j1:j2]):
                diffs.append({"expected": r, "actual": u, "status": "correct", "similarity": 100})
                points += 1.0
                exact_count += 1
        elif tag == "replace":
            ref_slice = ref_tokens[i1:i2]
            usr_slice = usr_tokens[j1:j2]
            pair_len = min(len(ref_slice), len(usr_slice))
            for k in range(pair_len):
                r = ref_slice[k]
                u = usr_slice[k]
                sim = int(round(fuzz.ratio(r, u)))
                if sim >= 80:
                    diffs.append({"expected": r, "actual": u, "status": "typo", "similarity": sim})
                    points += 0.7
                    typo_count += 1
                else:
                    diffs.append({"expected": r, "actual": u, "status": "wrong", "similarity": sim})
            for offset, r in enumerate(ref_slice[pair_len:], start=pair_len):
                ref_pos = i1 + offset
                if ref_pos in ref_lead_indices:
                    diffs.append({"expected": r, "actual": "", "status": "skipped", "similarity": 100})
                    skipped_lead_count += 1
                else:
                    diffs.append({"expected": r, "actual": "", "status": "missing", "similarity": 0})
            for u in usr_slice[pair_len:]:
                diffs.append({"expected": "", "actual": u, "status": "extra", "similarity": 0})
                extra_count += 1
        elif tag == "delete":
            for ref_pos in range(i1, i2):
                r = ref_tokens[ref_pos]
                if ref_pos in ref_lead_indices:
                    diffs.append({"expected": r, "actual": "", "status": "skipped", "similarity": 100})
                    skipped_lead_count += 1
                else:
                    diffs.append({"expected": r, "actual": "", "status": "missing", "similarity": 0})
        elif tag == "insert":
            for u in usr_tokens[j1:j2]:
                diffs.append({"expected": "", "actual": u, "status": "extra", "similarity": 0})
                extra_count += 1

    graded_total = max(1, len(ref_tokens) - skipped_lead_count)
    penalty = extra_count * 0.25
    score = int(round(max(0.0, min(1.0, (points - penalty) / graded_total)) * 100))
    verdict = "correct" if score >= 85 else ("partial" if score >= 55 else "incorrect")
    skip_note = f" (đã bỏ qua {skipped_lead_count} từ dẫn dắt)" if skipped_lead_count > 0 else ""

    if score >= 95:
        feedback = f"Tuyệt vời! Bạn nghe và chép chính xác {exact_count}/{graded_total} từ{skip_note}."
    elif verdict == "correct":
        feedback = f"Rất tốt! Đạt {score}% ({exact_count}/{graded_total} từ chuẩn{skip_note}). Xem nhanh các từ đánh dấu màu vàng/đỏ."
    elif verdict == "partial":
        feedback = f"Đạt {score}% ({exact_count}/{graded_total} từ{skip_note}). Nghe lại các cụm bị thiếu hoặc sai chính tả nhé."
    else:
        feedback = f"Đạt {score}%. Hãy giảm tốc độ còn 0.75x và bật chế độ điền chỗ trống trước khi chép nguyên câu."

    return {
        "mode": "full",
        "score": score,
        "verdict": verdict,
        "total_words": graded_total,
        "correct_words": exact_count,
        "typo_words": typo_count,
        "extra_words": extra_count,
        "skipped_lead_in_words": skipped_lead_count,
        "word_diffs": diffs,
        "feedback_vi": feedback,
    }


def grade_speaking_transcript(
    target_text: str,
    spoken_text: str,
    duration_seconds: float,
) -> dict:
    diff_result = grade_dictation(reference_text=target_text, user_text=spoken_text)
    spoken_words = tokenize_clean(spoken_text)
    wpm = int(round((len(spoken_words) / max(duration_seconds, 0.8)) * 60)) if spoken_words else 0

    # Ideal conversational / clear reading speed is ~100-155 WPM
    if wpm == 0:
        fluency_score = 0
        pace_note = "Không phát hiện giọng nói tiếng Anh rõ ràng. Kiểm tra micro và nói to rõ hơn."
    elif 95 <= wpm <= 165:
        fluency_score = 92
        pace_note = f"Tốc độ nói rất tự nhiên ({wpm} từ/phút)."
    elif 70 <= wpm < 95:
        fluency_score = 78
        pace_note = f"Tốc độ hơi chậm ({wpm} từ/phút) — phù hợp khi luyện phát âm từng âm đuôi."
    elif 165 < wpm <= 200:
        fluency_score = 80
        pace_note = f"Tốc độ hơi nhanh ({wpm} từ/phút) — chú ý ngắt nghỉ rõ hơn."
    else:
        fluency_score = 62
        pace_note = f"Tốc độ nói ({wpm} từ/phút) chưa đều, nên giữ nhịp khoảng 110–150 từ/phút."

    accuracy_score = diff_result["score"]
    overall = int(round(0.75 * accuracy_score + 0.25 * fluency_score)) if spoken_words else 0
    missed = [d["expected"] for d in diff_result["word_diffs"] if d["status"] in ("missing", "wrong") and d["expected"]]

    verdict = "correct" if overall >= 80 else ("partial" if overall >= 55 else "incorrect")
    if missed:
        tip = f"{pace_note} Cần luyện phát âm rõ hơn các từ: {', '.join(missed[:6])}."
    else:
        tip = f"{pace_note} Phát âm rất rõ ràng và chuẩn xác!"

    return {
        "overall_score": overall,
        "accuracy_score": accuracy_score,
        "fluency_score": fluency_score,
        "wpm": wpm,
        "duration_seconds": round(duration_seconds, 2),
        "verdict": verdict,
        "spoken_transcript": spoken_text,
        "word_diffs": diff_result["word_diffs"],
        "missed_words": missed[:10],
        "feedback_vi": tip,
    }


def evaluate_writing_local(
    prompt_title: str,
    prompt_instruction: str,
    essay_text: str,
    min_words: int = 80,
    relevance_similarity: Optional[float] = None,
) -> dict:
    text = (essay_text or "").strip()
    words = re.findall(r"[A-Za-z]+(?:'[A-Za-z]+)?", text)
    word_count = len(words)
    sentences = [s.strip() for s in re.split(r"[.!?]+", text) if s.strip()]
    sentence_count = max(len(sentences), 1) if word_count else 0

    if word_count == 0:
        return {
            "overall_score": 0,
            "estimated_level": "A1",
            "grammar_score": 0,
            "vocabulary_score": 0,
            "coherence_score": 0,
            "task_score": 0,
            "metrics": {"word_count": 0, "sentence_count": 0, "avg_sentence_length": 0, "lexical_diversity": 0},
            "corrections": [],
            "summary_vi": "Bạn chưa viết nội dung bài làm.",
            "improved_version": "",
            "engine": "local-nlp",
        }

    issues: List[dict] = []

    # 1. Common misspellings
    for m in re.finditer(r"\b([A-Za-z]+)\b", text):
        w_low = m.group(1).lower()
        if w_low in COMMON_TYPOS:
            issues.append(
                {
                    "original": m.group(1),
                    "suggestion": COMMON_TYPOS[w_low],
                    "explanation_vi": f"Lỗi chính tả phổ biến: '{m.group(1)}' nên sửa thành '{COMMON_TYPOS[w_low]}'.",
                }
            )

    # 2. Lowercase standalone "i"
    if re.search(r"(?<![A-Za-z])i(?![A-Za-z'])", text):
        issues.append(
            {
                "original": "i",
                "suggestion": "I",
                "explanation_vi": "Đại từ nhân xưng 'I' trong tiếng Anh luôn phải viết hoa.",
            }
        )

    # 3. Repeated consecutive words ("the the", "is is")
    for m in re.finditer(r"\b([A-Za-z]+)\s+\1\b", text, flags=re.IGNORECASE):
        issues.append(
            {
                "original": m.group(0),
                "suggestion": m.group(1),
                "explanation_vi": f"Bị lặp từ liên tiếp '{m.group(0)}'.",
            }
        )

    # 4. Article a/an mismatch heuristic
    for m in re.finditer(r"\b(a)\s+([aeiou][a-z]{2,})\b", text, flags=re.IGNORECASE):
        nxt = m.group(2).lower()
        if not nxt.startswith(("uni", "use", "eur", "one", "onc")):
            issues.append(
                {
                    "original": m.group(0),
                    "suggestion": f"an {m.group(2)}",
                    "explanation_vi": f"Trước nguyên âm '{m.group(2)}' nên dùng mạo từ 'an' thay vì 'a'.",
                }
            )
    for m in re.finditer(r"\b(an)\s+([bcdfgjklmnpqrstvwxyz][a-z]+)\b", text, flags=re.IGNORECASE):
        issues.append(
            {
                "original": m.group(0),
                "suggestion": f"a {m.group(2)}",
                "explanation_vi": f"Trước phụ âm '{m.group(2)}' nên dùng mạo từ 'a' thay vì 'an'.",
            }
        )

    # 5. Subject-verb common ESL patterns (he/she/it + don't / have / are)
    for m in re.finditer(r"\b(he|she|it)\s+(don't|do not|are|were|have)\b", text, flags=re.IGNORECASE):
        subj, verb = m.group(1), m.group(2).lower()
        fix_map = {"don't": "doesn't", "do not": "does not", "are": "is", "were": "was", "have": "has"}
        issues.append(
            {
                "original": m.group(0),
                "suggestion": f"{subj} {fix_map[verb]}",
                "explanation_vi": f"Chủ ngữ ngôi thứ 3 số ít '{subj}' cần chia động từ '{fix_map[verb]}'.",
            }
        )

    # 6. Sentence capitalization & terminal punctuation
    if text and text[-1] not in ".!?\"'":
        issues.append(
            {
                "original": text[-18:],
                "suggestion": f"{text[-18:]}.",
                "explanation_vi": "Câu cuối bài thiếu dấu kết câu (., ! hoặc ?).",
            }
        )

    # Deduplicate issues
    seen = set()
    unique_issues = []
    for item in issues:
        key = (item["original"].lower(), item["suggestion"].lower())
        if key not in seen:
            seen.add(key)
            unique_issues.append(item)

    # Vocabulary richness (Type-Token Ratio adjusted for length)
    lower_words = [w.lower() for w in words]
    unique_words = set(lower_words)
    ttr = len(unique_words) / max(word_count, 1)
    long_words = sum(1 for w in lower_words if len(w) >= 7)
    long_word_ratio = long_words / max(word_count, 1)

    # Coherence & linking words
    low_text = text.lower()
    linking_used = [lw for lw in LINKING_WORDS if re.search(rf"\b{re.escape(lw)}\b", low_text)]
    avg_sent_len = round(word_count / max(sentence_count, 1), 1)

    # Scores
    grammar_score = max(42, min(96, 92 - len(unique_issues) * 7))
    vocab_score = int(round(max(45, min(95, 52 + ttr * 35 + long_word_ratio * 55))))
    coherence_base = 60 + min(22, len(linking_used) * 7)
    if 10 <= avg_sent_len <= 24:
        coherence_base += 10
    elif avg_sent_len < 6:
        coherence_base -= 10
    coherence_score = max(45, min(95, coherence_base))

    # Task completion: word count + semantic relevance to prompt
    length_factor = min(1.0, word_count / max(min_words, 20))
    rel = relevance_similarity if relevance_similarity is not None else 0.65
    task_score = int(round(max(35, min(96, (0.55 * length_factor + 0.45 * min(1.0, rel * 1.35)) * 100))))

    overall = int(round(0.28 * grammar_score + 0.24 * vocab_score + 0.24 * coherence_score + 0.24 * task_score))

    if overall >= 85:
        level = "C1"
    elif overall >= 74:
        level = "B2"
    elif overall >= 60:
        level = "B1"
    elif overall >= 48:
        level = "A2"
    else:
        level = "A1"

    summary_parts = [f"Bài viết dài {word_count} từ ({sentence_count} câu, trung bình {avg_sent_len} từ/câu)."]
    if word_count < min_words:
        summary_parts.append(f"Cần viết thêm khoảng {min_words - word_count} từ để đạt yêu cầu tối thiểu ({min_words} từ).")
    if unique_issues:
        summary_parts.append(f"Phát hiện {len(unique_issues)} điểm ngữ pháp/chính tả nên chỉnh sửa.")
    else:
        summary_parts.append("Không phát hiện lỗi chính tả hoặc chia động từ cơ bản.")
    if not linking_used:
        summary_parts.append("Gợi ý: thêm từ nối như 'However', 'Moreover', 'For example', 'Therefore' để tăng điểm mạch lạc.")
    else:
        summary_parts.append(f"Đã sử dụng tốt từ nối: {', '.join(linking_used[:5])}.")

    return {
        "overall_score": overall,
        "estimated_level": level,
        "grammar_score": grammar_score,
        "vocabulary_score": vocab_score,
        "coherence_score": coherence_score,
        "task_score": task_score,
        "metrics": {
            "word_count": word_count,
            "sentence_count": sentence_count,
            "avg_sentence_length": avg_sent_len,
            "lexical_diversity": round(ttr, 2),
            "linking_words_used": linking_used,
            "prompt_relevance": round(rel, 3),
        },
        "corrections": unique_issues[:10],
        "summary_vi": " ".join(summary_parts),
        "improved_version": "",
        "engine": "local-nlp-semantic",
    }
