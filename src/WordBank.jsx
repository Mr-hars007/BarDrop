import React, { useRef, useState } from "react";
import { BookOpen, Upload, X } from "lucide-react";
export function WordBank({
  bank,
  loadingError,
  onImport,
  choose,
  extreme,
  reset,
}) {
  const dialog = useRef(null),
    file = useRef(null);
  const [query, search] = useState(""),
    [size, filter] = useState("all"),
    [page, turn] = useState(0);
  const [notice, report] = useState(""),
    [busy, wait] = useState(false);
  const q = query.trim().toLowerCase();
  const rows = bank.groups
    .map((group) =>
      size === "all"
        ? group
        : group.filter((word) =>
            size === "short"
              ? word.length <= 5
              : size === "medium"
                ? word.length >= 6 && word.length <= 8
                : word.length >= 9,
          ),
    )
    .filter((g) => g.length && (!q || g.some((w) => w.includes(q))));
  if (q) rows.sort((a, b) => Number(b.includes(q)) - Number(a.includes(q)));
  function pick(list) {
    choose(list);
    dialog.current.close();
  }
  async function upload(event) {
    const item = event.target.files[0];
    event.target.value = "";
    if (!item) return;
    if (item.size > 2097152) return report("Choose a file under 2 MB.");
    wait(true);
    try {
      const res = await fetch("/api/words", {
        method: "POST",
        headers: { "Content-Type": "text/csv" },
        body: await item.text(),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      onImport(data.items);
      report(
        data.added + " added · " + data.updated + " existing words updated.",
      );
      search(data.items.at(-1).word);
      filter("all");
      turn(0);
    } catch (e) {
      report(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="bank">
      <button onClick={() => dialog.current.showModal()}>
        <BookOpen />
        Choose group{" "}
      </button>
      {loadingError && <p role="alert">{loadingError}</p>}
      <dialog ref={dialog} aria-label="Word bank">
        <div className="row">
          <small>
            {bank.count.toLocaleString("en-US")} words ·{" "}
            {bank.groups.length.toLocaleString("en-US")} groups
          </small>
          <button
            aria-label="Close word bank"
            onClick={() => dialog.current.close()}
          >
            <X />
          </button>
        </div>
        <h2>WORD BANK</h2>
        <button
          onClick={() => {
            reset();
            dialog.current.close();
          }}
        >
          Use random groups
        </button>
        <p>
          Find a word to see its rhymes. Use a group to practise those endings.
        </p>
        <div className="banktools">
          <input
            type="search"
            aria-label="Find a word"
            placeholder="Try cat, blue or night"
            value={query}
            onChange={(e) => {
              search(e.target.value);
              turn(0);
            }}
          />
          <select
            aria-label="Word length"
            value={size}
            onChange={(e) => {
              filter(e.target.value);
              turn(0);
            }}
          >
            <option value="all">All lengths</option>
            <option value="short">1–5 letters</option>
            <option value="medium">6–8 letters</option>
            <option value="long">9+ letters</option>
          </select>
        </div>
        <div className="banktools">
          <button disabled={busy} onClick={() => file.current.click()}>
            <Upload />
            {busy ? "Importing…" : "Import CSV"}
          </button>
          <input
            hidden
            type="file"
            aria-label="CSV file"
            accept=".csv,text/csv"
            ref={file}
            onChange={upload}
          />
          <a href="/sample-words.csv" download>
            Sample CSV
          </a>
          <a href="/english-rhymes.csv" download>
            English list
          </a>
          <button
            disabled={extreme || !bank.personal.length || busy}
            onClick={() => pick(bank.personal)}
          >
            Use my CSV ({bank.personal.length})
          </button>
        </div>
        <p>
          Use a <b>word</b> column. Add a <b>rhyme</b> column for a matching
          word or group name. Up to 20,000 words per account.
        </p>
        {notice && <p role="status">{notice}</p>}
        {extreme && (
          <p>Switch to Easy, Medium or Hard to practise one group.</p>
        )}
        {!rows.length && <p>No matching words. Try another length.</p>}
        {rows.slice(page * 6, page * 6 + 6).map((g) => (
          <section className="family" key={g[0]}>
            <div>
              {g.map((w) => (
                <span className={w === q ? "match" : ""} key={w}>
                  {w}
                </span>
              ))}
            </div>
            <button disabled={extreme || busy} onClick={() => pick(g)}>
              Use group
            </button>
          </section>
        ))}
        {rows.length > 0 && (
          <div className="row">
            <button disabled={!page} onClick={() => turn(page - 1)}>
              Previous
            </button>
            {page + 1} / {Math.ceil(rows.length / 6)}
            <button
              disabled={(page + 1) * 6 >= rows.length}
              onClick={() => turn(page + 1)}
            >
              Next
            </button>
          </div>
        )}
      </dialog>
    </div>
  );
}
