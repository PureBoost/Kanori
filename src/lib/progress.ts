export type Mode = 'learn' | 'practice' | 'test' | 'listening'
export type Mastery = 'not-started' | 'learning' | 'practising' | 'familiar' | 'mastered'

export interface CharacterStats {
  correct: number
  incorrect: number
  successfulSessions: number
  lastCorrectSessionId: string | null
  lastSeen: string | null
}

export interface AnswerRecord {
  characterId: string
  correct: boolean
  at: string
  mode: Mode
  sessionId: string
}

export interface SessionRecord {
  id: string
  mode: Mode
  startedAt: string
  durationSeconds: number
  total: number
  correct: number
  incorrect: number
  mistakes: Array<{ characterId: string; answer: string }>
}

export interface KanoriSettings {
  theme: 'light' | 'dark'
  volume: number
  autoSubmit: boolean
  autoPronounce: boolean
  showHints: boolean
  inputMethod: 'typed' | 'choices'
  feedbackAudio: boolean
  sessionLength: number
}

export interface ProgressData {
  version: 1
  characters: Record<string, CharacterStats>
  sessions: SessionRecord[]
  answers: AnswerRecord[]
  settings: KanoriSettings
  totals: { answered: number; correct: number }
  dailyHistory: Record<string, { answered: number; correct: number; seconds: number }>
}

const STORAGE_KEY = 'kanori-progress-v1'

export const DEFAULT_SETTINGS: KanoriSettings = {
  theme: 'dark',
  volume: 0.5,
  autoSubmit: true,
  autoPronounce: true,
  showHints: true,
  inputMethod: 'typed',
  feedbackAudio: true,
  sessionLength: 25,
}

export function emptyProgress(): ProgressData {
  return {
    version: 1,
    characters: {},
    sessions: [],
    answers: [],
    settings: { ...DEFAULT_SETTINGS },
    totals: { answered: 0, correct: 0 },
    dailyHistory: {},
  }
}

export function loadProgress(): ProgressData {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) return emptyProgress()
    const parsed: unknown = JSON.parse(stored)
    if (!isProgressData(parsed)) return emptyProgress()
    const totals = parsed.totals ?? {
      answered: parsed.answers.length,
      correct: parsed.answers.filter((answer) => answer.correct).length,
    }
    return {
      ...parsed,
      totals,
      dailyHistory: parsed.dailyHistory ?? buildDailyHistory(parsed.answers, parsed.sessions),
      settings: { ...DEFAULT_SETTINGS, ...parsed.settings },
      answers: parsed.answers.slice(-5000),
      sessions: parsed.sessions.slice(-100),
    }
  } catch {
    return emptyProgress()
  }
}

export function saveProgress(progress: ProgressData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress))
  } catch {
    // Keep the current session usable when browser storage is unavailable or full.
  }
}

export function recordAnswer(
  progress: ProgressData,
  characterId: string,
  correct: boolean,
  mode: Mode,
  sessionId: string,
): ProgressData {
  const at = new Date().toISOString()
  const prior = progress.characters[characterId] ?? {
    correct: 0,
    incorrect: 0,
    successfulSessions: 0,
    lastCorrectSessionId: null,
    lastSeen: null,
  }
  const newSuccessfulSession = correct && prior.lastCorrectSessionId !== sessionId
  const day = at.slice(0, 10)
  const dayStats = progress.dailyHistory[day] ?? { answered: 0, correct: 0, seconds: 0 }
  const next: ProgressData = {
    ...progress,
    characters: {
      ...progress.characters,
      [characterId]: {
        correct: prior.correct + Number(correct),
        incorrect: prior.incorrect + Number(!correct),
        successfulSessions: prior.successfulSessions + Number(newSuccessfulSession),
        lastCorrectSessionId: correct ? sessionId : prior.lastCorrectSessionId,
        lastSeen: at,
      },
    },
    answers: [...progress.answers, { characterId, correct, at, mode, sessionId }].slice(-5000),
    totals: {
      answered: progress.totals.answered + 1,
      correct: progress.totals.correct + Number(correct),
    },
    dailyHistory: {
      ...progress.dailyHistory,
      [day]: { ...dayStats, answered: dayStats.answered + 1, correct: dayStats.correct + Number(correct) },
    },
  }
  saveProgress(next)
  return next
}

export function appendSession(progress: ProgressData, session: SessionRecord): ProgressData {
  const day = session.startedAt.slice(0, 10)
  const dayStats = progress.dailyHistory[day] ?? { answered: 0, correct: 0, seconds: 0 }
  const next = {
    ...progress,
    sessions: [...progress.sessions, session].slice(-100),
    dailyHistory: { ...progress.dailyHistory, [day]: { ...dayStats, seconds: dayStats.seconds + session.durationSeconds } },
  }
  saveProgress(next)
  return next
}

export function getMastery(stats?: CharacterStats): Mastery {
  if (!stats || stats.correct + stats.incorrect === 0) return 'not-started'
  const total = stats.correct + stats.incorrect
  const accuracy = stats.correct / total
  if (stats.successfulSessions >= 3 && stats.correct >= 5 && accuracy >= 0.9) return 'mastered'
  if (stats.correct >= 3 && accuracy >= 0.75) return 'familiar'
  if (accuracy < 0.65 && total >= 2) return 'practising'
  return 'learning'
}

export function getStreak(progress: ProgressData): number {
  const practiceDays = new Set(Object.keys(progress.dailyHistory).filter((day) => progress.dailyHistory[day].answered > 0))
  let streak = 0
  const day = new Date()
  if (!practiceDays.has(day.toISOString().slice(0, 10))) day.setDate(day.getDate() - 1)
  while (practiceDays.has(day.toISOString().slice(0, 10))) {
    streak += 1
    day.setDate(day.getDate() - 1)
  }
  return streak
}

export function exportProgress(progress: ProgressData): string {
  return JSON.stringify({ ...progress, exportedAt: new Date().toISOString() }, null, 2)
}

export function parseProgressImport(value: string): ProgressData {
  const parsed: unknown = JSON.parse(value)
  if (!isProgressData(parsed)) throw new Error('This file is not a valid Kanori progress export.')
  const totals = parsed.totals ?? {
    answered: parsed.answers.length,
    correct: parsed.answers.filter((answer) => answer.correct).length,
  }
  return {
    ...parsed,
    totals,
    dailyHistory: parsed.dailyHistory ?? buildDailyHistory(parsed.answers, parsed.sessions),
    settings: { ...DEFAULT_SETTINGS, ...parsed.settings },
    answers: parsed.answers.slice(-5000),
    sessions: parsed.sessions.slice(-100),
  }
}

function isProgressData(value: unknown): value is ProgressData {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Partial<ProgressData>
  return candidate.version === 1
    && Boolean(candidate.characters && typeof candidate.characters === 'object')
    && Array.isArray(candidate.sessions)
    && Array.isArray(candidate.answers)
    && Boolean(candidate.settings && typeof candidate.settings === 'object')
}

function buildDailyHistory(
  answers: AnswerRecord[],
  sessions: SessionRecord[],
): ProgressData['dailyHistory'] {
  const history: ProgressData['dailyHistory'] = {}
  for (const answer of answers) {
    const day = answer.at.slice(0, 10)
    const stats = history[day] ?? { answered: 0, correct: 0, seconds: 0 }
    history[day] = { ...stats, answered: stats.answered + 1, correct: stats.correct + Number(answer.correct) }
  }
  for (const session of sessions) {
    const day = session.startedAt.slice(0, 10)
    const stats = history[day] ?? { answered: 0, correct: 0, seconds: 0 }
    history[day] = { ...stats, seconds: stats.seconds + session.durationSeconds }
  }
  return history
}
