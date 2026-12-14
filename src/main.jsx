import { Review } from "./Review.jsx";
import { WordBank } from "./WordBank.jsx";
import { buildBank, deal } from "./bank.js";
import { hints, Sheet, Pair } from "./Challenge.jsx";
import { Stage } from "./Stage.jsx";
import { session, score, warmUp } from "./session.js";
import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  AudioLines,
  ArrowRight,
  History,
  LogOut,
  Mic2,
  Users,
  Play,
  Pause,
  Check,
  Volume2,
  X,
  Disc3,
} from "lucide-react";
import "@fontsource/anton/latin-400.css";
import "@fontsource-variable/space-grotesk/index.css";
import "./style.css";
import "./viewport.css";
import { beats, levels, patterns, lineCount } from "../rules.js";
import { play } from "./music.js";
import { prompts, chaosDraw } from "./lyrics.js";

async function api(path, body) {
  const res = await fetch(
    "/api/" + path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {},
  );
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}
function RecordArt() {
  return (
    <div className="record" aria-hidden="true">
      <div>
        <AudioLines size={45} />
        <b>BD • 01</b>
      </div>
    </div>
  );
}
function App() {
  const [name, user] = useState(null),
    [history, show] = useState(null),
    [err, error] = useState(""),
    [busy, set] = useState(false),
    [join, toggle] = useState(true);
  useEffect(() => {
    api("me")
      .then((d) => user(d.name))
      .catch(() => user(""));
  }, []);
  async function action(fn) {
    error("");
    set(true);
    try {
      await fn();
    } catch (e) {
      error(e.message);
    } finally {
      set(false);
    }
  }
  if (name === null) return <main>Loading…</main>;
  return (
    <>
      <header>
        <strong>
          <AudioLines strokeWidth={3} />
          BARDROP
        </strong>
        {name && (
          <>
            <button
              disabled={busy}
              onClick={() => action(async () => show(await api("rounds")))}
            >
              <History />
              History
            </button>
            <span className="avatar">{name}</span>
            <button
              aria-label="Log out"
              disabled={busy}
              onClick={() =>
                action(async () => {
                  await api("logout", {});
                  user("");
                })
              }
            >
              <LogOut />
            </button>
          </>
        )}
      </header>
      <main>
        {err && <p role="alert">{err}</p>}
        {!name ? (
          <section className="auth">
            <div className="poster">
              <small>FREESTYLE STUDIO / VOL. 03</small>
              <h1>
                OWN THE
                <br />
                MIC.
              </h1>
              <RecordArt />
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const body = Object.fromEntries(new FormData(e.target));
                action(async () =>
                  user((await api(join ? "register" : "login", body)).name),
                );
              }}
            >
              <small>BACKSTAGE PASS</small>
              <h2>{join ? "CREATE ACCOUNT" : "LOG IN"}</h2>
              <p>Find your flow. Land the rhyme. Battle a friend or go solo.</p>
              <label>
                Stage name
                <input
                  name="name"
                  required
                  pattern="[A-Za-z0-9_]{3,18}"
                  placeholder="3–18 letters, digits or _"
                  autoComplete="username"
                />
              </label>
              <label>
                Password
                <input
                  type="password"
                  name="password"
                  required
                  minLength={8}
                  maxLength={128}
                  placeholder="At least 8 characters"
                  autoComplete={join ? "new-password" : "current-password"}
                />
              </label>
              <button className="go" disabled={busy}>
                {join ? "Create account" : "Log in"}
                <ArrowRight />
              </button>
              <button
                type="button"
                onClick={() => {
                  error("");
                  toggle(!join);
                }}
              >
                {join ? "Have an account? Log in" : "Create an account"}
              </button>
            </form>
          </section>
        ) : (
          <Studio name={name} />
        )}
        {history && (
          <div className="shade">
            <section className="dialog">
              <button aria-label="Close" onClick={() => show(null)}>
                <X />
              </button>
              <h2>LAST 20 SETS</h2>
              {!history.length && <p>Save a round to see it here.</p>}
              {history.map((r) => (
                <p className="row" key={r._id}>
                  {new Date(r.date).toLocaleDateString()} · {beats[r.beat].name}{" "}
                  · {r.mode} · {levels[r.difficulty ?? "medium"]} ·{" "}
                  {patterns[r.pattern ?? "pairs"]}
                  <b>
                    {r.points
                      ? r.points.join(" vs ") +
                        " pts · " +
                        r.combos.join("× / ") +
                        "×"
                      : r.scores.join(" vs ") + " / " + lineCount(r)}
                  </b>
                </p>
              ))}
            </section>
          </div>
        )}
      </main>
    </>
  );
}
function Studio({ name }) {
  const [bank, updateBank] = useState(() => buildBank());
  const [bankError, bankMessage] = useState("");
  const [practice, pin] = useState([]);
  const changed = useRef(false);
  useEffect(() => {
    api("words")
      .then((rows) => {
        if (!changed.current) updateBank(buildBank(rows));
      })
      .catch(() =>
        bankMessage("Personal words could not load. Reload to retry."),
      );
  }, []);
  const [difficulty, setDifficulty] = useState("hard");
  const [choice, setPattern] = useState("auto");
  const extreme = difficulty === "extreme";
  const pattern = extreme ? "chaos" : choice;
  const [adapt, setAdapt] = useState(true);
  const [mode, modeSet] = useState("solo"),
    [beat, pick] = useState(3),
    [preview, listen] = useState(null),
    [unit, units] = useState("lines"),
    [length, size] = useState(8),
    [volume, level] = useState(0.58);

  const [phase, stage] = useState("setup"),
    [live, setLive] = useState(null),
    [ratings, results] = useState([]),
    [msg, say] = useState(""),
    [dj, setDJ] = useState(true),
    [roasts, setRoasts] = useState(true),
    [review, select] = useState(null),
    [draft, change] = useState(null),
    [saving, save] = useState(false);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [phase, review]);
  const sound = useRef(),
    serial = useRef(0);
  const config = { mode, beat, unit, length, difficulty, pattern },
    n = lineCount(config),
    duel = mode === "duel";
  function stop() {
    sound.current?.stop();
    sound.current = null;
  }
  function reset() {
    serial.current++;
    stop();
    setLive(null);
    stage("setup");
    say("");
    select(null);
    save(false);
  }
  useEffect(() => {
    warmUp();
    return stop;
  }, []);
  function start() {
    stop();
    listen(null);
    stage("loading");
    say("");
    sound.current = session(
      {
        ...config,
        volume,
        adapt,
        host: dj,
        roasts,
        n,
        words: extreme
          ? []
          : pattern === "custom"
            ? deal(practice, n)
            : prompts(n, pattern, difficulty, bank),
        openers: [],
        draw: extreme ? chaosDraw(bank) : null,
      },
      {
        live(data) {
          setLive(data);
          stage("live");
        },
        wait() {
          stage("checking");
        },
        finish(data) {
          results(data);
          stage("result");
        },
        error() {
          reset();
          say("Could not run this set. Check your audio device and try again.");
        },
      },
    );
  }
  async function store() {
    const id = serial.current;
    save(true);
    try {
      await api("rounds", {
        ...config,
        scores: ratings.map((r) => r.count),
        points: ratings.map((r) => r.points),
        combos: ratings.map((r) => r.best),
      });
      if (id === serial.current) say("Saved to history.");
    } catch (e) {
      if (id === serial.current) say(e.message);
    } finally {
      if (id === serial.current) save(false);
    }
  }
  const {
    pos: position = -4,
    track,
    words = [],
    openers = [],
    index = 0,
    automatic,
  } = live || {};
  const player = index ? "Player 2" : duel ? "Player 1" : name;
  const status = automatic ? "Auto score" : "Practice · check mic";
  const bpm = track && Math.round(track.bpm());
  const i = Math.max(0, Math.floor(position / 8));
  const mixer = (
    <label className="mix">
      <Volume2 />
      <input
        aria-label="Beat volume"
        type="range"
        min="0"
        max="1"
        step=".01"
        value={volume}
        onChange={(e) => {
          level(+e.target.value);
          sound.current?.volume(+e.target.value);
        }}
      />
    </label>
  );
  if (phase === "live")
    return (
      <section className="panel live" style={{ "--ink": beats[beat].color }}>
        <div className="row">
          <small>ON MIC / {player}</small>
          <span className="signal">{status}</span>
          <button onClick={reset}>
            Quit <X />
          </button>
        </div>
        <p>
          {beats[beat].name} · {bpm} BPM · {levels[difficulty]} · Line {i + 1} /{" "}
          {n}
        </p>
        <Stage
          count={n}
          position={position}
          word={words[i]}
          color={beats[beat].color}
          track={track}
        >
          {difficulty === "easy" ? (
            <Sheet words={words} index={i} />
          ) : extreme ? (
            <Pair first={openers[i]} last={words[i]} index={i} />
          ) : null}
        </Stage>
        {difficulty === "medium" && (
          <p
            className="upnext"
            style={{ visibility: position < 0 ? "hidden" : "visible" }}
            key={i}
          >
            {i + 1 < n ? (
              <>
                Up next · <b>{words[i + 1]}</b>
              </>
            ) : (
              "Last line"
            )}
          </p>
        )}
        <div className="row">
          {mixer}
          {duel ? "Multiplayer" : "Solo"} ·{" "}
          {position < 0
            ? "Get ready"
            : extreme
              ? "Start → End"
              : "Land the last word"}
        </div>
      </section>
    );

  if (phase === "loading" || phase === "checking")
    return (
      <section className="panel interlude">
        <small>BARDROP / {duel ? "BATTLE" : "SOLO"}</small>
        <h2>{phase === "loading" ? "SOUND CHECK" : "SCORING THE SET"}</h2>
        <p>
          {phase === "loading"
            ? "Allow microphone access for automatic scoring. The first load can take a moment."
            : "Checking cues and connected lines on this device."}
        </p>
        <button onClick={reset}>
          Cancel <X />
        </button>
      </section>
    );
  if (review !== null)
    return (
      <section className="panel review">
        <div className="row">
          <small>ADVANCED / PLAYER {review + 1}</small>
          <button onClick={() => select(null)}>
            Cancel <X />
          </button>
        </div>
        <Review
          words={words}
          openers={openers}
          lines={draft.lines}
          hits={draft.hits}
          edit={(lines) => change((d) => ({ ...d, lines }))}
          mark={(hits) => change((d) => ({ ...d, hits }))}
          confirm={(rating) => {
            results(
              ratings.map((r, k) =>
                k === review
                  ? {
                      ...score(draft.lines, draft.hits, rating),
                      confirmed: true,
                    }
                  : r,
              ),
            );
            select(null);
          }}
        />
      </section>
    );
  if (phase === "result") {
    const valid = ratings.every((r) => r.heard || r.confirmed),
      [a, b] = ratings,
      saved = msg === "Saved to history.";
    return (
      <section className="panel results">
        <small>
          {levels[difficulty]} / {beats[beat].name} /{" "}
          {duel ? "Multiplayer" : "Solo"}
        </small>
        <h2>
          {!valid
            ? "UNSCORED"
            : !b
              ? "SET COMPLETE"
              : a.points === b.points
                ? "DRAW"
                : a.points > b.points
                  ? "PLAYER 1 WINS"
                  : "PLAYER 2 WINS"}
        </h2>
        {!valid && (
          <p>
            No speech detected for at least one turn. Check the mic or use
            Advanced to correct the result.
          </p>
        )}
        <div className="scores">
          {ratings.map((r, k) => (
            <article key={k}>
              <div className="row">
                <b>{duel ? "Player " + (k + 1) : name}</b>
                <strong>{r.points} pts</strong>
              </div>
              <p>
                {r.count} / {n} cues · Best combo {r.best}×{" "}
                {r.heard && !r.rows && " · Cue points only"}
              </p>
              <details>
                <summary>Transcript & points</summary>
                {r.lines.map((line, j) => (
                  <div className="trans" key={j}>
                    <b>
                      {openers[j] && openers[j] + " → "}
                      {words[j]}
                    </b>
                    <span>{line || "—"}</span>
                    <span>
                      {r.rows?.[j]?.reason} +
                      {r.rows?.[j]?.points ?? Number(r.hits[j])}
                    </span>
                  </div>
                ))}
              </details>
              {!saved && (
                <button
                  disabled={saving}
                  onClick={() => {
                    stop();
                    change(r);
                    select(k);
                  }}
                >
                  Advanced
                </button>
              )}
            </article>
          ))}
        </div>
        <p>{msg}</p>
        <div className="row">
          {valid && !saved && (
            <button disabled={saving} onClick={store}>
              Save result <Check />
            </button>
          )}
          <button className="go" onClick={reset}>
            New set <ArrowRight />
          </button>
        </div>
      </section>
    );
  }
  return (
    <div className="studio">
      <div
        className={"poster banner " + (preview !== null ? "playing" : "")}
        style={{ "--ink": beats[beat].color }}
      >
        <small>FREESTYLE STUDIO / VOL. 03</small>
        <h1>
          BUILD <span>YOUR SET</span>
        </h1>
        <RecordArt />
      </div>

      {msg && <p role="alert">{msg}</p>}
      <div className="grid">
        <section>
          <h3>
            <em>01</em> Players
          </h3>
          <div className="modes">
            {["solo", "duel"].map((m, j) => (
              <button
                key={m}
                aria-pressed={mode === m}
                onClick={() => modeSet(m)}
              >
                {j ? <Users /> : <Mic2 />}
                <b>{j ? "Multiplayer" : "Solo"}</b>
                {j ? "2 players · 1 device" : "Freestyle practice"}
              </button>
            ))}
          </div>

          <h3>
            <em>02</em> Difficulty
          </h3>
          <div className="sizes difficulty">
            {Object.entries(levels).map(([id, label]) => (
              <button
                key={id}
                aria-pressed={id === difficulty}
                onClick={() => setDifficulty(id)}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="hint">{hints[difficulty]}</p>
          <h3>
            <em>03</em> Round length
          </h3>
          <div className="tabs">
            {["lines", "minutes"].map((u) => (
              <button
                key={u}
                aria-pressed={unit === u}
                onClick={() => {
                  units(u);
                  size(u === "lines" ? 8 : 1);
                }}
              >
                {u}
              </button>
            ))}
          </div>
          <div className="sizes">
            {(unit === "lines" ? [4, 8, 16, 32] : [1, 2, 3, 5]).map((x) => (
              <button
                key={x}
                aria-pressed={length === x}
                onClick={() => size(x)}
              >
                {x}
              </button>
            ))}
          </div>
        </section>
        <section>
          <h3>
            <em>04</em> Pick a beat {mixer}
          </h3>
          {[3, 4, 0, 1, 2]
            .map((j) => [beats[j], j])
            .map(([b, j]) => (
              <div
                className={
                  "beat " +
                  (beat === j ? "active" : "") +
                  (preview === j ? " playing" : "")
                }
                key={j}
                style={{ "--art": b.color }}
              >
                <button
                  className="cover"
                  aria-label={"Preview " + b.name}
                  onClick={() => {
                    stop();
                    pick(j);
                    listen(preview === j ? null : j);
                    if (preview !== j)
                      sound.current = play(j, Infinity, volume);
                  }}
                >
                  {preview === j ? <Pause /> : <Play fill="currentColor" />}
                </button>
                <button
                  className="track"
                  onClick={() => {
                    if (j !== beat) {
                      stop();
                      listen(null);
                    }
                    pick(j);
                  }}
                >
                  <div>
                    <b>{b.name}</b>
                    {b.style} · {b.bpm} BPM
                  </div>
                  <span className="wave">
                    {Array.from({ length: 28 }, (_, k) => (
                      <i
                        key={k}
                        style={{
                          animationDelay: -k * 0.071 + "s",
                          height:
                            5 +
                            Math.abs(
                              Math.sin(k * 123.1 + j) * Math.cos(k * 0.4),
                            ) *
                              30,
                        }}
                      />
                    ))}
                  </span>
                  {j === beat ? <Check /> : <Disc3 />}
                </button>
              </div>
            ))}
        </section>
      </div>

      <div className="extras">
        <WordBank
          reset={() => {
            pin([]);
            setPattern("auto");
          }}
          bank={bank}
          extreme={extreme}
          loadingError={bankError}
          onImport={(rows) => {
            changed.current = true;
            bankMessage("");
            updateBank(buildBank(rows));
            pin([]);
            if (choice === "custom") setPattern("auto");
          }}
          choose={(words) => {
            pin(words);
            setPattern("custom");
          }}
        />

        <details>
          <summary>Advanced</summary>
          <label>
            Pattern{" "}
            <select
              value={pattern}
              disabled={extreme}
              onChange={(e) => setPattern(e.target.value)}
            >
              {Object.entries(patterns)
                .filter(([id]) => id !== "custom" || practice.length)
                .map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
            </select>
          </label>
          {[
            ["Follow my flow", adapt, setAdapt],
            ["DJ voice", dj, setDJ],
            ["Playful roasts", roasts, setRoasts],
          ].map(([label, val, fn]) => (
            <label className="voice" key={label}>
              <input
                type="checkbox"
                checked={val}
                onChange={(e) => fn(e.target.checked)}
              />
              {label}
            </label>
          ))}
        </details>
        <span>
          {choice === "custom" && !extreme ? "Custom group · " : ""}On-device
          mic scoring · Use headphones
        </span>
      </div>
      <div className="footer">
        <div>
          <b>
            {n} lines · {adapt && unit === "lines" ? "≈ " : ""}
            {Math.round((n * 480) / beats[beat].bpm)} sec {duel ? "each" : ""}
          </b>
          <br />
          {extreme
            ? "Use the first word on beat one and the last on beat eight."
            : "End each line with the highlighted word."}
        </div>
        <button className="go" onClick={() => start()}>
          Drop the beat <ArrowRight />
        </button>
      </div>
    </div>
  );
}
createRoot(document.querySelector("#root")).render(<App />);
