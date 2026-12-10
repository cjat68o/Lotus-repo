// Tests for Web & Media. Network calls are tested against a local server
// so the suite stays offline-safe; the Commons finders are tested for
// their request shape only.
import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { fetchPage } from "../src/web-media.js";

function localServer(body, status = 200) {
  const server = http.createServer((req, res) => {
    res.writeHead(status, { "content-type": "text/plain" });
    res.end(body);
  });
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port }));
  });
}

test("fetchPage: reads a public page as text", async () => {
  const { server, port } = await localServer("hello from the web");
  try {
    const page = await fetchPage(`http://127.0.0.1:${port}/`);
    assert.equal(page.status, 200);
    assert.equal(page.text, "hello from the web");
  } finally {
    server.close();
  }
});

test("fetchPage: rejects non-http URLs", async () => {
  await assert.rejects(() => fetchPage("file:///etc/passwd"), /Only public http/);
});

test("fetchPage: rejects URLs with credentials", async () => {
  await assert.rejects(() => fetchPage("https://user:pass@example.com/"), /credentials/);
});

test("fetchPage: reports a bad status plainly", async () => {
  const { server, port } = await localServer("nope", 404);
  try {
    await assert.rejects(() => fetchPage(`http://127.0.0.1:${port}/`), /404/);
  } finally {
    server.close();
  }
});
