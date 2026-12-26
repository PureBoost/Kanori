# Kanori

**Your journey into Japanese.**

Kanori is a free, open-source Japanese learning platform, starting with Kana. It runs entirely in the browser: no account, backend, ads, subscription, or paid API. Learning history and settings stay on the device and can be exported or imported from Settings.

## Features

- Complete Hiragana and Katakana charts: basic kana, dakuten, handakuten, and yōon combinations.
- Custom character sets and reference charts.
- Practice, Test, and Listening sessions with typed or multiple-choice answers.
- Dedicated spaces for Numbers, Vocabulary, Kanji, Grammar, Reading, and general Listening, coming soon.
- Recorded Japanese pronunciation, with a Japanese browser-voice fallback when necessary.
- Local progress, per-character mastery, weak-character practice, streaks, daily activity, and session history.
- Light and dark themes, responsive layouts, and an installable offline-capable app shell.

## License

Kanori's source code is released under the [GNU General Public License v3.0](LICENSE) (GPL-3.0-only). The pronunciation recordings in `public/audio/` are excluded and are subject to the permission described below; they are not included in the repository.

If you build something using Kanori, please credit the project and link back to my website.

## Pronunciation Audio

Hiragana and katakana pronunciation recordings by [Fun Japanese Learning](https://funjapaneselearning.com/), used with explicit permission.

These recordings are excluded from Kanori's open-source licence. Permission is granted specifically for use within Kanori as a free Japanese learning website. Technical adjustments, including volume normalization and file format conversion, are permitted.

Separate redistribution, commercial use, AI training, and voice cloning are not permitted. See [AUDIO_CREDITS.md](AUDIO_CREDITS.md).

## Development

Requires Node.js 20.19+ (or 22.12+) and npm.

```sh
npm ci
npm run dev
```

To validate a production build locally:

```sh
npm run build
npm run preview
npm run lint
```

The licensed recordings are not included in the repository. When recordings are unavailable, Kanori uses a Japanese browser voice where available.

## Privacy and offline use

Progress is stored in `localStorage` in the same browser; clearing site data removes it. Use **Settings → Export progress** before moving devices. Pronunciation uses recordings where available and may fall back to a Japanese voice on the device.

