/** Locally hosted adaptations of FUN Japanese Learning recordings. */
export const KANA_AUDIO: Record<string, string> = {
  あ: 'kana-a.mp3', い: 'kana-i.mp3', う: 'kana-u.mp3', え: 'kana-e.mp3', お: 'kana-o.mp3',
  か: 'kana-ka.mp3', が: 'kana-ga.mp3', き: 'kana-ki.mp3', く: 'kana-ku.mp3', け: 'kana-ke.mp3', こ: 'kana-ko.mp3', ご: 'kana-go.mp3',
  ぎ: 'replacement-gi.mp3', ぐ: 'replacement-gu.mp3', げ: 'replacement-ge.mp3',
  さ: 'kana-sa.mp3', し: 'kana-shi.mp3', じ: 'kana-ji.mp3', す: 'kana-su.mp3', せ: 'kana-se.mp3', そ: 'kana-so.mp3', ぞ: 'kana-zo.mp3',
  ざ: 'replacement-za.mp3', ず: 'replacement-zu.mp3', ぜ: 'kana-ze.mp3', ぢ: 'kana-ji.mp3', づ: 'replacement-zu.mp3',
  た: 'kana-ta.mp3', だ: 'kana-da.mp3', ち: 'kana-chi.mp3', つ: 'kana-tsu.mp3', て: 'kana-te.mp3', で: 'kana-de.mp3', と: 'kana-to.mp3', ど: 'kana-do.mp3',
  な: 'kana-na.mp3', に: 'kana-ni.mp3', ぬ: 'kana-nu.mp3', ね: 'kana-ne.mp3', の: 'kana-no.mp3',
  は: 'kana-ha.mp3', ば: 'kana-ba.mp3', ひ: 'kana-hi.mp3', び: 'kana-bi.mp3', ふ: 'kana-fu.mp3', へ: 'kana-he.mp3', ほ: 'kana-ho.mp3',
  ぶ: 'replacement-bu.mp3', べ: 'replacement-be.mp3', ぼ: 'kana-bo.mp3', ぱ: 'replacement-pa.mp3', ぴ: 'replacement-pi.mp3', ぷ: 'replacement-pu.mp3', ぺ: 'replacement-pe.mp3', ぽ: 'replacement-po.mp3',
  ま: 'kana-ma.mp3', み: 'kana-mi.mp3', む: 'kana-mu.mp3', め: 'kana-me.mp3', も: 'kana-mo.mp3',
  や: 'kana-ya.mp3', ゆ: 'kana-yu.mp3', よ: 'kana-yo.mp3',
  ら: 'kana-ra.mp3', り: 'kana-ri.mp3', る: 'kana-ru.mp3', れ: 'kana-re.mp3', ろ: 'kana-ro.mp3',
  わ: 'kana-wa.mp3', を: 'kana-wo.mp3', ん: 'kana-n.mp3',
  きゃ: 'yoon-kya.mp3', きゅ: 'yoon-kyu.mp3', きょ: 'yoon-kyo.mp3',
  しゃ: 'yoon-sya.mp3', しゅ: 'yoon-syu.mp3', しょ: 'yoon-syo.mp3',
  ちゃ: 'yoon-cya.mp3', ちゅ: 'yoon-cyu.mp3', ちょ: 'yoon-cyo.mp3',
  にゃ: 'yoon-nya.mp3', にゅ: 'yoon-nyu.mp3', にょ: 'yoon-nyo.mp3',
  ひゃ: 'yoon-hya.mp3', ひゅ: 'yoon-hyu.mp3', ひょ: 'yoon-hyo.mp3',
  みゃ: 'yoon-mya.mp3', みゅ: 'yoon-myu.mp3', みょ: 'yoon-myo.mp3',
  りゃ: 'yoon-rya.mp3', りゅ: 'yoon-ryu.mp3', りょ: 'yoon-ryo.mp3',
  ぎゃ: 'yoon-gya.mp3', ぎゅ: 'yoon-gyu.mp3', ぎょ: 'yoon-gyo.mp3',
  じゃ: 'yoon-zya.mp3', じゅ: 'yoon-zyu.mp3', じょ: 'yoon-zyo.mp3',
  ぢゃ: 'yoon-zya.mp3', ぢゅ: 'yoon-zyu.mp3', ぢょ: 'yoon-zyo.mp3',
  びゃ: 'yoon-bya.mp3', びゅ: 'yoon-byu.mp3', びょ: 'yoon-byo.mp3',
  ぴゃ: 'yoon-pya.mp3', ぴゅ: 'yoon-pyu.mp3', ぴょ: 'yoon-pyo.mp3',
}

function toHiragana(value: string): string {
  return [...value].map((character) => {
    const code = character.codePointAt(0) ?? 0
    return code >= 0x30a1 && code <= 0x30f6 ? String.fromCodePoint(code - 0x60) : character
  }).join('')
}

export function getKanaAudioFile(kana: string): string | undefined {
  return KANA_AUDIO[toHiragana(kana)]
}
