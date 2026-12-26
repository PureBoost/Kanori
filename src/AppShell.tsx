import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowUpRight, AudioLines, BookOpen, ChevronDown, ChevronRight, Download,
  ArrowLeft, Keyboard, Moon, Sparkles, Sun, Trash2, Upload,
} from 'lucide-react'
import { IconBook2, IconDots } from '@tabler/icons-react'
import QuizSession from './components/QuizSession'
import { AboutIcon as CircleHelp, HomeIcon as House, InfoIcon as Info, ListeningIcon as Headphones, PracticeIcon, ProgressIcon, ReferenceIcon, SettingsIcon, StreakIcon as Flame, TestIcon as Target, VolumeIcon as Volume2 } from './components/Icons'
import { KANA, ROW_LABELS, type KanaSystem, type KanaGroup } from './data/kana'
import { speakJapanese } from './lib/audio'
import { LEARNING_CATEGORIES, type LearningCategoryId } from './data/learning'
import {
  appendSession, emptyProgress, exportProgress, getMastery,
  getStreak, loadProgress, parseProgressImport, recordAnswer,
  saveProgress, type AnswerRecord, type KanoriSettings, type Mode, type ProgressData,
} from './lib/progress'
import './App.css'

type View = 'home' | 'learn' | 'more' | LearningCategoryId | 'practice' | 'test' | 'listening' | 'reference' | 'progress' | 'settings' | 'about'

const kanaNavigation: Array<{ id: View; label: string; description: string; icon: typeof House }> = [
  { id: 'practice', label: 'Practice', description: 'Build your kana recognition.', icon: PracticeIcon },
  { id: 'test', label: 'Test', description: 'See what you remember independently.', icon: Target },
  { id: 'listening', label: 'Listening', description: 'Recognise kana by sound.', icon: Headphones },
  { id: 'reference', label: 'Kana reference', description: 'Explore every kana and its sound.', icon: ReferenceIcon },
]

const viewTitles: Record<View, string> = {
  home: 'Your study space', learn: 'Learn', more: 'More', kana: 'Kana', numbers: 'Numbers', vocabulary: 'Vocabulary', kanji: 'Kanji', grammar: 'Grammar', reading: 'Reading', 'japanese-listening': 'Listening', practice: 'Practice', test: 'Test',
  listening: 'Listening', reference: 'Kana reference', progress: 'Your progress',
  settings: 'Settings', about: 'About Kanori',
}

function viewFromHash(): View {
  const hash = window.location.hash.slice(1).replace(/^\//, '')
  return Object.prototype.hasOwnProperty.call(viewTitles, hash) ? hash as View : 'home'
}

function isKanaView(view: View): boolean {
  return view === 'kana' || kanaNavigation.some((item) => item.id === view)
}

function safeSelection(): string[] {
  try {
    const stored = localStorage.getItem('kanori-selection-v1')
    if (stored) {
      const parsed: unknown = JSON.parse(stored)
      if (Array.isArray(parsed) && parsed.every((id) => typeof id === 'string')) return parsed
    }
  } catch { /* use the beginner default */ }
  return KANA.filter((character) => character.system === 'hiragana' && character.row === 'vowels').map((character) => character.id)
}

function getModeTitle(mode: Mode): string {
  return mode === 'learn' ? 'Learn mode' : mode === 'practice' ? 'Practice mode' : mode === 'test' ? 'Test mode' : 'Listening mode'
}

function CharacterPicker({ selectedIds, onChange, onOpenReference }: { selectedIds: string[]; onChange: (ids: string[]) => void; onOpenReference: (system: KanaSystem) => void }) {
  const selected = new Set(selectedIds)
  const groupTitles: Array<{ group: KanaGroup; title: string }> = [
    { group: 'basic', title: 'Basic kana' },
    { group: 'dakuten', title: 'Dakuten' },
    { group: 'handakuten', title: 'Handakuten' },
    { group: 'combination', title: 'Yōon combinations' },
  ]

  function toggleIds(ids: string[]): void {
    const allSelected = ids.every((id) => selected.has(id))
    onChange(allSelected ? selectedIds.filter((id) => !ids.includes(id)) : [...new Set([...selectedIds, ...ids])])
  }

  function toggleSystem(system: KanaSystem): void {
    const ids = KANA.filter((character) => character.system === system).map((character) => character.id)
    toggleIds(ids)
  }

  return (
    <div className="character-picker">
      <div className="picker-heading">
        <div><span className="eyebrow">BUILD YOUR SET</span><h2>Choose what to study</h2></div>
        <span className="selection-count">{selectedIds.length} selected</span>
      </div>
      <div className="picker-systems">
        {(['hiragana', 'katakana'] as KanaSystem[]).map((system) => {
          const systemCharacters = KANA.filter((character) => character.system === system)
          const rowKeys = [...new Set(systemCharacters.map((character) => character.row))]
          const groups = groupTitles.map(({ group, title }) => {
            const groupCharacters = systemCharacters.filter((character) => character.group === group)
            const rows = rowKeys.filter((row) => groupCharacters.some((character) => character.row === row))
            return { group, title, characters: groupCharacters, rows }
          }).filter((group) => group.characters.length)
          return (
            <section className="picker-system" key={system}>
              <div className="picker-system-title">
                <div className="picker-system-name"><h3>{system === 'hiragana' ? 'ひらがな' : 'カタカナ'} <span>{system}</span></h3><button type="button" className="picker-reference-button" aria-label={`Open ${system} reference`} title={`Open ${system} reference`} onClick={() => onOpenReference(system)}><Info size={16} aria-hidden="true" /></button></div>
                <button className="text-button" type="button" onClick={() => toggleSystem(system)}>
                  {systemCharacters.every((character) => selected.has(character.id)) ? 'Clear all' : 'Select all'}
                </button>
              </div>
              {groups.map((group) => (
                <div className="picker-group" key={group.group}>
                  <div className="picker-group-heading">
                    <span>{group.title}</span>
                    <button className="text-button" type="button" onClick={() => toggleIds(group.characters.map((character) => character.id))}>
                      {group.characters.every((character) => selected.has(character.id)) ? 'Clear' : 'All'}
                    </button>
                  </div>
                  <div className="row-chip-grid">
                    {group.rows.map((row) => {
                      const rowItems = group.characters.filter((character) => character.row === row)
                      const checked = rowItems.every((character) => selected.has(character.id))
                      return (
                        <label className={`row-chip${checked ? ' is-selected' : ''}`} key={row}>
                          <input type="checkbox" checked={checked} onChange={() => toggleIds(rowItems.map((character) => character.id))} />
                          <span>{ROW_LABELS[row] ?? row}</span><small>{rowItems.length}</small>
                        </label>
                      )
                    })}
                  </div>
                </div>
              ))}
            </section>
          )
        })}
      </div>
    </div>
  )
}

function AppShell() {
  const [progress, setProgress] = useState<ProgressData>(loadProgress)
  const [view, setView] = useState<View>(viewFromHash)
  const [kanaExpanded, setKanaExpanded] = useState(true)
  const [activeMode, setActiveMode] = useState<Mode | null>(null)
  const [selectedIds, setSelectedIds] = useState<string[]>(safeSelection)
  const [referenceSystem, setReferenceSystem] = useState<KanaSystem>('hiragana')
  const [referenceGroup, setReferenceGroup] = useState<'all' | KanaGroup>('all')
  const importRef = useRef<HTMLInputElement>(null)
  const streak = getStreak(progress)
  const answeredCount = progress.totals.answered
  const chosenCharacters = useMemo(() => KANA.filter((character) => selectedIds.includes(character.id)), [selectedIds])
  const modeCharacters = activeMode && view === 'practice' && answeredCount > 0
    ? [...chosenCharacters].sort((a, b) => {
      const aStats = progress.characters[a.id]
      const bStats = progress.characters[b.id]
      const aRate = aStats ? aStats.incorrect / Math.max(1, aStats.correct + aStats.incorrect) : 0
      const bRate = bStats ? bStats.incorrect / Math.max(1, bStats.correct + bStats.incorrect) : 0
      return bRate - aRate
    })
    : chosenCharacters

  useEffect(() => {
    document.documentElement.dataset.theme = progress.settings.theme
  }, [progress.settings.theme])

  useEffect(() => {
    const onHashChange = () => { const next = viewFromHash(); setActiveMode(null); setView(next); setKanaExpanded(isKanaView(next)) }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    try { localStorage.setItem('kanori-selection-v1', JSON.stringify(selectedIds)) } catch { /* selection remains in memory */ }
  }, [selectedIds])

  function updateSettings(patch: Partial<KanoriSettings>): void {
    setProgress((current) => {
      const next = { ...current, settings: { ...current.settings, ...patch } }
      saveProgress(next)
      return next
    })
  }

  function changeSelection(ids: string[]): void {
    setSelectedIds(ids)
  }

  function start(mode: Mode, ids = selectedIds): void {
    if (!ids.length) return
    setSelectedIds(ids)
    setActiveMode(mode)
  }

  function navigate(next: View): void {
    setActiveMode(null)
    setView(next)
    if (!isKanaView(next)) setKanaExpanded(false)
    const hash = next === 'home' ? '' : `#/${next}`
    if (window.location.hash !== hash) window.history.pushState(null, '', `${window.location.pathname}${window.location.search}${hash}`)
    window.scrollTo(0, 0)
  }

  useEffect(() => {
    const onPopState = () => { const next = viewFromHash(); setActiveMode(null); setView(next); setKanaExpanded(isKanaView(next)) }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  function openReference(system: KanaSystem): void {
    setReferenceSystem(system)
    setReferenceGroup('all')
    navigate('reference')
  }

  function onAnswer(answer: AnswerRecord): void {
    setProgress((current) => recordAnswer(current, answer.characterId, answer.correct, answer.mode, answer.sessionId))
  }

  function onFinish(session: Parameters<typeof appendSession>[1]): void {
    setProgress((current) => appendSession(current, session))
  }

  function updateMasterySystem(system: KanaSystem): void {
    setReferenceSystem(system)
  }

  function saveExport(): void {
    const blob = new Blob([exportProgress(progress)], { type: 'application/json' })
    const address = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = address
    anchor.download = `kanori-progress-${new Date().toISOString().slice(0, 10)}.json`
    anchor.click()
    URL.revokeObjectURL(address)
  }

  async function importData(file?: File): Promise<void> {
    if (!file) return
    try {
      const imported = parseProgressImport(await file.text())
      setProgress(imported)
      saveProgress(imported)
      window.alert('Your Kanori progress has been imported.')
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'That file could not be imported.')
    } finally {
      if (importRef.current) importRef.current.value = ''
    }
  }

  function resetProgress(): void {
    if (!window.confirm('Reset all learning history and settings on this device? This cannot be undone.')) return
    const fresh = emptyProgress()
    setProgress(fresh)
    saveProgress(fresh)
  }

  const isQuiz = Boolean(activeMode)

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <button type="button" className="brand-lockup" onClick={() => navigate('home')} aria-label="Kanori home">
          <img src={`${import.meta.env.BASE_URL}assets/KanoriLogo.png`} alt="" className="brand-mark" />
          <span className="brand-name">kanori<span className="brand-dot">.</span><small>YOUR JOURNEY INTO JAPANESE</small></span>
        </button>
        <nav className="main-nav" aria-label="Main navigation">
          <button type="button" className={`nav-item${view === 'home' ? ' nav-active' : ''}`} onClick={() => navigate('home')}><House size={18} /><span>Home</span></button>
          <div className="sidebar-label sidebar-learning-label">LEARNING</div>
          {LEARNING_CATEGORIES.map(({ id, label, icon: Icon, available }) => <div key={id}>
            <div className="category-nav-row"><button type="button" className={`nav-item category-nav-button${view === id ? ' nav-active' : ''}`} onClick={() => { if (id === 'kana') setKanaExpanded(true); navigate(id) }}><Icon size={18} /><span>{label}</span>{!available && <small className="nav-soon">Soon</small>}</button>{id === 'kana' && <button type="button" className="category-expand" aria-label={kanaExpanded ? 'Collapse Kana pages' : 'Expand Kana pages'} aria-expanded={kanaExpanded} onClick={() => setKanaExpanded(!kanaExpanded)}><ChevronDown size={15} className={kanaExpanded ? '' : 'chevron-closed'} /></button>}</div>
            {id === 'kana' && kanaExpanded && <div className="kana-subnav">{kanaNavigation.map(({ id: subId, label: subLabel }) => <button key={subId} type="button" className={`kana-subnav-item${view === subId ? ' kana-subnav-active' : ''}`} onClick={() => navigate(subId)}>{subLabel}</button>)}</div>}
          </div>)}
          <div className="sidebar-separator" />
          <button type="button" className={`nav-item${view === 'progress' ? ' nav-active' : ''}`} onClick={() => navigate('progress')}><ProgressIcon size={18} /><span>Your progress</span></button>
          <button type="button" className={`nav-item${view === 'settings' ? ' nav-active' : ''}`} onClick={() => navigate('settings')}><SettingsIcon size={18} /><span>Settings</span></button>
          <button type="button" className={`nav-item${view === 'about' ? ' nav-active' : ''}`} onClick={() => navigate('about')}>
            <CircleHelp size={18} strokeWidth={1.8} /><span>About</span>
          </button>
        </nav>
        <div className="sidebar-bottom">
          <div className="local-note"><span className="local-indicator" /><span>Your learning stays on this device.</span></div>
          <button type="button" className="theme-toggle" onClick={() => updateSettings({ theme: progress.settings.theme === 'light' ? 'dark' : 'light' })}>
            {progress.settings.theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
            <span>{progress.settings.theme === 'light' ? 'Dark appearance' : 'Light appearance'}</span>
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="page-topline">
          <div className="mobile-brand"><img src={`${import.meta.env.BASE_URL}assets/KanoriLogo.png`} alt="" /><span>kanori<span className="brand-dot">.</span></span></div>
          <span className="breadcrumb">{isQuiz ? getModeTitle(activeMode!) : viewTitles[view]}</span>
          <div className="topline-right">
            <span className="topline-streak"><Flame size={15} />{streak} day{streak === 1 ? '' : 's'}</span>
            <button className="top-theme-button" type="button" aria-label="Toggle color theme" onClick={() => updateSettings({ theme: progress.settings.theme === 'light' ? 'dark' : 'light' })}>
              {progress.settings.theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
            </button>
          </div>
        </header>

        <div className="page-body">
          {isQuiz ? (
            <QuizSession
              key={`${activeMode}-${selectedIds.join('|')}`}
              mode={activeMode!}
              characters={modeCharacters}
              stats={progress.characters}
              settings={progress.settings}
              onSettingsChange={updateSettings}
              onAnswer={onAnswer}
              onFinish={onFinish}
              onReviewMistakes={(ids) => { setSelectedIds(ids); navigate('practice'); setActiveMode('practice') }}
              onExit={() => setActiveMode(null)}
            />
          ) : (
            <>
              {view === 'home' && <HomePage progress={progress} streak={streak} startPractice={() => navigate('practice')} navigate={navigate} />}
              {view === 'learn' && <LearningPage navigate={navigate} />}
              {view === 'more' && <MorePage navigate={navigate} />}
              {view === 'kana' && <KanaPage navigate={navigate} />}
              {LEARNING_CATEGORIES.filter((category) => !category.available && category.id === view).map((category) => <ComingSoonPage key={category.id} category={category} navigate={navigate} />)}
              {kanaNavigation.some((item) => item.id === view) && <button className="back-link category-back" type="button" onClick={() => navigate('kana')}><ArrowLeft size={16} /> Back to Kana</button>}
              {(view === 'settings' || view === 'about') && <button className="back-link category-back mobile-back" type="button" onClick={() => navigate('more')}><ArrowLeft size={16} /> Back to More</button>}
              {view === 'practice' && <ModePage
                mode="practice" selectedIds={selectedIds} onSelectionChange={changeSelection}
                onStart={() => start('practice')} settings={progress.settings} onSettingsChange={updateSettings}
                progress={progress} onOpenReference={openReference}
              />}
              {view === 'test' && <ModePage
                mode="test" selectedIds={selectedIds} onSelectionChange={changeSelection}
                onStart={() => start('test')} settings={progress.settings} onSettingsChange={updateSettings}
                progress={progress} onOpenReference={openReference}
              />}
              {view === 'listening' && <ModePage
                mode="listening" selectedIds={selectedIds} onSelectionChange={changeSelection}
                onStart={() => start('listening')} settings={progress.settings} onSettingsChange={updateSettings}
                progress={progress} onOpenReference={openReference}
              />}
              {view === 'reference' && <ReferencePage system={referenceSystem} setSystem={updateMasterySystem} group={referenceGroup} setGroup={setReferenceGroup} progress={progress} />}
              {view === 'progress' && <ProgressPage progress={progress} navigate={navigate} onPracticeWeak={(ids) => { setSelectedIds(ids); navigate('practice'); setActiveMode('practice') }} />}
              {view === 'settings' && <SettingsPage settings={progress.settings} onChange={updateSettings} onExport={saveExport} onImport={() => importRef.current?.click()} onReset={resetProgress} />}
              {view === 'about' && <AboutPage />}
            </>
          )}
        </div>
      </main>
      <nav className="mobile-nav" aria-label="Main navigation">
        <button type="button" className={view === 'home' ? 'mobile-nav-active' : ''} onClick={() => navigate('home')}><House size={19} /><span>Home</span></button>
        <button type="button" className={view === 'learn' || LEARNING_CATEGORIES.some((category) => category.id === view) || kanaNavigation.some((item) => item.id === view) ? 'mobile-nav-active' : ''} onClick={() => navigate('learn')}><IconBook2 size={19} /><span>Learn</span></button>
        <button type="button" className={view === 'progress' ? 'mobile-nav-active' : ''} onClick={() => navigate('progress')}><ProgressIcon size={19} /><span>Progress</span></button>
        <button type="button" className={view === 'more' || view === 'settings' || view === 'about' ? 'mobile-nav-active' : ''} onClick={() => navigate('more')}><IconDots size={19} /><span>More</span></button>
      </nav>
      <input ref={importRef} className="sr-only" type="file" accept="application/json,.json" onChange={(event) => void importData(event.target.files?.[0])} />
    </div>
  )
}

function PageHeading({ eyebrow, title, detail, action }: { eyebrow: string; title: string; detail: string; action?: React.ReactNode }) {
  return <div className="page-heading"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{detail}</p></div>{action}</div>
}

function LearningPage({ navigate }: { navigate: (view: View) => void }) {
  return <div><PageHeading eyebrow="YOUR JAPANESE JOURNEY" title="What would you like to learn?" detail="Explore the building blocks of Japanese, at your own pace." /><div className="learning-cards">{LEARNING_CATEGORIES.map(({ id, label, description, icon: Icon, available }) => <button key={id} type="button" className="learning-card" onClick={() => navigate(id)}><span className="learning-card-icon"><Icon size={23} /></span><span className="learning-card-copy"><strong>{label}</strong><small>{description}</small></span>{!available && <span className="category-soon">Coming soon</span>}<ChevronRight size={17} /></button>)}</div></div>
}

function KanaPage({ navigate }: { navigate: (view: View) => void }) {
  return <div><button className="back-link category-back mobile-back" type="button" onClick={() => navigate('learn')}><ArrowLeft size={16} /> Back to Learn</button><PageHeading eyebrow="LEARNING · KANA" title="Get to know kana." detail="Practise Hiragana and Katakana, test your recall, or explore the reference chart." /><div className="learning-cards">{kanaNavigation.map(({ id, label, description, icon: Icon }) => <button key={id} type="button" className="learning-card" onClick={() => navigate(id)}><span className="learning-card-icon"><Icon size={22} /></span><span className="learning-card-copy"><strong>{label}</strong><small>{description}</small></span><ChevronRight size={17} /></button>)}</div></div>
}

function ComingSoonPage({ category, navigate }: { category: typeof LEARNING_CATEGORIES[number]; navigate: (view: View) => void }) {
  const Icon = category.icon
  return <div><button className="back-link category-back mobile-back" type="button" onClick={() => navigate('learn')}><ArrowLeft size={16} /> Back to Learn</button><PageHeading eyebrow="YOUR JAPANESE JOURNEY" title={category.label} detail={category.description} /><section className="coming-soon"><span className="coming-soon-icon"><Icon size={30} /></span><span className="eyebrow">COMING SOON</span><h2>{category.label} is on the way.</h2><p>We’re building this part of Kanori. In the meantime, explore Kana at your own pace.</p><button type="button" className="button button-outline" onClick={() => navigate('kana')}>Explore Kana <ChevronRight size={16} /></button></section></div>
}

function MorePage({ navigate }: { navigate: (view: View) => void }) {
  const options = [{ id: 'settings' as const, label: 'Settings', description: 'Appearance, audio, and your data.', icon: SettingsIcon }, { id: 'about' as const, label: 'About', description: 'Learn more about Kanori.', icon: CircleHelp }]
  return <div><PageHeading eyebrow="YOUR SPACE" title="More" detail="Make Kanori yours and learn about the project." /><div className="learning-cards">{options.map(({ id, label, description, icon: Icon }) => <button key={id} type="button" className="learning-card" onClick={() => navigate(id)}><span className="learning-card-icon"><Icon size={22} /></span><span className="learning-card-copy"><strong>{label}</strong><small>{description}</small></span><ChevronRight size={17} /></button>)}</div></div>
}

function HomePage({
  progress, streak, startPractice, navigate,
}: { progress: ProgressData; streak: number; startPractice: () => void; navigate: (view: View) => void }) {
  const learned = Object.values(progress.characters).filter((stats) => getMastery(stats) !== 'not-started').length
  const dailyMinutes = Math.round((progress.dailyHistory[new Date().toISOString().slice(0, 10)]?.seconds ?? 0) / 60)
  return (
    <div className="home-page">
      <section className="home-intro">
        <div className="home-copy">
          <span className="eyebrow">A LITTLE JAPANESE, EVERY DAY</span>
          <h1>Small sounds.<br /><span>Big beginnings.</span></h1>
          <p>Begin your journey into Japanese at your own pace. Start with kana today, and explore more as Kanori grows.</p>
          <button type="button" className="button button-primary home-continue" onClick={startPractice}><span>Start practicing</span><ChevronRight size={17} /></button>
          <span className="home-session-note">Choose your kana set, then begin at your own pace.</span>
        </div>
        <div className="home-kana-art" aria-label="Japanese kana characters">
          <span className="art-kana art-one">あ</span><span className="art-kana art-two">の</span><span className="art-kana art-three">り</span>
          <span className="art-red-stamp">かな<br />のり</span>
          <span className="art-caption">kana, at your pace</span>
        </div>
      </section>

      <section className="daily-summary" aria-label="Your learning summary">
        <div className="summary-item"><span className="summary-icon icon-gold"><Flame size={17} /></span><div><strong>{streak} <small>day{streak === 1 ? '' : 's'}</small></strong><span>learning streak</span></div></div>
        <div className="summary-item"><span className="summary-icon icon-green"><BookOpen size={17} /></span><div><strong>{learned} <small>of {KANA.length}</small></strong><span>characters met</span></div></div>
        <div className="summary-item"><span className="summary-icon icon-blue"><AudioLines size={17} /></span><div><strong>{dailyMinutes} <small>min</small></strong><span>today's practice</span></div></div>
      </section>

      <section className="home-modes-section">
        <div className="section-heading"><div><span className="eyebrow">CONTINUE WITH KANA</span><h2>How would you like to train?</h2></div><button className="text-button" type="button" onClick={() => navigate('reference')}>Explore kana chart <ChevronRight size={15} /></button></div>
        <div className="mode-list">
          <button type="button" className="mode-row mode-row-practice" onClick={() => navigate('practice')}><span className="mode-row-icon"><PracticeIcon size={18} /></span><span className="mode-row-copy"><strong>Build your memory</strong><small>Quick practice with the kana you choose</small></span><span className="mode-row-tag">PRACTICE</span><ChevronRight size={17} /></button>
          <button type="button" className="mode-row mode-row-test" onClick={() => navigate('test')}><span className="mode-row-icon"><Target size={18} /></span><span className="mode-row-copy"><strong>Test your recall</strong><small>See what you can identify independently</small></span><span className="mode-row-tag">TEST</span><ChevronRight size={17} /></button>
          <button type="button" className="mode-row mode-row-listen" onClick={() => navigate('listening')}><span className="mode-row-icon"><Headphones size={18} /></span><span className="mode-row-copy"><strong>Train your ear</strong><small>Listen first, then find the character</small></span><span className="mode-row-tag">AUDIO</span><ChevronRight size={17} /></button>
        </div>
      </section>
      <div className="home-footnote"><span>かな</span><p>Learning a new script takes time. Showing up is the whole trick.</p><button className="text-button" type="button" onClick={() => navigate('reference')}>Explore the kana chart <ChevronRight size={14} /></button></div>
    </div>
  )
}

function ModePage({
  mode, selectedIds, onSelectionChange, onStart, settings, onSettingsChange, progress, onOpenReference,
}: {
  mode: Mode; selectedIds: string[]; onSelectionChange: (ids: string[]) => void; onStart: () => void;
  settings: KanoriSettings; onSettingsChange: (settings: Partial<KanoriSettings>) => void; progress: ProgressData; onOpenReference: (system: KanaSystem) => void
}) {
  const details: Record<Mode, { eyebrow: string; title: string; detail: string; className: string }> = {
    learn: { eyebrow: 'LEARN', title: 'Meet a new sound.', detail: 'Hear the pronunciation, see the character, and take your time with each one.', className: 'learn' },
    practice: { eyebrow: 'PRACTICE', title: 'Bring it back to mind.', detail: 'A quick recall session. Missed characters come around more often.', className: 'practice' },
    test: { eyebrow: 'TEST', title: 'See what has stuck.', detail: 'No sound cues or hints. Just you and the kana you know.', className: 'test' },
    listening: { eyebrow: 'LISTENING', title: 'Listen for the kana.', detail: 'Hear a Japanese sound without seeing the character, then identify it.', className: 'listening' },
  }
  const data = details[mode]
  const selectedCharacters = KANA.filter((character) => selectedIds.includes(character.id))
  const weakCount = selectedCharacters.filter((character) => getMastery(progress.characters[character.id]) === 'practising').length
  const controlLabel = mode === 'test' ? 'Answer method' : 'Answer method'
  return (
    <div>
      <PageHeading eyebrow={data.eyebrow} title={data.title} detail={data.detail} />
      {(mode === 'practice' || mode === 'test') && <section className="practice-guide" aria-labelledby="practice-guide-title">
        <div className="practice-guide-heading"><Sparkles size={17} /><div><span className="eyebrow">RECOMMENDED APPROACH</span><h2 id="practice-guide-title">Build kana a row at a time.</h2></div></div>
        <ol>
          <li><strong>Start with one Hiragana row.</strong> Use practice mode until the characters feel familiar.</li>
          <li><strong>Test that same row.</strong> Switch to Test mode and check what you can recall without help.</li>
          <li><strong>Test again tomorrow.</strong> If you remember every character, add the next row and repeat.</li>
          <li><strong>Finish Hiragana, then begin Katakana.</strong> Use the same rhythm for each new row.</li>
        </ol>
      </section>}
      {mode === 'listening' && <section className="practice-guide" aria-labelledby="listening-guide-title">
        <div className="practice-guide-heading"><Sparkles size={17} /><div><span className="eyebrow">RECOMMENDED APPROACH</span><h2 id="listening-guide-title">Get familiar with kana first.</h2></div></div>
        <ol>
          <li><strong>Spend time with Practice and Test first.</strong> Build confidence recognising the characters before focusing on listening.</li>
          <li><strong>Listen to familiar rows.</strong> Use Listening to connect each sound with the kana you’ve learned.</li>
        </ol>
      </section>}
      <CharacterPicker selectedIds={selectedIds} onChange={onSelectionChange} onOpenReference={onOpenReference} />
      <section className="session-setup">
        <div className="setup-option-row"><div><strong>Session length</strong><span>Stop whenever you want.</span></div><div className="select-wrap"><select value={settings.sessionLength} onChange={(event) => onSettingsChange({ sessionLength: Number(event.target.value) })} aria-label="Session length"><option value={25}>25 questions</option><option value={50}>50 questions</option><option value={100}>100 questions</option><option value={200}>200 questions</option><option value={0}>Unlimited</option></select><ChevronDown size={15} /></div></div>
        <div className="setup-option-row"><div><strong>{controlLabel}</strong><span>Switch between typing and choosing.</span></div><div className="segmented-control compact-segment"><button type="button" className={settings.inputMethod === 'typed' ? 'segment-active' : ''} onClick={() => onSettingsChange({ inputMethod: 'typed' })}>Type</button><button type="button" className={settings.inputMethod === 'choices' ? 'segment-active' : ''} onClick={() => onSettingsChange({ inputMethod: 'choices' })}>Choices</button></div></div>
        {mode !== 'test' && <div className="setup-option-row"><div><strong>Pronunciation volume</strong><span>Japanese browser voice, when available.</span></div><div className="volume-control"><Volume2 size={16} /><input type="range" min="0" max="1" step="0.05" value={settings.volume} onChange={(event) => onSettingsChange({ volume: Number(event.target.value) })} aria-label="Pronunciation volume" /><button className="icon-button" type="button" title="Preview Japanese pronunciation" aria-label="Preview pronunciation" onClick={() => selectedCharacters[0] && void speakJapanese(selectedCharacters[0].kana, settings.volume)}><Volume2 size={15} /></button></div></div>}
        <div className="setup-footer"><span>{selectedCharacters.length} characters selected{mode === 'practice' && weakCount > 0 ? ` · ${weakCount} need extra practice` : ''}</span><button type="button" className="button button-primary session-start" disabled={!selectedCharacters.length} onClick={onStart}>Start {mode} <ChevronRight size={16} /></button></div>
      </section>
      {mode === 'practice' && <section className="mode-footnote"><Sparkles size={16} /><span>Practice gently favors characters you’ve missed before.</span></section>}
      {mode === 'test' && <section className="mode-footnote"><Target size={16} /><span>Answers are shuffled. Sound and visual hints stay off throughout a test.</span></section>}
      {mode === 'listening' && <section className="mode-footnote"><Headphones size={16} /><span>Audio comes from a Japanese voice on your device. Browser support varies.</span></section>}
    </div>
  )
}

function ReferencePage({
  system, setSystem, group, setGroup, progress,
}: { system: KanaSystem; setSystem: (system: KanaSystem) => void; group: 'all' | KanaGroup; setGroup: (group: 'all' | KanaGroup) => void; progress: ProgressData }) {
  const filtered = KANA.filter((character) => character.system === system && (group === 'all' || character.group === group))
  const rows = [...new Set(filtered.map((character) => character.row))]
  const masteryCounts = { known: 0, learning: 0, new: 0 }
  for (const character of filtered) {
    const mastery = getMastery(progress.characters[character.id])
    if (mastery === 'mastered' || mastery === 'familiar') masteryCounts.known += 1
    else if (mastery === 'not-started') masteryCounts.new += 1
    else masteryCounts.learning += 1
  }
  return (
    <div>
      <PageHeading eyebrow="LOOK IT UP, TRY IT OUT" title="The kana, all together." detail="A living chart of every supported sound. Tap a speaker to hear it." />
      <div className="reference-controls">
        <div className="segmented-control" role="group" aria-label="Writing system">{(['hiragana', 'katakana'] as KanaSystem[]).map((item) => <button type="button" key={item} className={system === item ? 'segment-active' : ''} onClick={() => setSystem(item)}>{item === 'hiragana' ? 'ひらがな' : 'カタカナ'}<span>{item}</span></button>)}</div>
        <div className="reference-filter" role="group" aria-label="Filter chart">{(['all', 'basic', 'dakuten', 'handakuten', 'combination'] as const).map((item) => <button type="button" key={item} className={group === item ? 'filter-active' : ''} onClick={() => setGroup(item)}>{item === 'all' ? 'All' : item === 'basic' ? 'Basic' : item === 'combination' ? 'Yōon' : item}</button>)}</div>
      </div>
      <div className="chart-summary"><span><i className="mastery-dot mastery-new" />{masteryCounts.new} new</span><span><i className="mastery-dot mastery-learning" />{masteryCounts.learning} learning</span><span><i className="mastery-dot mastery-known" />{masteryCounts.known} familiar or mastered</span></div>
      <div className="kana-chart">
        {rows.map((row) => {
          const rowItems = filtered.filter((character) => character.row === row)
          return <section className="chart-row" key={row}><h2>{ROW_LABELS[row] ?? row}</h2><div className="chart-cells">{rowItems.map((character) => {
            const mastery = getMastery(progress.characters[character.id])
            return <button type="button" className={`chart-cell mastery-${mastery}`} key={character.id} aria-label={`Play ${character.kana}, ${character.romaji}`} onClick={() => void speakJapanese(character.kana, progress.settings.volume)}>
              <span className="chart-sound" aria-hidden="true"><Volume2 size={13} /></span>
              <span className="chart-kana" lang="ja">{character.kana}</span><strong>{character.romaji}</strong>
              <span className="chart-mastery-label">{mastery === 'not-started' ? 'new' : mastery}</span>
            </button>
          })}</div></section>
        })}
      </div>
    </div>
  )
}

function ProgressPage({
  progress, navigate, onPracticeWeak,
}: { progress: ProgressData; navigate: (view: View) => void; onPracticeWeak: (ids: string[]) => void }) {
  const [categoryId, setCategoryId] = useState<LearningCategoryId>('kana')
  const selectedCategory = LEARNING_CATEGORIES.find((category) => category.id === categoryId)!
  const streak = getStreak(progress)
  const weak = Object.entries(progress.characters).filter(([, stats]) => stats.incorrect > 0)
    .sort(([, a], [, b]) => (b.incorrect / Math.max(1, b.correct + b.incorrect)) - (a.incorrect / Math.max(1, a.correct + a.incorrect)))
    .slice(0, 8)
  const masteryData = KANA.map((character) => ({ character, mastery: getMastery(progress.characters[character.id]) }))
  const counts = { 'not-started': 0, learning: 0, practising: 0, familiar: 0, mastered: 0 }
  masteryData.forEach(({ mastery }) => { counts[mastery] += 1 })
  const dayLabels = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
  const days = Array.from({ length: 7 }, (_, index) => {
    const day = new Date()
    day.setDate(day.getDate() - (6 - index))
    const key = day.toISOString().slice(0, 10)
    return { key, count: progress.dailyHistory[key]?.answered ?? 0, label: dayLabels[(day.getDay() + 6) % 7] }
  })
  const maxDay = Math.max(1, ...days.map((day) => day.count))
  const totalSeconds = progress.sessions.reduce((sum, session) => sum + session.durationSeconds, 0)
  const totalCorrect = progress.totals.correct
  const weakIds = weak.map(([id]) => id)
  return (
    <div>
      <PageHeading eyebrow="YOUR LEARNING JOURNEY" title="Progress, at your pace." detail="Choose a category to explore your progress on this device." />
      <div className="progress-categories" role="group" aria-label="Choose a progress category">{LEARNING_CATEGORIES.map(({ id, label, icon: Icon, available }) => <button key={id} type="button" className={`progress-category${categoryId === id ? ' progress-category-active' : ''}`} aria-pressed={categoryId === id} onClick={() => setCategoryId(id)}><Icon size={17} /><span>{label}</span>{!available && <small>Soon</small>}</button>)}</div>
      {categoryId !== 'kana' ? <section className="coming-soon progress-coming-soon" aria-live="polite"><span className="coming-soon-icon"><selectedCategory.icon size={30} /></span><span className="eyebrow">COMING SOON</span><h2>{selectedCategory.label} progress</h2><p>Progress for this category will appear here when {selectedCategory.label} is available.</p><button type="button" className="button button-outline" onClick={() => navigate(selectedCategory.id)}>Explore {selectedCategory.label} <ChevronRight size={16} /></button></section> : <>
      <div className="section-heading progress-kana-heading"><div><span className="eyebrow">KANA PROGRESS</span><h2>Your kana journey</h2></div><button className="text-button" type="button" onClick={() => navigate('reference')}>Open kana chart <ChevronRight size={15} /></button></div>
      <div className="progress-overview">
        <div><span>Questions answered</span><strong>{progress.totals.answered}</strong><small>Across {progress.sessions.length} sessions</small></div>
        <div><span>Correct answers</span><strong>{totalCorrect}</strong><small>Across all completed sessions</small></div>
        <div><span>Time learning</span><strong>{Math.floor(totalSeconds / 3600)}<small>h</small> {Math.floor((totalSeconds % 3600) / 60)}<small>m</small></strong><small>{streak} day streak</small></div>
      </div>
      <section className="progress-section"><div className="section-heading"><div><span className="eyebrow">THE PAST 7 DAYS</span><h2>Practice rhythm</h2></div><span className="muted">{progress.totals.answered ? 'Questions answered each day' : 'Your first session will appear here'}</span></div>
        <div className="weekly-bars">{days.map((day) => <div className="weekly-day" key={day.key}><span className="bar-value">{day.count || ''}</span><div className="bar-track"><span style={{ height: `${Math.max(day.count ? 12 : 3, (day.count / maxDay) * 100)}%` }} className={day.count ? 'bar-filled' : ''} /></div><small>{day.label}</small></div>)}</div>
      </section>
      <section className="progress-section"><div className="section-heading"><div><span className="eyebrow">CHARACTER MASTERY</span><h2>Every sound has its own story</h2></div><button type="button" className="text-button" onClick={() => navigate('reference')}>Open full chart <ChevronRight size={14} /></button></div>
        <div className="mastery-legend">{Object.entries(counts).map(([key, count]) => <span key={key}><i className={`mastery-dot mastery-${key}`} />{key.replace('-', ' ')} <strong>{count}</strong></span>)}</div>
        <div className="mastery-grid">{masteryData.map(({ character, mastery }) => <button type="button" key={character.id} className={`mastery-tile mastery-${mastery}`} title={`${character.kana} · ${character.romaji} · ${mastery}`} onClick={() => void speakJapanese(character.kana, progress.settings.volume)}><span lang="ja">{character.kana}</span></button>)}</div>
      </section>
      <section className="progress-section weak-section"><div className="section-heading"><div><span className="eyebrow">GENTLE REMINDERS</span><h2>Sounds to revisit</h2></div>{weakIds.length > 0 && <button type="button" className="button button-primary button-small" onClick={() => onPracticeWeak(weakIds)}>Practice these <ChevronRight size={15} /></button>}</div>
        {weak.length ? <div className="weak-list">{weak.map(([id, stats]) => { const character = KANA.find((item) => item.id === id); if (!character) return null; const total = stats.correct + stats.incorrect; const rate = Math.round(stats.incorrect / total * 100); return <div className="weak-row" key={id}><span lang="ja">{character.kana}</span><strong>{character.romaji}</strong><div className="weak-meter"><i style={{ width: `${rate}%` }} /></div><small>{rate}% missed</small></div> })}</div> : <div className="empty-progress"><Sparkles size={19} /><span>Once you’ve met a few characters, the ones to revisit will appear here.</span></div>}
      </section>
      <section className="progress-section history-section"><div className="section-heading"><div><span className="eyebrow">RECENT SESSIONS</span><h2>Your learning history</h2></div></div>
        {progress.sessions.length ? <div className="session-history">{[...progress.sessions].reverse().slice(0, 8).map((session) => <div className="history-row" key={session.id}><span className={`history-mode mode-${session.mode}`}>{session.mode}</span><span>{new Date(session.startedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span><span>{session.total} answered</span><span>{session.total ? Math.round(session.correct / session.total * 100) : 0}%</span></div>)}</div> : <p className="empty-history">Your completed sessions will be saved here.</p>}
      </section>
      </>}
    </div>
  )
}

function SettingsPage({
  settings, onChange, onExport, onImport, onReset,
}: { settings: KanoriSettings; onChange: (settings: Partial<KanoriSettings>) => void; onExport: () => void; onImport: () => void; onReset: () => void }) {
  return (
    <div>
      <PageHeading eyebrow="MAKE KANORI YOURS" title="Settle in just right." detail="Your choices are saved on this device. No account needed." />
      <section className="settings-section"><div className="settings-section-heading"><span className="settings-section-icon"><Sun size={17} /></span><div><h2>Appearance</h2><p>Choose the reading environment that feels good.</p></div></div>
        <div className="setting-row"><div><strong>Colour theme</strong><span>Light or dark, whenever you like.</span></div><div className="segmented-control compact-segment"><button type="button" className={settings.theme === 'light' ? 'segment-active' : ''} onClick={() => onChange({ theme: 'light' })}><Sun size={15} /> Light</button><button type="button" className={settings.theme === 'dark' ? 'segment-active' : ''} onClick={() => onChange({ theme: 'dark' })}><Moon size={15} /> Dark</button></div></div>
      </section>
      <section className="settings-section"><div className="settings-section-heading"><span className="settings-section-icon"><AudioLines size={17} /></span><div><h2>Pronunciation</h2><p>Uses Japanese browser voices when your device has one available.</p></div></div>
        <div className="setting-row"><div><strong>Volume</strong><span>Preview the pronunciation volume.</span></div><div className="volume-control"><Volume2 size={16} /><input type="range" min="0" max="1" step="0.05" value={settings.volume} onChange={(event) => onChange({ volume: Number(event.target.value) })} aria-label="Pronunciation volume" /><button className="icon-button" type="button" title="Preview Japanese pronunciation" aria-label="Preview pronunciation" onClick={() => void speakJapanese('あ', settings.volume)}><Volume2 size={15} /></button></div></div>
      </section>
      <section className="settings-section"><div className="settings-section-heading"><span className="settings-section-icon"><Keyboard size={17} /></span><div><h2>Quiz behaviour</h2><p>Fine-tune your sessions.</p></div></div>
        <div className="setting-row"><div><strong>Answer input</strong><span>Type a pronunciation or choose from answers.</span></div><div className="segmented-control compact-segment"><button type="button" className={settings.inputMethod === 'typed' ? 'segment-active' : ''} onClick={() => onChange({ inputMethod: 'typed' })}>Type</button><button type="button" className={settings.inputMethod === 'choices' ? 'segment-active' : ''} onClick={() => onChange({ inputMethod: 'choices' })}>Choices</button></div></div>
        <div className="setting-row"><div><strong>Automatic answer check</strong><span>Submit as soon as a complete correct answer is typed.</span></div><label className="switch-control"><input type="checkbox" checked={settings.autoSubmit} onChange={(event) => onChange({ autoSubmit: event.target.checked })} /><span /></label></div>
        <div className="setting-row"><div><strong>Default session length</strong><span>Unlimited sessions can always be ended manually.</span></div><div className="select-wrap"><select value={settings.sessionLength} onChange={(event) => onChange({ sessionLength: Number(event.target.value) })} aria-label="Default session length"><option value={25}>25 questions</option><option value={50}>50 questions</option><option value={100}>100 questions</option><option value={200}>200 questions</option><option value={0}>Unlimited</option></select><ChevronDown size={15} /></div></div>
      </section>
      <section className="settings-section data-section"><div className="settings-section-heading"><span className="settings-section-icon"><Download size={17} /></span><div><h2>Your data</h2><p>Everything lives in this browser. Export a backup before changing devices.</p></div></div>
        <div className="data-actions"><button className="button button-outline" type="button" onClick={onExport}><Download size={16} /> Export progress</button><button className="button button-outline" type="button" onClick={onImport}><Upload size={16} /> Import progress</button><button className="button button-danger" type="button" onClick={onReset}><Trash2 size={16} /> Reset all progress</button></div>
      </section>
    </div>
  )
}

function AboutPage() {
  return (
    <div>
      <PageHeading eyebrow="A SMALL OPEN PROJECT" title="Japanese belongs to everyone." detail="Kanori is a free, open-source place to begin learning the Japanese writing system." />
      <section className="about-story"><div className="about-mark">かな</div><div><h2>Made for the first step, and the next one.</h2><p>Kanori gives you a calm way to meet Hiragana and Katakana through practice, listening, and a reference you can keep close. Your progress stays in your browser. There are no accounts, ads, subscriptions, or paid features.</p><p>Pronunciation uses recordings shared with permission. If a recording is unavailable, Kanori can use a Japanese voice on your device.</p><div className="about-links"><a href="https://github.com/PureBoost/Kanori" target="_blank" rel="noreferrer"><ArrowUpRight size={16} /> Source on GitHub <ChevronRight size={15} /></a><a href="https://github.com/PureBoost/Kanori/blob/main/LICENSE" target="_blank" rel="noreferrer">GPLv3 License <ArrowUpRight size={15} /></a></div></div></section>
      <section className="audio-credits-section">
        <span className="eyebrow">AUDIO CREDITS</span><h2>Pronunciation Audio</h2>
        <p>Hiragana and katakana pronunciation recordings by <a href="https://funjapaneselearning.com/" target="_blank" rel="noreferrer">Fun Japanese Learning</a>, used with explicit permission.</p>
        <details className="audio-credit-details"><summary>Recording permissions</summary><div><p>These recordings are excluded from Kanori's open-source licence. Permission is granted specifically for use within Kanori as a free Japanese learning website. Technical adjustments, including volume normalization and file format conversion, are permitted.</p><p>Separate redistribution, commercial use, AI training, and voice cloning are not permitted.</p></div></details>
        <a className="audio-credits-link" href="https://github.com/PureBoost/Kanori/blob/main/AUDIO_CREDITS.md" target="_blank" rel="noreferrer">View complete recording credits <ArrowUpRight size={14} /></a>
      </section>
      <section className="about-note"><span className="eyebrow">WHAT'S NEXT</span><h2>One part of a bigger journey.</h2><p>Kanori is designed to grow into vocabulary, kanji, grammar, reading, and more. For now, the focus is on making the kana feel familiar.</p></section>
      <footer className="app-footer"><span>Kanori · Free and open source</span></footer>
    </div>
  )
}

export default AppShell
