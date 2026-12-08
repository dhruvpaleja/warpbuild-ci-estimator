import { mapLabel } from "./runners.js";

const mins = (j) => {
  if (!j.started_at || !j.completed_at) return 0;
  const ms = new Date(j.completed_at) - new Date(j.started_at);
  return ms > 0 ? ms / 60000 : 0;
};

// Group real job history by the runner it asked for, and price each group on WarpBuild.
// `windowDays` = days the sample covers; used to scale to a 30-day month.
export function estimate(snapshot, { step = 0 } = {}) {
  const jobs = (snapshot.jobs || []).filter((j) => j.conclusion !== "skipped");
  const groups = new Map();
  for (const j of jobs) {
    const m = mapLabel(j.labels, step);
    const key = m.kind === "hosted" ? m.from : m.kind === "already" ? `already:${m.tag}` : `${m.kind}:${(j.labels || []).join(",")}`;
    const g = groups.get(key) || { key, map: m, jobs: 0, minutes: 0, billed: 0, names: new Set() };
    const t = mins(j);
    g.jobs += 1;
    g.minutes += t;
    g.billed += Math.ceil(t); // rounded up to whole minutes per job, so the estimate errs high
    g.names.add(j.workflow);
    groups.set(key, g);
  }
  const times = jobs.map((j) => +new Date(j.started_at)).filter(Boolean);
  const spanDays = times.length > 1 ? Math.max((Math.max(...times) - Math.min(...times)) / 86400000, 1) : 1;
  const scale = 30 / spanDays;
  const rows = [...groups.values()]
    .map((g) => ({
      ...g,
      names: [...g.names],
      cost: g.map.kind === "hosted" ? g.billed * g.map.price : null,
      monthMinutes: g.billed * scale,
      monthCost: g.map.kind === "hosted" ? g.billed * g.map.price * scale : null,
    }))
    .sort((a, b) => b.billed - a.billed);
  const priced = rows.filter((r) => r.cost !== null);
  return {
    repo: snapshot.repo,
    runs: snapshot.runs,
    jobs: jobs.length,
    spanDays,
    rows,
    total: priced.reduce((s, r) => s + r.cost, 0),
    monthTotal: priced.reduce((s, r) => s + r.monthCost, 0),
    monthMinutes: priced.reduce((s, r) => s + r.monthMinutes, 0),
    unpriced: rows.filter((r) => r.cost === null),
  };
}

// The change a team would make in each workflow file.
export function diff(result) {
  return result.rows
    .filter((r) => r.map.kind === "hosted")
    .map((r) => ({ from: `runs-on: ${r.map.from}`, to: `runs-on: ${r.map.tag}` }));
}

export const money = (n) => (n >= 100 ? `$${Math.round(n).toLocaleString("en-US")}` : `$${n.toFixed(2)}`);

// Pull the same history for any public repo from the GitHub API (no token, 60 calls/hour per visitor).
export async function fetchRepo(repo, { runs = 15, fetchImpl = fetch } = {}) {
  const clean = repo.trim().replace(/^https?:\/\/github\.com\//, "").replace(/\.git$/, "").replace(/\/$/, "");
  if (!/^[\w.-]+\/[\w.-]+$/.test(clean)) throw new Error("Use the owner/repo form, like vercel/next.js");
  const api = (p) => fetchImpl(`https://api.github.com/repos/${clean}${p}`, { headers: { Accept: "application/vnd.github+json" } })
    .then(async (r) => {
      if (r.status === 404) throw new Error("Repo not found, or it's private");
      if (r.status === 403) throw new Error("GitHub's hourly limit for this browser is used up. Try again later");
      if (!r.ok) throw new Error(`GitHub said ${r.status}`);
      return r.json();
    });
  const list = await api(`/actions/runs?per_page=${runs}&status=completed`);
  const all = list.workflow_runs || [];
  if (!all.length) throw new Error("No finished GitHub Actions runs on this repo");
  const jobs = [];
  for (const r of all) {
    const j = await api(`/actions/runs/${r.id}/jobs?per_page=100`);
    for (const x of j.jobs || []) jobs.push({ name: x.name, workflow: r.name, labels: x.labels || [], started_at: x.started_at, completed_at: x.completed_at, conclusion: x.conclusion });
  }
  return { repo: clean, runs: all.length, jobs };
}
