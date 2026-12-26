import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Check, ChevronRight, CirclePause, CirclePlay, RotateCcw, X } from 'lucide-react'
import { VolumeIcon as Volume2 } from './Icons'
import type { KanaCharacter } from '../data/kana'
import { isCorrectAnswer, isPossibleAnswerPrefix } from '../data/kana'
import { speakJapanese, stopPronunciation } from '../lib/audio'
import type { AnswerRecord, CharacterStats, KanoriSettings, Mode, SessionRecord } from '../lib/progress'

interface QuizSessionProps {
  mode: Mode
  characters: KanaCharacter[]
  stats: Record<string, CharacterStats>
  settings: KanoriSettings
  onSettingsChange: (settings: Partial<KanoriSettings>) => void
  onAnswer: (answer: AnswerRecord) => void
  onFinish: (session: SessionRecord) => void
  onReviewMistakes: (characterIds: string[]) => void
  onExit: () => void
}

const modeLabels: Record<Mode, string> = {
  learn: 'Learn', practice: 'Practice', test: 'Test', listening: 'Listening',
}

function makeId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function nextCharacter(characters: KanaCharacter[], stats: Record<string, CharacterStats>, previousId: string): KanaCharacter {
  const options = characters.length > 1 ? characters.filter((character) => character.id !== previousId) : characters
  const weighted = options.map((character) => {
    const record = stats[character.id]
    const attempts = (record?.correct ?? 0) + (record?.incorrect ?? 0)
    const errorRate = attempts ? (record?.incorrect ?? 0) / attempts : 0
    const weight = 1 + (record?.incorrect ?? 0) * 0.55 + errorRate * 2.5
    return { character, key: Math.random() ** (1 / weight) }
  })
  return weighted.sort((left, right) => right.key - left.key)[0].character
}

function getChoices(question: KanaCharacter, characters: KanaCharacter[]): KanaCharacter[] {
  const sameSystem = characters.filter((character) => character.system === question.system && character.id !== question.id)
  const otherCharacters = sameSystem.length >= 3
    ? sameSystem
    : [...sameSystem, ...characters.filter((character) => character.id !== question.id && !sameSystem.includes(character))]
  const distractors = [...otherCharacters].sort(() => Math.random() - 0.5).slice(0, 3)
  return [...distractors, question].sort(() => Math.random() - 0.5)
}

export default function QuizSession({
  mode, characters, stats, settings, onSettingsChange, onAnswer, onFinish, onReviewMistakes, onExit,
}: QuizSessionProps) {
  const [sessionId, setSessionId] = useState(makeId)
  const [question, setQuestion] = useState(() => nextCharacter(characters, stats, ''))
  const [choices, setChoices] = useState(() => getChoices(question, characters))
  const [input, setInput] = useState('')
  const [response, setResponse] = useState<{ correct: boolean; answer: string } | null>(null)
  const [paused, setPaused] = useState(false)
  const [finished, setFinished] = useState(false)
  const [count, setCount] = useState(0)
  const [correctCount, setCorrectCount] = useState(0)
  const [mistakes, setMistakes] = useState<Array<{ characterId: string; answer: string }>>([])
  const [notice, setNotice] = useState('')
  const focusRef = useRef<HTMLInputElement>(null)
  const advanceRef = useRef<number | null>(null)
  const countRef = useRef(0)
  const correctCountRef = useRef(0)
  const mistakesRef = useRef<Array<{ characterId: string; answer: string }>>([])
  const sessionIdRef = useRef(sessionId)
  const startedAtRef = useRef(new Date().toISOString())
  const sessionSavedRef = useRef(false)
  const limit = settings.sessionLength
  const isFinite = limit > 0
  const percent = isFinite ? Math.min(100, (count / limit) * 100) : (count % 25) * 4
  const canHear = mode !== 'test'

  useEffect(() => {
    if (paused || finished) return
    if (mode === 'listening' || mode === 'practice' || (mode === 'learn' && settings.autoPronounce)) {
      void speakJapanese(question.kana, settings.volume).then((played) => {
        if (!played) setNotice('Audio could not play automatically. Tap the speaker button to try again, and check your device volume.')
      })
    }
  }, [question.id, mode, settings.autoPronounce, settings.volume, paused, finished, question.kana])

  useEffect(() => {
    if (!paused && !finished && !response && mode !== 'listening' && settings.inputMethod === 'typed') {
      focusRef.current?.focus()
    }
  }, [question.id, paused, finished, response, mode, settings.inputMethod])

  function makeSessionRecord(): SessionRecord {
    return {
      id: sessionIdRef.current,
      mode,
      startedAt: startedAtRef.current,
      durationSeconds: Math.max(1, Math.round((Date.now() - new Date(startedAtRef.current).getTime()) / 1000)),
      total: countRef.current,
      correct: correctCountRef.current,
      incorrect: countRef.current - correctCountRef.current,
      mistakes: mistakesRef.current,
    }
  }

  function saveSession(): void {
    if (sessionSavedRef.current || countRef.current === 0) return
    sessionSavedRef.current = true
    onFinish(makeSessionRecord())
  }

  function finishSession(): void {
    if (finished) return
    stopPronunciation()
    setFinished(true)
    saveSession()
  }

  function exitSession(): void {
    saveSession()
    stopPronunciation()
    onExit()
  }

  useEffect(() => () => {
    if (advanceRef.current !== null) window.clearTimeout(advanceRef.current)
    stopPronunciation()
    saveSession()
  }, [])

  function advance(): void {
    if (isFinite && countRef.current >= limit) {
      finishSession()
      return
    }
    setQuestion((previous) => {
      const next = nextCharacter(characters, stats, previous.id)
      setChoices(getChoices(next, characters))
      return next
    })
    setInput('')
    setResponse(null)
  }

  function submit(answer: string): void {
    if (paused || finished || response || !answer.trim()) return
    const trimmed = answer.trim()
    const correct = isCorrectAnswer(question, trimmed)
      || (mode === 'listening' && trimmed === question.kana)
    const answerRecord: AnswerRecord = {
      characterId: question.id,
      correct,
      at: new Date().toISOString(),
      mode,
      sessionId,
    }
    setResponse({ correct, answer: trimmed })
    countRef.current += 1
    setCount((current) => current + 1)
    if (correct) {
      correctCountRef.current += 1
      setCorrectCount((current) => current + 1)
    } else {
      const mistake = { characterId: question.id, answer: trimmed }
      mistakesRef.current = [...mistakesRef.current, mistake]
      setMistakes((current) => [...current, mistake])
    }
    onAnswer(answerRecord)

    if (correct) {
      advanceRef.current = window.setTimeout(advance, 520)
    }
  }

  function restart(): void {
    if (advanceRef.current !== null) window.clearTimeout(advanceRef.current)
    saveSession()
    stopPronunciation()
    const first = nextCharacter(characters, stats, '')
    const newSessionId = makeId()
    const newStartedAt = new Date().toISOString()
    sessionIdRef.current = newSessionId
    startedAtRef.current = newStartedAt
    sessionSavedRef.current = false
    setSessionId(newSessionId)
    setQuestion(first)
    setChoices(getChoices(first, characters))
    setInput('')
    setResponse(null)
    setPaused(false)
    setFinished(false)
    countRef.current = 0
    correctCountRef.current = 0
    mistakesRef.current = []
    setCount(0)
    setCorrectCount(0)
    setMistakes([])
  }

  function handleTypedChange(value: string): void {
    setInput(value)
    if (settings.autoSubmit && isCorrectAnswer(question, value)) {
      submit(value)
    } else if (value.trim() && !isPossibleAnswerPrefix(question, value)) {
      submit(value)
    }
  }

  function playQuestion(): void {
    setNotice('')
    void speakJapanese(question.kana, settings.volume).then((played) => {
      if (!played) setNotice('Audio could not play. Check your browser audio permissions and device volume, then try again.')
    })
  }

  if (finished) {
    const accuracy = count ? Math.round((correctCount / count) * 100) : 0
    return (
      <section className="quiz-wrap results-view" aria-live="polite">
        <button className="back-link" type="button" onClick={onExit}><ArrowLeft size={17} /> Back to learning</button>
        <div className="results-heading">
          <span className="eyebrow">SESSION COMPLETE</span>
          <h1>One step further.</h1>
          <p>Your practice is saved on this device.</p>
        </div>
        <div className="result-score">
          <strong>{accuracy}%</strong>
          <span>accuracy</span>
        </div>
        <div className="result-stats">
          <div><strong>{count}</strong><span>answered</span></div>
          <div><strong>{correctCount}</strong><span>correct</span></div>
          <div><strong>{count - correctCount}</strong><span>to revisit</span></div>
        </div>
        {mistakes.length > 0 && (
          <div className="mistake-review">
            <h2>Worth another look</h2>
            <div className="mistake-list">
              {mistakes.map((mistake, index) => {
                const missed = characters.find((character) => character.id === mistake.characterId)
                return missed ? <div className="mistake-item" key={`${mistake.characterId}-${index}`}>
                  <span className="kana-small">{missed.kana}</span><span>{missed.romaji}</span>
                  <span className="muted">you entered {mistake.answer || '—'}</span>
                </div> : null
              })}
            </div>
          </div>
        )}
        <div className="result-actions">
          <button type="button" className="button button-primary" onClick={onExit}>Done</button>
          {mistakes.length > 0 && <button type="button" className="button button-quiet" onClick={() => onReviewMistakes([...new Set(mistakes.map((mistake) => mistake.characterId))])}>Practice missed characters</button>}
        </div>
      </section>
    )
  }

  return (
    <section className={`quiz-wrap quiz-${mode}`}>
      <div className="quiz-topbar">
        <button className="back-link" type="button" onClick={exitSession}><ArrowLeft size={17} /><span>Exit session</span></button>
        <div className="quiz-mode-label"><span className={`mode-dot dot-${mode}`} />{modeLabels[mode]}</div>
        <div className="quiz-top-actions">
          <span className="question-count">{count + 1}{isFinite ? ` / ${limit}` : ''}</span>
          <button type="button" className="icon-button" title="Restart session" aria-label="Restart session" onClick={restart}><RotateCcw size={17} /></button>
          <button type="button" className="icon-button" title={paused ? 'Resume session' : 'Pause session'} aria-label={paused ? 'Resume session' : 'Pause session'} onClick={() => setPaused((value) => { if (!value) stopPronunciation(); return !value })}>
            {paused ? <CirclePlay size={19} /> : <CirclePause size={19} />}
          </button>
        </div>
      </div>
      <div className="quiz-progress-track"><span style={{ width: `${percent}%` }} /></div>

      <div className={`quiz-card${paused ? ' is-paused' : ''}`}>
        {paused ? (
          <div className="paused-message"><span className="pause-mark"><CirclePause size={30} /></span><h2>Taking a moment?</h2><p>Your session is paused. Pick it up whenever you’re ready.</p><button className="button button-primary" type="button" onClick={() => setPaused(false)}><CirclePlay size={16} /> Resume</button></div>
        ) : (
          <>
            <div className="question-context">
              <span>{mode === 'listening' ? 'LISTEN & RECOGNISE' : `${question.system.toUpperCase()} · ${question.group.toUpperCase()}`}</span>
              {mode !== 'listening' && canHear && <button type="button" className="replay-button" aria-label="Play Japanese pronunciation" onClick={playQuestion}><Volume2 size={16} /> Listen</button>}
            </div>
            <div className={`character-stage${mode === 'listening' ? ' listening-stage' : ''}`}>
              {mode === 'listening' ? (
                <div className="sound-scene" aria-label="Audio question">
                  <span className="sound-ring ring-one" /><span className="sound-ring ring-two" />
                  <button type="button" className="sound-play" aria-label="Replay audio" onClick={playQuestion}><Volume2 size={26} /></button>
                </div>
              ) : <span className="question-kana" lang="ja">{question.kana}</span>}
              {mode === 'learn' && settings.showHints && <span className="visual-hint">{question.row.replace('-', ' ')} row · one sound, one character</span>}
              {mode === 'listening' && <span className="visual-hint">Which kana did you hear?</span>}
            </div>

            {!response ? (
              <div className="answer-area">
                {settings.inputMethod === 'choices' ? (
                  <div className={`choice-grid${mode === 'listening' ? ' kana-choices' : ''}`}>
                    {choices.map((choice) => {
                      const label = mode === 'listening' ? choice.kana : choice.romaji
                      return <button type="button" key={choice.id} className="choice-button" onClick={() => submit(label)}>{label}</button>
                    })}
                  </div>
                ) : (
                  <form className="answer-form" onSubmit={(event) => { event.preventDefault(); submit(input) }}>
                    <label className="sr-only" htmlFor="kana-answer">Type the romaji pronunciation</label>
                    <input
                      id="kana-answer"
                      ref={focusRef}
                      className="answer-input"
                      type="text"
                      value={input}
                      onChange={(event) => handleTypedChange(event.target.value)}
                      placeholder={mode === 'listening' ? 'Type romaji or kana' : 'Type the sound'}
                      autoComplete="off"
                      autoCapitalize="off"
                      spellCheck={false}
                      disabled={paused}
                    />
                    <button className="button button-primary answer-submit" type="submit"><span>Check</span><kbd>↵</kbd></button>
                  </form>
                )}
                {mode === 'learn' && <p className="answer-nudge">Listen for the sound, then write it in romaji.</p>}
                {mode === 'test' && <p className="answer-nudge">No hints this round. Trust what you know.</p>}
              </div>
            ) : (
              <div className={`answer-feedback ${response.correct ? 'feedback-correct' : 'feedback-wrong'}`} aria-live="polite">
                <div className="feedback-icon">{response.correct ? <Check size={18} /> : <X size={18} />}</div>
                <div className="feedback-copy">
                  <strong>{response.correct ? 'That’s it.' : `The answer is ${question.romaji}.`}</strong>
                  {!response.correct && <span>You entered “{response.answer}”</span>}
                </div>
                {!response.correct && <button className="button button-quiet feedback-next" type="button" onClick={advance}>Next <ChevronRight size={16} /></button>}
              </div>
            )}
          </>
        )}
      </div>

      <div className="quiz-controls">
        <div className="live-score"><span className="score-correct"><Check size={14} /> {correctCount}</span><span className="score-wrong"><X size={14} /> {count - correctCount}</span></div>
        <div className="session-toggles">
          {mode === 'learn' && <label className="mini-toggle"><input type="checkbox" checked={settings.autoPronounce} onChange={(event) => onSettingsChange({ autoPronounce: event.target.checked })} /><span>Speak automatically</span></label>}
          {mode !== 'test' && <label className="mini-toggle"><input type="checkbox" checked={settings.autoSubmit} onChange={(event) => onSettingsChange({ autoSubmit: event.target.checked })} /><span>Auto-check</span></label>}
        </div>
        {isFinite && count >= limit && <button type="button" className="button button-primary" onClick={finishSession}>See results <ChevronRight size={16} /></button>}
        {!isFinite && count > 0 && <button type="button" className="button button-quiet" onClick={finishSession}>Finish session</button>}
      </div>
      {notice && <p className="audio-notice" role="status">{notice}</p>}
    </section>
  )
}
