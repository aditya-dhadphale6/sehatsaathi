# Final submission draft — paste into Discord on 30 Dec (fill [DEMO] link)

**SehatSaathi — सेहत साथी** 🌊 Fitness/Habit track

A voice-only health companion for the people fitness apps forget: parents
and non-English users who will talk but never type. No buttons, no visible
text except सेहत साथी — a white sky and a blue ocean, because पानी ही जीवन
है. Touch anywhere and he speaks first, like a doctor: one acknowledgement,
one small step, one gentle question.

Built on Sarvam end-to-end:
- **Saaras v4** listens with language auto-detection — speak Marathi, he
  answers Marathi, across 11 Indian languages
- **Sarvam-105B Conversations** is the doctor brain (≤38 spoken words,
  vegetarian-first, never diagnoses, red-flag symptoms get a fixed
  see-a-doctor/112 reply before the model is even called)
- **Bulbul v3** speaks, sentence by sentence, so the first sentence plays
  while the rest is still synthesising
- **Mayura v1** colloquial translation behind the same API

He remembers: sleep, mood, water, activity and steps are pulled from what
you said (digits or number words, Hindi/Marathi/English), one value per
day, and the weekly report speaks your real numbers. Food questions get
today's vegetarian plate with protein grams, fitted to the clock and your
goal. Say "दोस्तों को भेजो" and he shares himself with a link that already
speaks your language; say "ऐप लगाओ" and he installs on your home screen.

- Live: https://sehatsaathi-1mnl.onrender.com (first load ~30s, free tier waking)
- Repo: https://github.com/aditya-dhadphale6/sehatsaathi
- Demo: [DEMO]
- 93-check test suite, demo mode converses end-to-end with no key

पानी ही जीवन है। No buttons. No text. Just a saathi who listens.
@SarvamAI @SarvamForDevs #BuildWithSarvam
