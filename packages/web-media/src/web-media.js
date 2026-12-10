// Web & Media — read-only browsing. The Hive reads the public web; it
// never sends the operator's chats or anything sensitive out.
// No API keys anywhere: pictures and videos come from Wikimedia Commons,
// which needs no key at all.

const MAX_BYTES = 1_000_000;

// Fetches a public page as text. Rejects non-http(s) URLs, credentials in
// the URL, and bodies over the size limit.
export async function fetchPage(url, { timeoutMs = 10_000 } = {}) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`Not a valid URL: ${url}`);
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only public http(s) pages can be read.");
  }
  if (parsed.username || parsed.password) {
    throw new Error("URLs with credentials are never fetched.");
  }
  const res = await fetch(parsed.toString(), {
    signal: AbortSignal.timeout(timeoutMs),
    headers: { "user-agent": "The-Hive/1.0 (read-only browsing)" },
  });
  if (!res.ok) throw new Error(`The page answered ${res.status}.`);
  const text = await res.text();
  if (text.length > MAX_BYTES) throw new Error("The page was too large to read.");
  return { url: parsed.toString(), status: res.status, text };
}

function commonsApi(params) {
  const query = new URLSearchParams({
    action: "query",
    format: "json",
    origin: "*",
    ...params,
  });
  return `https://commons.wikimedia.org/w/api.php?${query.toString()}`;
}

// Finds pictures on Wikimedia Commons for a topic. No key needed.
export async function findPictures(topic, { limit = 8 } = {}) {
  const url = commonsApi({
    generator: "search",
    gsrsearch: `filetype:bitmap ${topic}`,
    gsrnamespace: "6",
    gsrlimit: String(limit),
    prop: "imageinfo",
    iiprop: "url|size|mime",
    iiurlwidth: "800",
  });
  const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`Wikimedia Commons answered ${res.status}.`);
  const data = await res.json();
  const pages = Object.values(data?.query?.pages ?? {});
  return pages
    .map((p) => p.imageinfo?.[0])
    .filter(Boolean)
    .map((info) => ({ title: info.url.split("/").pop(), url: info.thumburl || info.url, width: info.thumbwidth || info.width, height: info.thumbheight || info.height, mime: info.mime }));
}

// Finds videos on Wikimedia Commons for a topic. No key needed.
export async function findVideos(topic, { limit = 8 } = {}) {
  const url = commonsApi({
    generator: "search",
    gsrsearch: `filetype:video ${topic}`,
    gsrnamespace: "6",
    gsrlimit: String(limit),
    prop: "imageinfo",
    iiprop: "url|size|mime",
  });
  const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`Wikimedia Commons answered ${res.status}.`);
  const data = await res.json();
  const pages = Object.values(data?.query?.pages ?? {});
  return pages
    .map((p) => p.imageinfo?.[0])
    .filter(Boolean)
    .map((info) => ({ title: info.url.split("/").pop(), url: info.url, mime: info.mime, size: info.size }));
}
