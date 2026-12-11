"use client";

import { useState, type FormEvent } from "react";
import type { Timeline, TimelineEntry } from "@/lib/history";

function Field({ label, value, changed }: { label: string; value: string; changed: boolean }) {
  return (
    <div className={changed ? "field changed" : "field"}>
      <span className="label">{label}</span>
      <span>{value || "none"}</span>
    </div>
  );
}

function Entry({ entry }: { entry: TimelineEntry }) {
  const changed = (name: string) => entry.changes.includes(name);
  return (
    <li className="entry">
      <div className="entry-head">
        <time>{entry.date.slice(0, 10)}</time>
        {entry.changes.map((c) => (
          <span key={c} className={`badge badge-${c.split(" ")[0].toLowerCase()}`}>{c}</span>
        ))}
      </div>
      <Field label="Registrar" value={entry.registrar ?? ""} changed={changed("Registrar")} />
      <Field label="Name servers" value={entry.nameServers.join(", ")} changed={changed("Name servers")} />
      <Field label="Registrant" value={entry.registrant ?? ""} changed={changed("Registrant")} />
      <Field label="Expires" value={entry.expires ?? ""} changed={changed("Renewed")} />
      {entry.skippedBefore > 0 && (
        <p className="skipped">
          {entry.skippedBefore} earlier {entry.skippedBefore === 1 ? "snapshot" : "snapshots"} with no changes
        </p>
      )}
    </li>
  );
}

export default function Home() {
  const [domain, setDomain] = useState("");
  const [timeline, setTimeline] = useState<Timeline | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function lookup(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setTimeline(null);

    const res = await fetch(`/api/history?domain=${encodeURIComponent(domain)}`);
    const data = await res.json();

    if (res.ok) setTimeline(data);
    else setError(data.error);
    setLoading(false);
  }

  return (
    <main>
      <h1>WHOIS history timeline</h1>
      <form onSubmit={lookup}>
        <input
          value={domain}
          onChange={(e) => setDomain(e.target.value)}
          placeholder="example.com"
          aria-label="Domain name"
        />
        <button disabled={loading || !domain}>{loading ? "Loading..." : "Show history"}</button>
      </form>

      {error && <p className="error">{error}</p>}

      {timeline && (
        <>
          <p className="summary">
            {timeline.domain}: {timeline.totalSnapshots} snapshots, {timeline.entries.length} with changes
          </p>
          <ol className="timeline">
            {timeline.entries.map((entry, i) => (
              <Entry key={i} entry={entry} />
            ))}
          </ol>
        </>
      )}
    </main>
  );
}
