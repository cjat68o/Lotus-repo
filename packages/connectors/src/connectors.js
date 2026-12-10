// Connectors — the services The Hive may use, and only as the operator
// connected them. This registry holds names and on/off flags only.
// No credentials, tokens, or account details are ever stored here:
// connecting happens in the operator's own account flow, outside this repo.

export const CONNECTORS = Object.freeze([
  { id: "gmail", name: "Gmail", what: "Read mail and brief the day." },
  { id: "google-calendar", name: "Google Calendar", what: "Check the calendar." },
  { id: "google-drive", name: "Google Drive", what: "Find files." },
  { id: "google-docs", name: "Google Docs", what: "Read documents." },
  { id: "google-tasks", name: "Google Tasks", what: "See what is due." },
  { id: "spotify", name: "Spotify", what: "Play and manage music." },
  { id: "instagram", name: "Instagram", what: "Read posts and messages." },
  { id: "facebook", name: "Facebook", what: "Read posts and pages." },
  { id: "messenger", name: "Messenger", what: "Read messages." },
  { id: "github", name: "GitHub", what: "Work with code and repos." },
  { id: "canva", name: "Canva", what: "Make designs." },
  { id: "threads", name: "Threads", what: "Read posts." },
  { id: "muse-mail", name: "Muse Mail", what: "Read mail sent to Muse." },
]);

export function listConnectors(enabled = {}) {
  return CONNECTORS.map((c) => ({ ...c, enabled: Boolean(enabled[c.id]) }));
}

export function setEnabled(enabled, id, on) {
  if (!CONNECTORS.some((c) => c.id === id)) throw new Error(`No connector called ${id}.`);
  return { ...enabled, [id]: Boolean(on) };
}

// A connector answers only when the operator turned it on. Otherwise the
// Hive says plainly that it is not connected — it never connects silently.
export function check(id, enabled = {}) {
  const connector = CONNECTORS.find((c) => c.id === id);
  if (!connector) throw new Error(`No connector called ${id}.`);
  if (!enabled[id]) {
    return { id, name: connector.name, connected: false, detail: "Not connected — connect it in Settings and it will work." };
  }
  return { id, name: connector.name, connected: true, detail: "Connected by the operator. Ready to use." };
}

// --- Live reads -----------------------------------------------------------
// The Google connectors can really read, using the operator's own Google
// access token from the environment (GOOGLE_ACCESS_TOKEN). The token is
// the operator's own OAuth token from their own Google account flow — it
// is never stored in this repo, never logged, and never sent anywhere
// except Google's own APIs. Without it, a read says plainly that the
// connector is not connected. The other connectors have no live read
// here: their account flows live outside this repo, so they say so
// plainly instead of pretending.

const GOOGLE_APIS = {
  gmail: "https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=5",
  "google-calendar": `https://www.googleapis.com/calendar/v3/calendars/primary/events?maxResults=5&singleEvents=true&orderBy=startTime&timeMin=${encodeURIComponent(new Date().toISOString())}`,
  "google-drive": "https://www.googleapis.com/drive/v3/files?pageSize=5&fields=files(id%2Cname%2CmimeType%2CmodifiedTime)",
  "google-docs": "https://www.googleapis.com/drive/v3/files?pageSize=5&q=mimeType%20%3D%20%27application%2Fvnd.google-apps.document%27&fields=files(id%2Cname%2CmodifiedTime)",
  "google-tasks": "https://tasks.googleapis.com/tasks/v1/lists/@default/tasks?maxResults=5",
};

function googleItems(id, data) {
  if (id === "gmail") return (data.messages || []).map((m) => ({ id: m.id, threadId: m.threadId }));
  if (id === "google-calendar") {
    return (data.items || []).map((e) => ({ summary: e.summary, start: e.start?.dateTime || e.start?.date, end: e.end?.dateTime || e.end?.date }));
  }
  if (id === "google-drive" || id === "google-docs") {
    return (data.files || []).map((f) => ({ id: f.id, name: f.name, mimeType: f.mimeType, modifiedTime: f.modifiedTime }));
  }
  if (id === "google-tasks") {
    return (data.items || []).map((t) => ({ title: t.title, due: t.due, status: t.status }));
  }
  return [];
}

export async function readConnector(id, enabled = {}, env = {}, { fetchImpl = null } = {}) {
  const connector = CONNECTORS.find((c) => c.id === id);
  if (!connector) throw new Error(`No connector called ${id}.`);
  if (!enabled[id]) {
    return { ok: false, id, detail: "Not connected — connect it in Settings and it will work." };
  }
  const url = GOOGLE_APIS[id];
  if (!url) {
    return { ok: false, id, detail: `${connector.name} is not wired to a live account here — its account flow lives outside this repo.` };
  }
  const token = env.GOOGLE_ACCESS_TOKEN;
  if (!token) {
    return { ok: false, id, detail: "No Google access token set. Add GOOGLE_ACCESS_TOKEN to .env from your own Google account flow." };
  }
  const impl = fetchImpl || fetch;
  const res = await impl(url, {
    headers: { authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) {
    return { ok: false, id, detail: `Google answered ${res.status}. The token may have expired — refresh it in your own Google account flow.` };
  }
  const data = await res.json();
  return { ok: true, id, items: googleItems(id, data) };
}

