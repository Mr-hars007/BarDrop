![BarDrop demo showing beat selection, live rhyme cues, and scoring](docs/bardrop-demo.gif)

https://github.com/user-attachments/assets/abf0bebe-f530-41c6-8988-bc337d04ee8f

# BarDrop

BarDrop helps rappers practise rhythm and rhyme without a separate beat player, timer or word list. Freestyle alone or challenge a friend on one device.

## Quick start

Install Node.js 24 with npm. Extract the ZIP and open the BarDrop folder in VS Code. Open a terminal in that folder.

```sh
npm ci
npm run demo
```

Open [BarDrop](http://localhost:3000). The first demo run downloads MongoDB 7.0.24 for your platform. Allow time for this download. The demo starts a real, temporary database. **When you stop the demo, it deletes all demo accounts and results.** Press Ctrl+C to stop.

If the download fails, use the persistent setup below. If you have a compatible MongoDB 7.0.24 executable, you can also set the shell variable MONGOMS_SYSTEM_BINARY to its full path for demo and test runs.

## Keep accounts and results

1. Start a local MongoDB server or create a MongoDB Atlas database.
2. Copy `.env.example` to `.env`. Set MONGODB_URI to your connection string. Include the database name. Keep credentials out of Git.
3. Run the commands below. Run the build again after you change the frontend.
4. Open [localhost on port 3000](http://localhost:3000).

```sh
npm ci
npm run build
npm start
```

Use HTTPS and set NODE_ENV to production for secure cookies on a public host. Keep the database private.

## Screen layouts

Turn your device during a round to switch between portrait and landscape. The stage resizes to fit the space between the controls. In Easy mode, the current word stays in view. On short screens, scroll through the setup options. On phones, the start button stays at the bottom.

<img src="docs/mobile.png" alt="Phone setup with round settings and beat selection" width="260"> <img src="docs/mobile-battle.png" alt="Phone battle showing the live rhyme prompt" width="260">

## Play

1. Create an account or log in. Choose Solo or Multiplayer. All four difficulty levels work in both.
2. Choose lines or minutes per player. Select a track or leave the default. The preview button auditions the style. The app draws a fresh groove for each match.
3. The app selects groups at random. Open **Choose group** only to browse, import, or pin a list. **Advanced** changes the rhyme pattern, adaptive music, DJ voice and playful roasts.
4. Select **Drop the beat**. Use headphones and allow the mic on localhost or HTTPS. After the musical count-in, rap any number of words. End each line with the highlighted word. Hard is the default and shows only the current ending.
5. Player 2 starts after three seconds. Both players get the same prompts and starting groove. The app checks each turn automatically. The higher point total wins. Equal points give a draw.
6. Open **Transcript & points** for details. Use **Advanced** on the result to fix a recognition error or mark a cue by hand before saving. Select **Save result** for history or **New set** to play again.

![Super Hard with opening and ending words](docs/extreme.png)

## Automatic review

The browser loads the small US English Vosk model (about 40 MiB) and Google BERT-Tiny (4.5 MiB) from this app. No API key is necessary. A microphone worklet starts sending samples to the local decoder at the first beat of the verse. Each recognized word goes to the line that contains its midpoint. The timestamps follow actual tempo changes. A missing mic or decoder gives practice mode. If a turn has no detected words, the app withholds the winner until the score is corrected.

- A missed cue gives zero points and breaks the chain. A correct cue gives one point. A manually marked cue without text gives one point and cannot extend a story.
- BERT-Tiny estimates how well the words fit in context. The app masks one word at a time and checks the probability of its first token. It uses the first 20 words for this estimate. The game awards up to four extra points per line.
- The game checks up to four recent lines for callbacks and repeated patterns. The sentence-pair head uses up to 24 previous word pieces. Short continuations use the previous line. The combo advances through 1×, 2×, 3× and 5×. The fourth connected line reaches the cap. A repeated frame such as “I had a …” resets the multiplier and gives only the cue point.
- The line total equals the cue point plus word-fit points, multiplied by the combo. The player with more total points wins. For fair play, use the same scoring method for both players. The server stores the correct cue count, total points and best combo. Lyrics stay in the browser.

The [story example](public/story.csv) provides four cue words. The app normally shuffles them. The model test uses fixed text for reproducible scores.

| Example | Score in the test |
| --- | --- |
| Aeroplane by cat | 1 point |
| I had a cat | 4 points |
| I had a cat / Cat sat / On a mat / With a hat | 37 points, best combo 5× |
| I had a cat / I had a mat / I also had a hat | 6 points, best combo 1× |

![Automatic review in a browser test](docs/story.png)

This is a context estimate for a game. It cannot establish truth or fully understand a story. Slang, unusual names, metaphors and surprising imagery can receive low scores. The app does not apply a grammar checklist. Clear text to score a cue manually. If WebAssembly fails, the game keeps cue-only scoring. See [model credits and changes](public/model/NOTICE.md).

## Difficulty and patterns

| Level | Visible prompt |
| --- | --- |
| Easy | Scroll through every ending. The active line moves into view. Make up all the missing lyrics. |
| Medium | See the current ending and the next ending. |
| Hard | See only the current ending. |
| Super Hard | The app draws a random first and last word at each line boundary. Use both in order. |

| Easy | Medium | Hard |
| :---: | :---: | :---: |
| <img src="docs/easy.png" alt="Easy mode showing all rhyme cues" width="135"> | <img src="docs/medium.png" alt="Medium mode showing the current and next cues" width="260"> | <img src="docs/hard.png" alt="Hard mode showing only the current cue" width="260"> |

Auto mix switches the pattern every four lines. Easy focuses on simple rhymes and topics. Medium adds alternating and near rhymes. Hard adds mirror rhymes and chaos. You can choose a pattern directly. Super Hard always uses Chaos.

| Pattern | Example |
| --- | --- |
| Rhyme run | cat, mat, sat, hat |
| Near rhymes | cat, map, hand, clap |
| Double take | cat, cat, mat, mat |
| Related words | red, yellow, green, blue |
| Pairs AABB | cat, rat, night, light |
| Alternating ABAB | cat, night, rat, light |
| Mirror ABBA | cat, night, light, rat |
| Chaos | bell, flood, cut, taxi |

## Word bank and CSV imports

![Search results for cat](docs/bank.png)

The [English list](public/english-rhymes.csv) contains 15,398 distinct words across 2,392 pronunciation groups. Built-in words range from 3 to 14 letters. See the [data sources and licence](docs/licenses/WORDS.md).

1. Open **Choose group** on the setup screen. Search for a word such as cat. Filter by length. Select **Use group** to practise the displayed group.
2. To add words, download the [sample CSV](public/sample-words.csv). Save your file as UTF-8. Use a word column and an optional rhyme column.
3. Select **Import CSV**. Select **Use my CSV** to practise your personal words. To return to mixed prompts, select **Use random groups**.

```csv
word,rhyme
snapback,back
payback,back
miccheck,deck
```

Use a known word as the rhyme anchor, or enter the same new label on several rows. If you omit the anchor, the app uses the built-in pronunciation for known words. It groups unknown words by their last three letters. Check those groups for pronunciation errors.

One entry can have 1 to 20 English letters. The upload limit is 2 MB and 20,000 rows. Each account holds up to 20,000 personal words. Uploads merge by lowercase spelling. The last row for a duplicate wins. An invalid row cancels the batch. The demo database clears on exit. Use the persistent setup to keep personal lists.

In the automatic pronunciation groups, Easy uses up to 6 letters, Medium up to 9 and Hard or Super Hard up to 14. Related words and near rhymes use separate curated lists. A selected group or CSV overrides the usual length limit. If there are fewer words than lines, the game reshuffles after each pass. Custom selection is unavailable in Super Hard.

## Follow my flow

The app follows your voice by default. You can turn this off in Advanced without disabling automatic scoring.

- Every 40 ms, the browser measures volume and estimates vocal pitch. A higher register opens the filter. A louder voice lowers the melody level.
- The last 2.5 seconds of volume changes give a rough measure of delivery speed. In line mode, the tempo adjusts gradually at bar boundaries. It stays within about 5.5% of the original BPM. In minute mode, the tempo is fixed. Drum accents, tone and melody can still change.
- With a regular rhythm, the app estimates when the next vocal accent will occur. It makes room for that accent and the target rhyme. It allows more time for some longer words. It does not predict free-form lyrics.
- The analyser and speech recognizer use the same microphone stream. No microphone audio or lyrics go to the app server. The browser releases the stream after the last turn.

## Sound and motion

Each of five tracks has eight kick patterns and eight hat patterns. These give 320 arrangements across the five styles. The groove changes every four lines. The canvas changes scenes every two lines. Ten drawing routines include rotating orbits, polygon tunnels, a perspective grid, particles, meters and record arcs. Six densities, two directions and two speeds give 240 procedural variants. Reduced motion keeps the background still.

The DJ uses 201 pre-rendered neural speech clips, including 126 reactions and 24 endings. This gives 3,024 two-part result combinations. The first call depends on the style or uses a general opening. Calls during the countdown must fit before the verse. Results depend on the winner, cue count or story combo. A filtered echo follows the beat. There are no crowd or breathing samples. The DJ uses the original automatic score. Edits do not replay the announcement.

## How it works

| File | Function |
| --- | --- |
| src/main.jsx | React views for accounts, setup, live turns, review, results and history. React state controls the turn sequence. |
| src/session.js | Coordinate mic access, countdown, turns, automatic review and cleanup. |
| src/recognition.js and public/verse-input.js | Capture the verse locally and match words to line times. |
| server/speech.js | Serve the pinned Vosk client and its separate worker. The worker needs dynamic code generation. Test the worker extraction again before upgrading vosk-browser. |
| src/dj.js and src/calls.json | Choose clips and schedule speech and delay on the audio clock. |
| src/patterns.js and src/visuals.js | Vary the rhythm and draw the live stage. |
| src/music.js | Web Audio creates the kick, snare, hats, bass, chords and melody. A scheduler prepares notes 160 ms ahead. |
| src/bank.js and src/WordBank.jsx | Merge personal words, search groups and choose practice words. |
| server/words.js | Parse CSV, validate the batch and save each account’s list with a revision check. |
| src/judge.js and src/model.js | Run the pretrained model locally and calculate the combo and bonus. |
| src/Review.jsx | Edit line transcripts and show per-line points. |
| src/voice.js | Measures level, pitch and vocal attacks. Estimates the next accent. |
| src/synth.js | Creates the resonant acid bass, pitch slides and electronic plucks. |
| src/Stage.jsx | Coordinates animation, progress, resizing and reduced motion. |
| src/displayClock.js | Smooth the stage animation between audio updates. |
| src/lyrics.js | Chooses rhyme schemes and checks the ending and optional opening word. |
| rules.js | Shares tempo settings, line counts and score constraints between React and Express. |
| server/app.js | Express API, input validation, rate limits, session checks and MongoDB operations. |
| server/index.js | Connects to MongoDB and serves the Vite build and API on one port. |
| server/demo.js | Starts a temporary MongoDB process for local practice. |

The audio clock controls the word changes and stage animation. React updates the lyrics on cue changes. This prevents small frame delays from adding up. Each line lasts eight beats. At 104 BPM, one minute gives 13 lines. The count-in is extra. The last line in an odd-length round has no partner.

| Original instrumental | Style | BPM |
| --- | --- | --- |
| Acid Circuit | Acid house | 128 |
| Neon Relay | Electronic | 112 |
| Midnight Run | Boom bap | 88 |
| Heat Check | Trap | 104 |
| After Hours | UK garage | 120 |

The browser synthesises all music. The DJ uses bundled MP3 clips. No streaming key is necessary. Fontsource supplies Anton and Space Grotesk. Lucide supplies the icons.

## API and storage

| Method and path | Input or output |
| --- | --- |
| POST /api/register and /api/login | Send name and password as JSON. Receive the stage name and an HTTP-only session cookie. |
| GET /api/me | Get the signed-in stage name. |
| POST /api/logout | Send an empty JSON object to clear the session. |
| GET /api/words | Return personal words for this session. |
| POST /api/words | Send UTF-8 text/csv. Receive the merged items and counts. |
| POST /api/rounds | Send mode, difficulty, pattern, beat index, unit, length and scores. Optional points and combos arrays carry the lyric results. A successful write returns 201. |
| GET /api/rounds | Get the latest 20 results for this account, newest first. |

MongoDB stores users with a unique case-insensitive name key and a salted scrypt password hash. Sessions store a token digest and expire after 24 hours. The API takes the owner of a round from the session. It rejects invalid settings, out-of-range scores and incorrect player counts. Errors include 400 for bad input, 401 for missing or invalid credentials, 409 for a name conflict and 429 for too many login attempts.

## Tests and limits

Run `npm test`. Node's test runner and Supertest check timing, prompts, word matching, score validation, authentication, database writes, account isolation, CSV validation, word grouping, model inference, combo scoring and logout. The API test starts an isolated MongoDB process. It uses the same binary download as the demo.

Browser checks used Chromium, synthetic speech and a local MongoDB process. To repeat the workflow, choose four lines and Multiplayer. Check the second countdown, the transcript, the result and history. Repeat with the mic disabled and use Advanced to mark hits.

- Multiplayer runs on one device. Player 2 shares the signed-in account's history.
- Fast delivery, accents, noise, headphones with poor microphones and uncommon CSV words can cause recognition errors. A test clip saying “cat sat” was heard as “get sad”. Speech recognition with a live rapper still needs a test. Use Advanced for corrections.
- Keep the tab active. Model loading and processing can take longer on phones. Site storage restrictions can prevent model caching. Use a recent Chromium browser.
- Scores are calculated on the client and can be edited. The server validates ranges only. This is a practice game.
- The demo and tests need a MongoDB executable. The demo database is temporary.

## AI development experience

OpenAI Codex assisted with the implementation, debugging and test runs. Code0 use is pending. The workspace recommends the extension. See the [Code0 activity guide](CODE0.md) for four proposed tasks. Replace this paragraph with verified Code0 activities before submission.
