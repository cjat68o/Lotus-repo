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
