import { getKanaAudioFile } from '../data/audio'

let activeAudio: HTMLAudioElement | null = null

export function stopPronunciation(): void {
  if (activeAudio) {
    activeAudio.pause()
    activeAudio.currentTime = 0
    activeAudio = null
  }
  if ('speechSynthesis' in window) window.speechSynthesis.cancel()
}

export function speakJapanese(text: string, volume: number): Promise<boolean> {
  stopPronunciation()
  const localFile = getKanaAudioFile(text)
  if (localFile) {
    const audio = new Audio(`${import.meta.env.BASE_URL}audio/${localFile}`)
    activeAudio = audio
    audio.volume = Math.max(0, Math.min(1, volume))
    return audio.play().then(() => true).catch((error: unknown) => {
      // A newer question or replay may have deliberately stopped this audio.
      if (activeAudio !== audio) return true
      activeAudio = null
      // An autoplay rejection needs a user gesture; retrying with speech can
      // also be blocked and obscures the real problem.
      if (error instanceof DOMException && error.name === 'NotAllowedError') return false
      return speakWithBrowserVoice(text, volume)
    })
  }
  return speakWithBrowserVoice(text, volume)
}

function speakWithBrowserVoice(text: string, volume: number): Promise<boolean> {
  if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
    return Promise.resolve(false)
  }

  return new Promise((resolve) => {
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'ja-JP'
    utterance.volume = Math.max(0, Math.min(1, volume))
    utterance.rate = 0.82
    const japaneseVoice = window.speechSynthesis.getVoices().find((voice) => voice.lang.toLowerCase().startsWith('ja'))
    if (japaneseVoice) utterance.voice = japaneseVoice
    utterance.onend = () => resolve(true)
    utterance.onerror = () => resolve(false)
    window.speechSynthesis.speak(utterance)
  })
}
