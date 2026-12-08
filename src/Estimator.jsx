import { motion, AnimatePresence } from "framer-motion";
import { useMemo, useState } from "react";
import { estimate, diff, fetchRepo, money } from "../estimate/estimate.js";
import { DOCS } from "../estimate/runners.js";
import { Reveal } from "./motion";
import fastapi from "../data/fastapi__fastapi.json";
import tauri from "../data/tauri-apps__tauri.json";
import excalidraw from "../data/excalidraw__excalidraw.json";

export const DEMOS = [tauri, fastapi, excalidraw];
const SIZES = ["smallest", "one up", "two up"];

function hours(days) {
  const h = days * 24;
  return h < 48 ? `${Math.max(1, Math.round(h))} hours` : `${Math.round(days)} days`;
}

export default function Estimator() {
  const [snap, setSnap] = useState(DEMOS[0]);
  const [step, setStep] = useState(0);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState(false);
  const r = useMemo(() => estimate(snap, { step }), [snap, step]);
  const lines = diff(r);
  const max = Math.max(...r.rows.map((x) => x.billed), 1);

  const run = async (e) => {
    e.preventDefault();
    setErr(""); setBusy(true);
    try { setSnap(await fetchRepo(input, { runs: 15 })); }
    catch (x) { setErr(x.message); }
    finally { setBusy(false); }
  };

  return (
    <section id="estimate" className="border-y border-edge bg-coal">
      <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-20 md:py-28">
        <Reveal>
          <p className="mono text-[12px] uppercase text-go">The estimator · try it</p>
          <h2 className="kin mt-4 text-[clamp(34px,5.2vw,68px)] max-w-[18ch]">Any public repo. Its real jobs. Your prices.</h2>
        </Reveal>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] gap-px bg-edge border border-edge">
          {/* left: input */}
          <div className="bg-ink p-5 md:p-7">
            <form onSubmit={run} className="flex flex-col sm:flex-row gap-2">
              <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="owner/repo or a GitHub link" spellCheck={false}
                className="mono text-[14px] flex-1 min-w-0 bg-coal border border-edge px-3 py-3 outline-none focus:border-go placeholder:text-mute" />
              <button disabled={busy || !input.trim()} className="btn btn-w justify-center disabled:opacity-40">{busy ? "reading…" : "estimate"}</button>
            </form>
            {err && <p className="mt-2 mono text-[12px] text-warn">{err}</p>}
            <p className="mt-5 mono text-[11px] uppercase text-mute">or open one we already read</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {DEMOS.map((d) => (
                <button key={d.repo} onClick={() => { setSnap(d); setErr(""); }}
                  className={`mono text-[12.5px] px-3 py-2 border transition-colors ${snap.repo === d.repo ? "border-go text-go" : "border-edge text-soft hover:border-mute"}`}>{d.repo}</button>
              ))}
            </div>

            <p className="mt-8 mono text-[11px] uppercase text-mute">runner size for Linux</p>
            <div className="mt-2 grid grid-cols-3 border border-edge relative">
              <motion.div initial={false} animate={{ x: `${step * 100}%` }} transition={{ type: "spring", stiffness: 380, damping: 32 }} className="absolute inset-y-0 left-0 w-1/3 bg-go" />
              {SIZES.map((s, i) => (
                <button key={s} onClick={() => setStep(i)} className={`relative z-10 mono text-[12px] py-2.5 ${step === i ? "text-black" : "text-soft"}`}>{s}</button>
              ))}
            </div>
            <p className="mt-2 text-[13px] text-mute leading-relaxed">Smallest is 2 vCPU. Each step doubles CPU, memory and price per minute. macOS and Windows stay on their one size here.</p>

            <div className="mt-8 border-t border-edge pt-6">
              <p className="mono text-[11px] uppercase text-mute">read from GitHub</p>
              <p className="mt-2 text-[15px] text-soft leading-relaxed">
                <span className="text-paper">{r.runs} runs</span>, <span className="text-paper">{r.jobs} jobs</span> over the last <span className="text-paper">{hours(r.spanDays)}</span> of <span className="mono text-paper">{r.repo}</span>. Minutes are rounded up per job, so it errs high.
              </p>
            </div>
          </div>

          {/* right: result */}
          <div className="bg-ink p-5 md:p-7 flex flex-col">
            <AnimatePresence mode="wait">
              <motion.div key={r.repo + step} initial={{ opacity: 0, y: 10, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0 }} transition={{ duration: .35 }}>
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="mono text-[11px] uppercase text-mute">if a month looks like this sample</p>
                    <p className="kin text-[clamp(52px,7vw,92px)] text-go mt-1">{money(r.monthTotal)}</p>
                  </div>
                  <p className="mono text-[12px] text-soft text-right">{Math.round(r.monthMinutes).toLocaleString("en-US")} min / month<br />{money(r.total)} for this sample</p>
                </div>

                <div className="mt-6">
                  <table className="w-full text-left table-fixed sm:table-auto">
                    <thead><tr className="mono text-[11px] uppercase text-mute border-b border-edge"><th className="py-2 font-normal w-[38%] sm:w-auto">asks for</th><th className="font-normal hidden sm:table-cell">jobs</th><th className="font-normal hidden sm:table-cell">minutes</th><th className="font-normal">on WarpBuild</th><th className="font-normal text-right w-[18%] sm:w-auto">sample</th></tr></thead>
                    <tbody>
                      {r.rows.map((x) => (
                        <tr key={x.key} className="border-b border-edge/70 align-top">
                          <td className="py-3 pr-3">
                            <div className="mono text-[13px] break-words">{x.map.from || x.key.split(":")[1] || x.map.tag}</div>
                            <div className="sm:hidden mono text-[11px] text-mute mt-1">{x.jobs} jobs · {x.billed} min</div>
                            <div className="mt-1.5 h-1 bg-edge"><motion.div initial={{ width: 0 }} animate={{ width: `${(x.billed / max) * 100}%` }} transition={{ duration: .8 }} className={`h-full ${x.cost === null ? "bg-mute" : "bg-go"}`} /></div>
                          </td>
                          <td className="py-3 mono text-[13px] text-soft hidden sm:table-cell">{x.jobs}</td>
                          <td className="py-3 mono text-[13px] text-soft hidden sm:table-cell">{x.billed}</td>
                          <td className="py-3 pr-3">
                            {x.map.kind === "hosted" ? (<><div className="mono text-[12.5px] text-go break-all">{x.map.tag}</div><div className="text-[11.5px] text-mute">{x.map.os} · {x.map.cpu} vCPU · {x.map.mem}GB · ${x.map.price}/min</div></>)
                              : <div className="text-[12.5px] text-mute">{x.map.kind === "already" ? "already on WarpBuild" : x.map.kind === "self-hosted" ? "self-hosted, left as is" : "custom label, not priced"}</div>}
                          </td>
                          <td className="py-3 mono text-[13px] text-right">{x.cost === null ? "—" : money(x.cost)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-6 border border-edge">
                  <div className="flex justify-between items-center px-3 py-2 border-b border-edge mono text-[11px] uppercase text-mute">
                    <span>the change, per workflow file</span>
                    <button onClick={() => { navigator.clipboard?.writeText(lines.map((l) => `- ${l.from}\n+ ${l.to}`).join("\n")); setCopied(true); setTimeout(() => setCopied(false), 1200); }} className="text-paper hover:text-go">{copied ? "copied" : "copy"}</button>
                  </div>
                  <pre className="mono text-[12.5px] leading-relaxed p-3 overflow-x-auto">{lines.map((l) => <span key={l.from} className="block"><span className="text-[#ff6b6b]">- {l.from}</span>{"\n"}<span className="text-go">+ {l.to}</span></span>)}</pre>
                </div>
              </motion.div>
            </AnimatePresence>
            <p className="mt-auto pt-5 text-[12px] text-mute">Prices from <a href={DOCS} className="underline underline-offset-4 hover:text-paper">warpbuild.com/docs/ci/cloud-runners</a>. Runs in your browser with GitHub's public API; nothing is stored.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
