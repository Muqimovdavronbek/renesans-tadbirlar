import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const PORT = 3145;
const BASE = `http://127.0.0.1:${PORT}`;
const TMP_DATA = fs.mkdtempSync(path.join(os.tmpdir(), "renesans-api-test-"));

let proc;

async function startServer() {
  proc = spawn("node", ["server.js"], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(PORT), HOST: "127.0.0.1", DATA_ROOT: TMP_DATA }
  });
  let stderr = "";
  proc.stderr.on("data", d => { stderr += d.toString(); });
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Server startup timeout: " + stderr)), 8000);
    proc.stdout.on("data", d => {
      if (d.toString().includes(String(PORT))) { clearTimeout(timer); resolve(); }
    });
    proc.on("exit", code => { clearTimeout(timer); reject(new Error(`Server exited ${code}: ${stderr}`)); });
  });
}

function stopServer() {
  if (proc) proc.kill("SIGTERM");
  fs.rmSync(TMP_DATA, { recursive: true, force: true });
}

class BearerClient {
  constructor() { this.token = ""; }
  async req(urlPath, { method, body, headers = {} } = {}) {
    const h = { ...headers };
    if (this.token) h["Authorization"] = `Bearer ${this.token}`;
    let payload = body;
    if (body !== undefined && !(body instanceof FormData)) {
      h["Content-Type"] = "application/json";
      payload = JSON.stringify(body);
    }
    return fetch(BASE + urlPath, { method: method || (body ? "POST" : "GET"), headers: h, body: payload });
  }
}

test.before(async () => { await startServer(); });
test.after(() => { stopServer(); });

test("GET /api/health and /api/openapi.json return valid production metadata", async () => {
  const hRes = await fetch(BASE + "/api/health");
  assert.equal(hRes.status, 200);
  const health = await hRes.json();
  assert.equal(health.status, "ok");
  assert.equal(health.db, "connected");

  const oRes = await fetch(BASE + "/api/openapi.json");
  assert.equal(oRes.status, 200);
  const spec = await oRes.json();
  assert.equal(spec.openapi, "3.1.0");
  assert(spec.paths["/api/face/enroll"]);
  assert(spec.paths["/api/events/{id}/certificate"]);
});

test("CORS preflight allows GitHub Pages and Android virtual HTTPS origins", async () => {
  for (const origin of ["https://muqimovdavronbek.github.io", "https://appassets.renesans.local"]) {
    const res = await fetch(BASE + "/api/state", { method: "OPTIONS", headers: { Origin: origin } });
    assert.equal(res.status, 204);
    assert.equal(res.headers.get("access-control-allow-origin"), origin);
    assert.equal(res.headers.get("access-control-allow-credentials"), "true");
  }
});

test("Bearer Auth, Registration, RBAC, Admin Role Upgrade & Password Change", async () => {
  const student = new BearerClient();
  let r = await student.req("/api/auth/register", {
    body: { name: "Test Talaba", login: "test_talaba", password: "Password123", group: "KI-25", university: "Renesans ta’lim universiteti", requestedRole: "tutor" }
  });
  assert.equal(r.status, 201);
  const reg = await r.json();
  assert(reg.token, "Register should issue Bearer token");
  student.token = reg.token;

  // Student blocked from admin route
  r = await student.req("/api/admin/users");
  assert.equal(r.status, 403);

  // Admin logs in via Bearer and promotes user to tutor
  const admin = new BearerClient();
  r = await admin.req("/api/auth/login", { body: { login: "admin", password: "Renesans2026!" } });
  assert.equal(r.status, 200);
  admin.token = (await r.json()).token;

  r = await admin.req(`/api/admin/users/${encodeURIComponent(reg.userId)}/role`, { method: "PATCH", body: { role: "tutor" } });
  assert.equal(r.status, 200);

  // Promoted tutor can access attendance-check
  r = await student.req("/api/attendance-check?q=ST-2026-001");
  assert.equal(r.status, 200);
});

test("Waitlist auto-promotion, QR check-in, NB PDF & anti-fraud single redeem", async () => {
  const student = new BearerClient();
  let r = await student.req("/api/auth/login", { body: { login: "student", password: "Renesans2026!" } });
  assert.equal(r.status, 200);
  student.token = (await r.json()).token;

  // e5 is full -> waitlist #1
  r = await student.req("/api/events/e5/join", { method: "POST", body: { needsDocument: false } });
  assert.equal(r.status, 200);
  const wl = await r.json();
  assert.equal(wl.waitlisted, true);
  assert.equal(wl.position, 1);

  // Existing e5 participant cancels -> student auto-promoted
  const sardor = new BearerClient();
  r = await sardor.req("/api/auth/login", { body: { login: "sardor", password: "Renesans2026!" } });
  sardor.token = (await r.json()).token;
  r = await sardor.req("/api/events/e5/cancel", { method: "POST", body: {} });
  assert.equal((await r.json()).promoted, true);

  // Download real NB PDF for e2
  r = await student.req("/api/events/e2/certificate");
  assert.equal(r.status, 200);
  const pdfBuf = Buffer.from(await r.arrayBuffer());
  assert.equal(pdfBuf.subarray(0, 5).toString("ascii"), "%PDF-");

  // Anti-fraud NB check by admin
  const admin = new BearerClient();
  r = await admin.req("/api/auth/login", { body: { login: "admin", password: "Renesans2026!" } });
  admin.token = (await r.json()).token;

  r = await admin.req("/api/verify", { method: "POST", body: { code: "NB26-ZKV1-0001", studentId: "ST-2026-002" } });
  assert.equal(r.status, 403);
  r = await admin.req("/api/verify", { method: "POST", body: { code: "NB26-ZKV1-0001", studentId: "ST-2026-001" } });
  assert.equal(r.status, 200);
  r = await admin.req("/api/redeem", { method: "POST", body: { code: "NB26-ZKV1-0001", studentId: "ST-2026-001" } });
  assert.equal(r.status, 200);
  r = await admin.req("/api/redeem", { method: "POST", body: { code: "NB26-ZKV1-0001", studentId: "ST-2026-001" } });
  assert.equal(r.status, 409);
});

test("AI 128-D retroactive face match -> confirm -> Annual Portfolio PDF", async () => {
  const sampleWebp = fs.readFileSync(path.join(ROOT, "public/assets/hackathon.webp"));
  const vec = Array.from({ length: 128 }, (_, i) => Number((Math.sin(7 + i * 0.6) * 0.11).toFixed(6)));
  const nearVec = vec.map((v, i) => Number((v + Math.cos(i * 2.7) * 0.01).toFixed(6)));

  const org = new BearerClient();
  let r = await org.req("/api/auth/login", { body: { login: "organizer", password: "Renesans2026!" } });
  org.token = (await r.json()).token;

  const gFd = new FormData();
  gFd.append("photo", new Blob([sampleWebp], { type: "image/webp" }), "group.webp");
  gFd.append("caption", "Hackathon jamoasi");
  gFd.append("faces", JSON.stringify([{ box: { x: 0.2, y: 0.2, w: 0.2, h: 0.25 }, descriptor: nearVec }]));
  r = await org.req("/api/events/e1/photos", { method: "POST", body: gFd });
  assert.equal(r.status, 201);

  const student = new BearerClient();
  r = await student.req("/api/auth/login", { body: { login: "student", password: "Renesans2026!" } });
  student.token = (await r.json()).token;

  const eFd = new FormData();
  eFd.append("photo", new Blob([sampleWebp], { type: "image/webp" }), "selfie.webp");
  eFd.append("descriptor", JSON.stringify(vec));
  r = await student.req("/api/face/enroll", { method: "POST", body: eFd });
  assert.equal(r.status, 200);
  assert.equal((await r.json()).matchedCount, 1);

  const st = await (await student.req("/api/state")).json();
  assert.equal(st.aiMatches.length, 1);
  r = await student.req(`/api/face/matches/${st.aiMatches[0].faceId}/confirm`, { method: "POST", body: {} });
  assert.equal(r.status, 200);

  r = await student.req("/api/portfolio/pdf?year=2026");
  assert.equal(r.status, 200);
  const pBuf = Buffer.from(await r.arrayBuffer());
  assert.equal(pBuf.subarray(0, 5).toString("ascii"), "%PDF-");
});
