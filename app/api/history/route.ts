import { NextResponse } from "next/server";
import { buildTimeline } from "@/lib/history";

const API_URL = "https://api.whoisfreaks.com/v2.0/whois/history";

export async function GET(request: Request) {
  const domain = new URL(request.url).searchParams.get("domain")?.trim().toLowerCase();

  if (!domain || !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(domain)) {
    return NextResponse.json({ error: "Enter a domain like example.com" }, { status: 400 });
  }

  // The key stays on the server. The browser only ever talks to this route.
  const url = `${API_URL}?domainName=${domain}&apiKey=${process.env.WHOISFREAKS_API_KEY}`;
  const res = await fetch(url, { next: { revalidate: 60 * 60 * 24 } });

  if (!res.ok) {
    return NextResponse.json(
      { error: `History lookup failed (HTTP ${res.status})` },
      { status: 502 },
    );
  }

  const data = await res.json();
  return NextResponse.json(buildTimeline(domain, data.whois_domains_historical ?? []));
}
