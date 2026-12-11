export type LiveWordStatus = 'empty' | 'typing' | 'correct' | 'typo' | 'wrong';

export interface SingleWordCheckResult {
  status: LiveWordStatus;
  similarity: number;
  messageVi: string;
  progressiveHint: string;
}

export interface FullSentenceWordItem {
  key: string;
  typed: string;
  expected: string;
  status: LiveWordStatus | 'extra' | 'skipped';
  isLeadIn?: boolean;
  similarity: number;
  hint: string;
}

export interface FullSentenceLiveResult {
  items: FullSentenceWordItem[];
  correctCount: number;
  skippedLeadInCount: number;
  totalTargetWords: number;
  nextHintWord: string | null;
  nextWordIndex: number;
  lastWordExactMatch: boolean;
}

const LEAD_IN_SINGLE_WORDS = new Set([
  'first', 'firstly', 'second', 'secondly', 'third', 'thirdly', 'fourth', 'fourthly',
  'next', 'then', 'finally', 'lastly', 'well', 'so', 'now', 'okay', 'ok', 'right',
  'actually', 'basically', 'honestly', 'anyway', 'anyways', 'meanwhile', 'however',
  'moreover', 'furthermore', 'therefore', 'besides', 'also', 'additionally', 'otherwise',
  'instead', 'indeed', 'please', 'oh', 'um', 'uh', 'ah', 'hey', 'hello', 'hi',
  'yes', 'yeah', 'yep', 'nope', 'sure', 'alright', 'listen', 'look',
]);

const ALWAYS_LEAD_IN_SINGLE = new Set([
  'please', 'also', 'however', 'moreover', 'furthermore', 'therefore',
  'finally', 'firstly', 'secondly', 'thirdly', 'actually', 'basically',
  'meanwhile', 'um', 'uh', 'oh',
]);

const LEAD_IN_PHRASES: string[][] = [
  ['first', 'of', 'all'],
  ['to', 'begin', 'with'],
  ['to', 'start', 'with'],
  ['by', 'the', 'way'],
  ['on', 'the', 'other', 'hand'],
  ['as', 'a', 'result'],
  ['in', 'addition', 'to'],
  ['in', 'addition'],
  ['for', 'example'],
  ['for', 'instance'],
  ['in', 'fact'],
  ['of', 'course'],
  ['you', 'know'],
  ['i', 'mean'],
  ['in', 'conclusion'],
  ['in', 'summary'],
  ['all', 'right'],
  ['good', 'morning'],
  ['good', 'afternoon'],
  ['good', 'evening'],
  ['excuse', 'me'],
  ['thank', 'you'],
  ['after', 'that'],
  ['let', 'us', 'see'],
  ['number', 'one'],
  ['number', 'two'],
  ['number', 'three'],
  ['number', 'four'],
  ['number', 'five'],
  ['question', 'one'],
  ['question', 'two'],
  ['question', 'three'],
  ['part', 'one'],
  ['part', 'two'],
  ['part', 'three'],
  ['part', 'four'],
];

export function normalizeWord(word: string): string {
  return (word || '')
    .trim()
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/^[^a-z0-9']+|[^a-z0-9']+$/g, '');
}

function stripApostrophe(word: string): string {
  return normalizeWord(word).replace(/'/g, '');
}

export function detectLeadInTokenIndices(rawTokens: string[]): Set<number> {
  const norms = rawTokens.map((t) => normalizeWord(t));
  const leadSet = new Set<number>();
  const n = rawTokens.length;

  // 1. Multi-word lead-in phrases
  for (const phrase of LEAD_IN_PHRASES) {
    const plen = phrase.length;
    for (let i = 0; i <= n - plen; i++) {
      let match = true;
      for (let k = 0; k < plen; k++) {
        if (norms[i + k] !== phrase[k]) {
          match = false;
          break;
        }
      }
      if (match) {
        for (let k = i; k < i + plen; k++) leadSet.add(k);
      }
    }
  }

  // 2. Numbering cues ("1.", "2)", "Number 1") & single-word discourse markers
  for (let i = 0; i < n; i++) {
    const raw = (rawTokens[i] || '').trim();
    const w = norms[i];
    if (!w) continue;

    if (i <= 1 && /^\d+[.):]?$/.test(raw)) {
      leadSet.add(i);
      continue;
    }

    if (
      (w === 'number' || w === 'question' || w === 'part' || w === 'task' || w === 'section') &&
      i + 1 < n &&
      /^\d+[.):]?$/.test((rawTokens[i + 1] || '').trim())
    ) {
      leadSet.add(i);
      leadSet.add(i + 1);
      continue;
    }

    const hasPausePunct = /[,:;.]$/.test(raw);
    const atStart = i <= 2 || (i > 0 && leadSet.has(i - 1));
    if (LEAD_IN_SINGLE_WORDS.has(w) && (atStart || hasPausePunct || ALWAYS_LEAD_IN_SINGLE.has(w))) {
      leadSet.add(i);
    }
  }

  return leadSet;
}

export function levenshteinSimilarity(a: string, b: string): number {
  if (!a && !b) return 100;
  if (!a || !b) return 0;
  if (a === b) return 100;

  const m = a.length;
  const n = b.length;
  const dp: number[] = Array.from({ length: n + 1 }, (_, j) => j);

  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }

  const dist = dp[n];
  const maxLen = Math.max(m, n);
  return Math.round(((maxLen - dist) / maxLen) * 100);
}

export function buildProgressiveHint(expected: string, userInput = ''): string {
  const cleanExp = (expected || '').trim();
  if (!cleanExp) return '';
  if (cleanExp.length <= 2) return `${cleanExp[0]}_`;

  const expLow = cleanExp.toLowerCase();
  const usrLow = (userInput || '').trim().toLowerCase();
  let matchedPrefix = 0;
  while (
    matchedPrefix < expLow.length &&
    matchedPrefix < usrLow.length &&
    expLow[matchedPrefix] === usrLow[matchedPrefix]
  ) {
    matchedPrefix++;
  }
  const revealCount = Math.min(cleanExp.length - 1, Math.max(1, matchedPrefix + 1));
  return cleanExp.slice(0, revealCount) + '_'.repeat(Math.max(1, cleanExp.length - revealCount));
}

export function checkSingleBlankWord(
  userInput: string,
  expectedWord: string,
  committed = false
): SingleWordCheckResult {
  const usr = normalizeWord(userInput);
  const exp = normalizeWord(expectedWord);
  const hint = buildProgressiveHint(expectedWord, userInput);

  if (!usr) {
    return { status: 'empty', similarity: 0, messageVi: '', progressiveHint: hint };
  }

  if (usr === exp || (exp.includes("'") && stripApostrophe(usr) === stripApostrophe(exp))) {
    return {
      status: 'correct',
      similarity: 100,
      messageVi: `Chính xác! "${expectedWord}"`,
      progressiveHint: expectedWord,
    };
  }

  const sim = levenshteinSimilarity(usr, exp);

  if (!committed) {
    if (exp.startsWith(usr) || (exp.includes("'") && stripApostrophe(exp).startsWith(stripApostrophe(usr)))) {
      return {
        status: 'typing',
        similarity: sim,
        messageVi: 'Đang gõ đúng hướng...',
        progressiveHint: hint,
      };
    }

    if (sim >= 78 && usr.length >= Math.max(3, exp.length - 1)) {
      return {
        status: 'typo',
        similarity: sim,
        messageVi: `Gần đúng (${sim}%) — kiểm tra lại chính tả! Gợi ý: ${hint}`,
        progressiveHint: hint,
      };
    }

    return {
      status: 'wrong',
      similarity: sim,
      messageVi: `Sai ký tự — gợi ý: ${hint}`,
      progressiveHint: hint,
    };
  }

  if (sim >= 78) {
    return {
      status: 'typo',
      similarity: sim,
      messageVi: `Gần đúng (${sim}%) — kiểm tra lại chính tả! Gợi ý: ${hint}`,
      progressiveHint: hint,
    };
  }

  return {
    status: 'wrong',
    similarity: sim,
    messageVi: `Chưa đúng — gợi ý: ${hint}`,
    progressiveHint: hint,
  };
}

export function checkFullSentenceLive(
  userText: string,
  referenceText: string,
  skipLeadIn = true
): FullSentenceLiveResult {
  const rawTargets = (referenceText || '').split(/\s+/).filter(Boolean);
  const leadSet = detectLeadInTokenIndices(rawTargets);

  const targetTokens = rawTargets
    .map((raw, idx) => ({ raw, norm: normalizeWord(raw), isLeadIn: leadSet.has(idx) }))
    .filter((t) => t.norm.length > 0);

  const hasTrailingSpace = /\s$/.test(userText || '');
  const rawTyped = (userText || '').trim().split(/\s+/).filter(Boolean);

  const items: FullSentenceWordItem[] = [];
  let tCursor = 0;
  let correctCount = 0;
  let skippedLeadInCount = 0;
  let lastWordExactMatch = false;

  for (let i = 0; i < rawTyped.length; i++) {
    const typedRaw = rawTyped[i];
    const typedNorm = normalizeWord(typedRaw);
    const isLast = i === rawTyped.length - 1;
    const committed = !isLast || hasTrailingSpace;

    // If skipLeadIn is ON and current target is a lead-in word that doesn't match what user is typing,
    // gracefully skip consecutive lead-in tokens so user can jump straight to main content words!
    if (skipLeadIn) {
      while (tCursor < targetTokens.length && targetTokens[tCursor].isLeadIn) {
        const leadTarget = targetTokens[tCursor];
        const checkOnLead = checkSingleBlankWord(typedRaw, leadTarget.raw, committed);
        // Keep matching if user actually chose to type this lead-in word
        if (checkOnLead.status === 'correct' || checkOnLead.status === 'typing') {
          break;
        }
        // Only skip lead-in if there is a later non-lead-in target token
        const hasLaterContent = targetTokens.slice(tCursor + 1).some((t) => !t.isLeadIn);
        if (!hasLaterContent) break;

        items.push({
          key: `skip-${tCursor}-${i}`,
          typed: '',
          expected: leadTarget.raw,
          status: 'skipped',
          isLeadIn: true,
          similarity: 100,
          hint: '',
        });
        skippedLeadInCount += 1;
        tCursor += 1;
      }
    }

    if (tCursor >= targetTokens.length) {
      items.push({
        key: `extra-${i}`,
        typed: typedRaw,
        expected: '',
        status: 'extra',
        similarity: 0,
        hint: '',
      });
      continue;
    }

    let target = targetTokens[tCursor];
    const curCheck = checkSingleBlankWord(typedRaw, target.raw, committed);

    if (
      committed &&
      curCheck.status === 'wrong' &&
      tCursor + 1 < targetTokens.length &&
      normalizeWord(targetTokens[tCursor + 1].raw) === typedNorm
    ) {
      tCursor += 1;
      target = targetTokens[tCursor];
    }

    const finalCheck = checkSingleBlankWord(typedRaw, target.raw, committed);
    if (finalCheck.status === 'correct') {
      correctCount += 1;
      if (isLast && !hasTrailingSpace) {
        lastWordExactMatch = true;
      }
    }

    items.push({
      key: `word-${i}-${tCursor}`,
      typed: typedRaw,
      expected: target.raw,
      status: finalCheck.status,
      isLeadIn: target.isLeadIn,
      similarity: finalCheck.similarity,
      hint: finalCheck.progressiveHint,
    });

    if (committed || finalCheck.status === 'correct') {
      tCursor += 1;
    }
  }

  // Find next non-lead-in word (when skipLeadIn is ON) for hints
  let hintIdx = tCursor;
  if (skipLeadIn) {
    while (hintIdx < targetTokens.length && targetTokens[hintIdx].isLeadIn) {
      hintIdx += 1;
    }
  }
  const nextTarget = hintIdx < targetTokens.length ? targetTokens[hintIdx] : null;
  const remainingLeadIns = skipLeadIn
    ? targetTokens.slice(tCursor).filter((t) => t.isLeadIn).length
    : 0;
  const effectiveTotal = Math.max(1, targetTokens.length - skippedLeadInCount - remainingLeadIns);

  return {
    items,
    correctCount,
    skippedLeadInCount,
    totalTargetWords: effectiveTotal,
    nextHintWord: nextTarget ? nextTarget.raw : null,
    nextWordIndex: hintIdx,
    lastWordExactMatch,
  };
}
