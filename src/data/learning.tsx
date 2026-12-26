import type { ReactNode } from 'react'
import { ListeningIcon, ReferenceIcon } from '../components/Icons'
import { IconBook, IconBook2, IconLanguage, IconNumbers, IconVocabulary } from '@tabler/icons-react'

export type LearningCategoryId = 'kana' | 'numbers' | 'vocabulary' | 'kanji' | 'grammar' | 'reading' | 'japanese-listening'
type CategoryIcon = (props: { size?: number }) => ReactNode

export const LEARNING_CATEGORIES: Array<{ id: LearningCategoryId; label: string; description: string; icon: CategoryIcon; available: boolean }> = [
  { id: 'kana', label: 'Kana', description: 'Learn to recognise Hiragana and Katakana.', icon: ReferenceIcon, available: true },
  { id: 'numbers', label: 'Numbers', description: 'Count and use numbers in Japanese.', icon: IconNumbers, available: false },
  { id: 'vocabulary', label: 'Vocabulary', description: 'Build a useful everyday vocabulary.', icon: IconVocabulary, available: false },
  { id: 'kanji', label: 'Kanji', description: 'Explore Japanese characters and their meanings.', icon: IconLanguage, available: false },
  { id: 'grammar', label: 'Grammar', description: 'Learn how Japanese sentences fit together.', icon: IconBook2, available: false },
  { id: 'reading', label: 'Reading', description: 'Build confidence reading Japanese.', icon: IconBook, available: false },
  { id: 'japanese-listening', label: 'Listening', description: 'Understand spoken Japanese in context.', icon: ListeningIcon, available: false },
]
