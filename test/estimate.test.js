import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mapLabel, WARP } from "../estimate/runners.js";
import { estimate, diff, fetchRepo, money } from "../estimate/estimate.js";

const load = (f) => JSON.parse(readFileSync(new URL(`../data/${f}.json`, import.meta.url)));

test("every mapped tag exists in the price table from the docs", () => {
  for (const l of ["ubuntu-latest", "ubuntu-24.04", "ubuntu-22.04", "ubuntu-24.04-arm", "macos-latest", "macos-14", "macos-26", "windows-latest", "windows-2025"])
    for (const s of [0, 1, 2]) { const m = mapLabel([l], s); assert.equal(m.kind, "hosted", l); assert.ok(WARP[m.tag], m.tag); }
});

test("labels map to the right family and size", () => {
  assert.equal(mapLabel(["ubuntu-latest"]).tag, "warp-ubuntu-latest-x64-2x");
  assert.equal(mapLabel(["ubuntu-latest"], 1).tag, "warp-ubuntu-latest-x64-4x");
  assert.equal(mapLabel(["ubuntu-22.04"]).tag, "warp-ubuntu-2204-x64-2x");
  assert.equal(mapLabel(["macos-latest"]).tag, "warp-macos-15-arm64-6x");
  assert.equal(mapLabel(["macos-latest"], 2).tag, "warp-macos-15-arm64-6x");
  assert.equal(mapLabel(["windows-2025"]).tag, "warp-windows-2025-x64-4x");
  assert.equal(mapLabel(["ubuntu-24.04-arm"]).price, 0.003);
});

test("self-hosted, custom and existing WarpBuild labels are not priced", () => {
  assert.equal(mapLabel(["self-hosted", "linux"]).kind, "self-hosted");
  assert.equal(mapLabel(["ubuntu-cca-77785908"]).kind, "unknown");
  assert.equal(mapLabel(["warp-ubuntu-latest-x64-4x"]).kind, "already");
});

const fake = { repo: "a/b", runs: 2, jobs: [
  { workflow: "test", labels: ["ubuntu-latest"], started_at: "2026-12-01T00:00:00Z", completed_at: "2026-12-01T00:02:30Z", conclusion: "success" },
  { workflow: "test", labels: ["ubuntu-latest"], started_at: "2026-12-04T00:00:00Z", completed_at: "2026-12-04T00:01:00Z", conclusion: "failure" },
  { workflow: "mac", labels: ["macos-latest"], started_at: "2026-12-04T00:00:00Z", completed_at: "2026-12-04T00:10:00Z", conclusion: "success" },
  { workflow: "skip", labels: ["ubuntu-latest"], started_at: "2026-12-04T00:00:00Z", completed_at: "2026-12-04T00:00:01Z", conclusion: "skipped" },
  { workflow: "self", labels: ["self-hosted"], started_at: "2026-12-04T00:00:00Z", completed_at: "2026-12-04T00:05:00Z", conclusion: "success" },
] };

test("minutes are rounded up per job and priced from the docs", () => {
  const r = estimate(fake);
  const ub = r.rows.find((x) => x.key === "ubuntu-latest");
  assert.equal(ub.jobs, 2);          // the skipped job is left out
  assert.equal(ub.billed, 4);        // 3 + 1
  assert.equal(ub.cost.toFixed(3), "0.016");
  const mac = r.rows.find((x) => x.key === "macos-latest");
  assert.equal(mac.cost.toFixed(2), "0.80");
  assert.equal(r.unpriced.length, 1);
});

test("a 3-day sample is scaled to 30 days", () => {
  const r = estimate(fake);
  assert.equal(Math.round(r.spanDays), 3);
  assert.equal(r.monthTotal.toFixed(2), (r.total * 10).toFixed(2));
});

test("bigger size doubles the Linux price, macOS stays", () => {
  const a = estimate(fake), b = estimate(fake, { step: 1 });
  assert.equal(b.rows.find((x) => x.key === "ubuntu-latest").cost.toFixed(3), "0.032");
  assert.equal(b.rows.find((x) => x.key === "macos-latest").cost, a.rows.find((x) => x.key === "macos-latest").cost);
});

test("diff gives one runs-on line per runner", () => {
  assert.deepEqual(diff(estimate(fake)), [
    { from: "runs-on: macos-latest", to: "runs-on: warp-macos-15-arm64-6x" },
    { from: "runs-on: ubuntu-latest", to: "runs-on: warp-ubuntu-latest-x64-2x" },
  ]);
});

test("real snapshots: every job is counted and the total is positive", () => {
  for (const f of ["fastapi__fastapi", "tauri-apps__tauri", "excalidraw__excalidraw"]) {
    const s = load(f), r = estimate(s);
    assert.equal(r.rows.reduce((n, x) => n + x.jobs, 0), s.jobs.filter((j) => j.conclusion !== "skipped").length, f);
    assert.ok(r.monthTotal > 0, f);
  }
  const fa = estimate(load("fastapi__fastapi"));
  assert.ok(fa.unpriced.some((u) => u.map.kind === "unknown"));
});

test("fetchRepo accepts a URL, rejects junk, and explains GitHub errors", async () => {
  await assert.rejects(fetchRepo("not a repo", { fetchImpl: async () => ({}) }), /owner\/repo/);
  await assert.rejects(fetchRepo("https://github.com/a/b", { fetchImpl: async () => ({ status: 403, ok: false }) }), /hourly limit/);
  const calls = [];
  const fakeFetch = async (u) => { calls.push(u); return { ok: true, status: 200, json: async () => u.includes("/jobs") ? { jobs: [{ name: "t", labels: ["ubuntu-latest"], started_at: "x", completed_at: "y", conclusion: "success" }] } : { workflow_runs: [{ id: 7, name: "ci" }] } }; };
  const snap = await fetchRepo("https://github.com/a/b.git", { fetchImpl: fakeFetch });
  assert.equal(snap.repo, "a/b");
  assert.equal(snap.jobs.length, 1);
  assert.match(calls[0], /repos\/a\/b\/actions\/runs/);
});

test("money formats small and large amounts", () => {
  assert.equal(money(0.4), "$0.40");
  assert.equal(money(1234.5), "$1,235");
});
