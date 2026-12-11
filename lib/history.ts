// Turns raw WHOIS history records into a short timeline:
// one entry per snapshot where something actually changed.

type RecordPart = {
  expiry_date?: string;
  domain_registrar?: { registrar_name?: string };
  name_servers?: string[];
};

export type RawRecord = RecordPart & {
  num: number;
  query_time?: string;
  registrant_contact?: { name?: string; company?: string };
  registry_data?: RecordPart;
};

export type Snapshot = {
  date: string;
  registrar: string | null;
  nameServers: string[];
  registrant: string | null;
  expires: string | null;
};

export type TimelineEntry = Snapshot & {
  changes: string[];
  skippedBefore: number;
};

export type Timeline = {
  domain: string;
  totalSnapshots: number;
  entries: TimelineEntry[];
};

const PRIVACY = /redacted|privacy|withheld|gdpr|domains by proxy|whoisguard/i;

function registrarName(name?: string): string | null {
  if (!name?.trim()) return null;
  // Same registrar, different spelling: "MarkMonitor, Inc" vs "Markmonitor Inc"
  return name.trim().replace(/,/g, "").replace(/\s+/g, " ").toLowerCase();
}

function registrantName(contact?: { name?: string; company?: string }): string | null {
  const value = (contact?.company || contact?.name || "").trim();
  if (!value) return null;
  return PRIVACY.test(value) ? "Hidden (privacy)" : value;
}

function toSnapshot(raw: RawRecord, useRegistry: boolean): Snapshot {
  // For .com and .net the registry is the source of truth for name servers and
  // expiry, so we read those from registry_data. Contacts come from registrant_contact.
  const source = useRegistry ? raw.registry_data : raw;
  return {
    date: raw.query_time ?? "undated",
    registrar: registrarName(
      source?.domain_registrar?.registrar_name ?? raw.domain_registrar?.registrar_name,
    ),
    nameServers: (source?.name_servers ?? []).map((ns) => ns.toLowerCase()).sort(),
    registrant: registrantName(raw.registrant_contact),
    expires: source?.expiry_date ?? null,
  };
}

export function buildTimeline(domain: string, records: RawRecord[]): Timeline {
  const useRegistry = records.some((r) => r.registry_data);
  const ordered = [...records].sort(
    (a, b) => Number(!!a.query_time) - Number(!!b.query_time) || a.num - b.num,
  );

  const entries: TimelineEntry[] = [];
  let known: Snapshot | null = null;
  let skipped = 0;

  for (const raw of ordered) {
    const snap = toSnapshot(raw, useRegistry);

    // Missing values mean "no data in this record", not "removed".
    const current: Snapshot = {
      date: snap.date,
      registrar: snap.registrar ?? known?.registrar ?? null,
      nameServers: snap.nameServers.length ? snap.nameServers : known?.nameServers ?? [],
      registrant: snap.registrant ?? known?.registrant ?? null,
      expires: snap.expires ?? known?.expires ?? null,
    };

    // A field only "changes" when we had a value before and have a different one now.
    const differs = (before: string | null, after: string | null) =>
      before !== null && after !== null && before !== after;

    const changes: string[] = [];
    if (!known) changes.push("First record");
    else {
      if (differs(known.registrar, current.registrar)) changes.push("Registrar");
      if (differs(known.nameServers.join() || null, current.nameServers.join() || null)) {
        changes.push("Name servers");
      }
      if (differs(known.registrant, current.registrant)) changes.push("Registrant");
      if (current.expires && known.expires && current.expires > known.expires) {
        changes.push("Renewed");
      }
    }

    if (changes.length) {
      entries.push({ ...current, changes, skippedBefore: skipped });
      skipped = 0;
    } else {
      skipped++;
    }
    known = current;
  }

  // Newest first reads better in a UI
  return { domain, totalSnapshots: records.length, entries: entries.reverse() };
}
