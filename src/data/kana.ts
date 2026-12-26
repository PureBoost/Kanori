export type KanaSystem = 'hiragana' | 'katakana'
export type KanaGroup = 'basic' | 'dakuten' | 'handakuten' | 'combination'

export interface KanaCharacter {
  id: string
  system: KanaSystem
  kana: string
  romaji: string
  aliases: string[]
  row: string
  group: KanaGroup
}

type Row = {
  key: string
  kana: string[]
  romaji: string[]
}

const basicRows: Row[] = [
  { key: 'vowels', kana: ['あ', 'い', 'う', 'え', 'お'], romaji: ['a', 'i', 'u', 'e', 'o'] },
  { key: 'k', kana: ['か', 'き', 'く', 'け', 'こ'], romaji: ['ka', 'ki', 'ku', 'ke', 'ko'] },
  { key: 's', kana: ['さ', 'し', 'す', 'せ', 'そ'], romaji: ['sa', 'shi', 'su', 'se', 'so'] },
  { key: 't', kana: ['た', 'ち', 'つ', 'て', 'と'], romaji: ['ta', 'chi', 'tsu', 'te', 'to'] },
  { key: 'n', kana: ['な', 'に', 'ぬ', 'ね', 'の'], romaji: ['na', 'ni', 'nu', 'ne', 'no'] },
  { key: 'h', kana: ['は', 'ひ', 'ふ', 'へ', 'ほ'], romaji: ['ha', 'hi', 'fu', 'he', 'ho'] },
  { key: 'm', kana: ['ま', 'み', 'む', 'め', 'も'], romaji: ['ma', 'mi', 'mu', 'me', 'mo'] },
  { key: 'y', kana: ['や', '', 'ゆ', '', 'よ'], romaji: ['ya', '', 'yu', '', 'yo'] },
  { key: 'r', kana: ['ら', 'り', 'る', 'れ', 'ろ'], romaji: ['ra', 'ri', 'ru', 're', 'ro'] },
  { key: 'w', kana: ['わ', '', '', '', 'を'], romaji: ['wa', '', '', '', 'wo'] },
  { key: 'n-final', kana: ['ん'], romaji: ['n'] },
]

const voicedRows: Array<{ key: string; kana: string[]; romaji: string[]; group: KanaGroup }> = [
  { key: 'g', kana: ['が', 'ぎ', 'ぐ', 'げ', 'ご'], romaji: ['ga', 'gi', 'gu', 'ge', 'go'], group: 'dakuten' },
  { key: 'z', kana: ['ざ', 'じ', 'ず', 'ぜ', 'ぞ'], romaji: ['za', 'ji', 'zu', 'ze', 'zo'], group: 'dakuten' },
  { key: 'd', kana: ['だ', 'ぢ', 'づ', 'で', 'ど'], romaji: ['da', 'ji', 'zu', 'de', 'do'], group: 'dakuten' },
  { key: 'b', kana: ['ば', 'び', 'ぶ', 'べ', 'ぼ'], romaji: ['ba', 'bi', 'bu', 'be', 'bo'], group: 'dakuten' },
  { key: 'p', kana: ['ぱ', 'ぴ', 'ぷ', 'ぺ', 'ぽ'], romaji: ['pa', 'pi', 'pu', 'pe', 'po'], group: 'handakuten' },
]

const yoonRows: Array<{ kana: string[]; romaji: string[]; row: string }> = [
  { kana: ['きゃ', 'きゅ', 'きょ'], romaji: ['kya', 'kyu', 'kyo'], row: 'k-yoon' },
  { kana: ['しゃ', 'しゅ', 'しょ'], romaji: ['sha', 'shu', 'sho'], row: 's-yoon' },
  { kana: ['ちゃ', 'ちゅ', 'ちょ'], romaji: ['cha', 'chu', 'cho'], row: 't-yoon' },
  { kana: ['にゃ', 'にゅ', 'にょ'], romaji: ['nya', 'nyu', 'nyo'], row: 'n-yoon' },
  { kana: ['ひゃ', 'ひゅ', 'ひょ'], romaji: ['hya', 'hyu', 'hyo'], row: 'h-yoon' },
  { kana: ['みゃ', 'みゅ', 'みょ'], romaji: ['mya', 'myu', 'myo'], row: 'm-yoon' },
  { kana: ['りゃ', 'りゅ', 'りょ'], romaji: ['rya', 'ryu', 'ryo'], row: 'r-yoon' },
  { kana: ['ぎゃ', 'ぎゅ', 'ぎょ'], romaji: ['gya', 'gyu', 'gyo'], row: 'g-yoon' },
  { kana: ['じゃ', 'じゅ', 'じょ'], romaji: ['ja', 'ju', 'jo'], row: 'j-yoon' },
  { kana: ['ぢゃ', 'ぢゅ', 'ぢょ'], romaji: ['ja', 'ju', 'jo'], row: 'd-yoon' },
  { kana: ['びゃ', 'びゅ', 'びょ'], romaji: ['bya', 'byu', 'byo'], row: 'b-yoon' },
  { kana: ['ぴゃ', 'ぴゅ', 'ぴょ'], romaji: ['pya', 'pyu', 'pyo'], row: 'p-yoon' },
]

const baseAliases: Record<string, string[]> = {
  し: ['si'], ち: ['ti'], つ: ['tu'], ふ: ['hu'], を: ['o'], じ: ['zi'], ぢ: ['di'], づ: ['du'],
}

const kanaMap: Record<string, string> = {
  あ: 'ア', い: 'イ', う: 'ウ', え: 'エ', お: 'オ',
  か: 'カ', き: 'キ', く: 'ク', け: 'ケ', こ: 'コ',
  さ: 'サ', し: 'シ', す: 'ス', せ: 'セ', そ: 'ソ',
  た: 'タ', ち: 'チ', つ: 'ツ', て: 'テ', と: 'ト',
  な: 'ナ', に: 'ニ', ぬ: 'ヌ', ね: 'ネ', の: 'ノ',
  は: 'ハ', ひ: 'ヒ', ふ: 'フ', へ: 'ヘ', ほ: 'ホ',
  ま: 'マ', み: 'ミ', む: 'ム', め: 'メ', も: 'モ',
  や: 'ヤ', ゆ: 'ユ', よ: 'ヨ', ら: 'ラ', り: 'リ',
  る: 'ル', れ: 'レ', ろ: 'ロ', わ: 'ワ', を: 'ヲ', ん: 'ン',
  が: 'ガ', ぎ: 'ギ', ぐ: 'グ', げ: 'ゲ', ご: 'ゴ',
  ざ: 'ザ', じ: 'ジ', ず: 'ズ', ぜ: 'ゼ', ぞ: 'ゾ',
  だ: 'ダ', ぢ: 'ヂ', づ: 'ヅ', で: 'デ', ど: 'ド',
  ば: 'バ', び: 'ビ', ぶ: 'ブ', べ: 'ベ', ぼ: 'ボ',
  ぱ: 'パ', ぴ: 'ピ', ぷ: 'プ', ぺ: 'ペ', ぽ: 'ポ',
  ゃ: 'ャ', ゅ: 'ュ', ょ: 'ョ',
}

function createInventory(system: KanaSystem): KanaCharacter[] {
  const isKatakana = system === 'katakana'
  const convert = (character: string) => isKatakana ? kanaMap[character] ?? character : character
  const inventory: KanaCharacter[] = []

  for (const row of basicRows) {
    row.kana.forEach((character, index) => {
      if (!character) return
      inventory.push({
        id: `${system}-${row.key}-${index}`,
        system,
        kana: convert(character),
        romaji: row.romaji[index],
        aliases: baseAliases[character] ?? [],
        row: row.key,
        group: 'basic',
      })
    })
  }

  for (const row of voicedRows) {
    row.kana.forEach((character, index) => {
      const aliases = [...(baseAliases[character] ?? [])]
      inventory.push({
        id: `${system}-${row.key}-${index}`,
        system,
        kana: convert(character),
        romaji: row.romaji[index],
        aliases: [...new Set(aliases)],
        row: row.key,
        group: row.group,
      })
    })
  }

  for (const yoon of yoonRows) {
    yoon.kana.forEach((character, index) => {
      const kana = [...character].map(convert).join('')
      const vowel = ['a', 'u', 'o'][index]
      const aliases = character.startsWith('し') ? [`sy${vowel}`]
        : character.startsWith('ち') ? [`ty${vowel}`, `cy${vowel}`]
          : character.startsWith('じ') ? [`zy${vowel}`, `jy${vowel}`]
            : character.startsWith('ぢ') ? [`dy${vowel}`] : []
      inventory.push({
        id: `${system}-${yoon.row}-${index}`,
        system,
        kana,
        romaji: yoon.romaji[index],
        aliases,
        row: yoon.row,
        group: 'combination',
      })
    })
  }

  return inventory
}

export const KANA: KanaCharacter[] = [...createInventory('hiragana'), ...createInventory('katakana')]
export const KANA_BY_ID = new Map(KANA.map((character) => [character.id, character]))

export const ROW_LABELS: Record<string, string> = {
  vowels: 'Vowels', k: 'K-row', s: 'S-row', t: 'T-row', n: 'N-row', h: 'H-row',
  m: 'M-row', y: 'Y-row', r: 'R-row', w: 'W-row', g: 'G-row', z: 'Z-row',
  d: 'D-row', b: 'B-row', p: 'P-row', 'n-final': 'ん',
  'k-yoon': 'K-combinations', 's-yoon': 'S-combinations', 't-yoon': 'T-combinations',
  'n-yoon': 'N-combinations', 'h-yoon': 'H-combinations', 'm-yoon': 'M-combinations',
  'r-yoon': 'R-combinations', 'g-yoon': 'G-combinations', 'j-yoon': 'J-combinations',
  'd-yoon': 'D-combinations', 'b-yoon': 'B-combinations', 'p-yoon': 'P-combinations',
}

export function isCorrectAnswer(character: KanaCharacter, answer: string): boolean {
  const normalised = normaliseAnswer(answer)
  return [character.romaji, ...character.aliases].includes(normalised)
}

/** True while an in-progress typed answer could still be valid. */
export function isPossibleAnswerPrefix(character: KanaCharacter, answer: string): boolean {
  const normalised = normaliseAnswer(answer)
  return !normalised || [character.romaji, ...character.aliases].some((accepted) => accepted.startsWith(normalised))
}

function normaliseAnswer(answer: string): string {
  return answer.toLocaleLowerCase().trim().replace(/[\s-]/g, '')
}

export function toSpeechText(character: KanaCharacter): string {
  return character.kana
}
