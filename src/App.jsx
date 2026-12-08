import { motion, useScroll, useTransform, AnimatePresence } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { SmoothScroll, Reveal, Arrow, easeOut } from "./motion";
import Estimator, { DEMOS } from "./Estimator";
import { mapLabel } from "../estimate/runners.js";
import { money } from "../estimate/estimate.js";

const REPO = "https://github.com/dhruvpaleja/warpbuild-ci-estimator";

const word = (w, i, cls = "") => (
  <motion.span key={i} className={`inline-block mr-[0.2em] ${cls}`} initial={{ opacity: 0, y: "0.5em", filter: "blur(10px)" }}
    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 1, delay: 0.15 + i * 0.08, ease: easeOut }}>{w}</motion.span>
);

/* live element: real jobs from tauri's history land on a WarpBuild runner and the bill ticks up */
const FEED = DEMOS[0].jobs.filter((j) => j.conclusion !== "skipped" && j.started_at && j.completed_at).slice(0, 40);
function Ticker() {
  const [n, setN] = useState(4);
  useEffect(() => { const t = setInterval(() => setN((k) => (k >= FEED.length ? 4 : k + 1)), 1400); return () => clearInterval(t); }, []);
  const shown = FEED.slice(Math.max(0, n - 4), n).reverse();
  const total = FEED.slice(0, n).reduce((s, j) => {
    const m = mapLabel(j.labels);
    const mins = Math.ceil((new Date(j.completed_at) - new Date(j.started_at)) / 60000);
    return s + (m.price ? m.price * mins : 0);
  }, 0);
  return (
    <div className="cell w-full max-w-[480px]">
      <div className="flex justify-between items-center px-4 py-2.5 border-b border-edge mono text-[11px] uppercase text-mute">
        <span>tauri-apps/tauri · real jobs</span><span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 bg-go" />running</span>
      </div>
      <div className="h-[212px] overflow-hidden">
        <AnimatePresence initial={false}>
          {shown.map((j) => {
            const m = mapLabel(j.labels);
            const mins = Math.ceil((new Date(j.completed_at) - new Date(j.started_at)) / 60000);
            return (
              <motion.div key={j.name + j.started_at} layout initial={{ opacity: 0, y: -16, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0 }} transition={{ duration: .4 }}
                className="px-4 py-2.5 border-b border-edge/60">
                <div className="flex justify-between gap-3"><span className="text-[13.5px] truncate">{j.name}</span><span className="mono text-[12px] text-soft shrink-0">{mins} min</span></div>
                <div className="mono text-[11px] text-mute truncate">{j.labels[0]} <span className="text-go">→ {m.tag || "not priced"}</span></div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
      <div className="flex justify-between items-baseline px-4 py-3 border-t border-edge">
        <span className="mono text-[11px] uppercase text-mute">on WarpBuild so far</span>
        <span className="mono text-[22px] text-go tabular-nums">{money(total)}</span>
      </div>
    </div>
  );
}

/* parallax: runner lanes with jobs moving through them */
function Lanes({ y }) {
  const lanes = [0.9, 1.4, 0.7, 1.1, 1.7, 0.8];
  return (
    <motion.div style={{ y }} aria-hidden className="absolute inset-x-0 top-[22%] hidden md:block pointer-events-none opacity-60">
      {lanes.map((s, i) => (
        <div key={i} className="relative h-[46px] border-t border-[#161616] overflow-hidden">
          <motion.div className="absolute top-[20px] h-[6px] w-[120px] bg-go/70"
            initial={{ x: "-20vw" }} animate={{ x: "110vw" }} transition={{ duration: 9 / s, repeat: Infinity, ease: "linear", delay: i * 0.7 }} />
        </div>
      ))}
    </motion.div>
  );
}

function Hero() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const ly = useTransform(scrollYProgress, [0, 1], [0, 200]);
  const fy = useTransform(scrollYProgress, [0, 1], [0, -70]);
  return (
    <section ref={ref} className="relative overflow-hidden grid-lines border-b border-edge">
      <Lanes y={ly} />
      <div className="relative max-w-[1280px] mx-auto px-5 md:px-8 pt-14 md:pt-24 pb-20 md:pb-28">
        <p className="mono text-[12px] uppercase text-go">For the Senior/Staff Fullstack Engineer role · a working tool</p>
        <h1 className="kin mt-5 text-[clamp(52px,9.5vw,140px)]">
          <span className="block">{["Your", "CI", "bill,"].map((w, i) => word(w, i))}</span>
          <span className="block text-go">{["before", "you", "switch."].map((w, i) => word(w, i + 3))}</span>
        </h1>
        <div className="mt-12 grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_auto] gap-10 md:gap-16 items-end">
          <motion.div initial={{ opacity: 0, y: 14, filter: "blur(8px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 1, delay: .9, ease: easeOut }}>
            <p className="text-[19px] md:text-[21px] leading-snug text-soft max-w-[38ch]">
              Type any public repo. It reads the repo's real GitHub Actions jobs, puts each one on the matching WarpBuild runner, and prices it from your docs.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#estimate" className="btn btn-w">Try it <Arrow className="w-4 h-4" /></a>
              <a href={REPO} className="btn btn-o">Read the code</a>
            </div>
          </motion.div>
          <motion.div style={{ y: fy }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 1.1 }}><Ticker /></motion.div>
        </div>
      </div>
    </section>
  );
}

const SHOTS = ["w1", "w2", "w4", "w3", "w5", "w7", "w6"];
function Marquee() {
  const row = [...SHOTS, ...SHOTS];
  return (
    <section className="py-14 md:py-20 overflow-hidden">
      <Reveal className="max-w-[1280px] mx-auto px-5 md:px-8">
        <p className="mono text-[12px] uppercase text-go">Built on</p>
        <p className="mt-3 text-[18px] md:text-[20px] text-soft max-w-[60ch]">Your runner table, pricing page and quick start. Every tag and price on this page comes from them.</p>
      </Reveal>
      <div className="mt-9 flex gap-4 w-max marq">
        {row.map((s, i) => <img key={i} src={`./img/${s}.jpg`} alt="A page from warpbuild.com" loading="lazy" className="h-[170px] md:h-[250px] w-auto border border-edge" />)}
      </div>
    </section>
  );
}

function Why() {
  return (
    <section className="bg-paper text-ink">
      <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-20 md:py-28 grid grid-cols-1 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] gap-12 lg:gap-20 items-start">
        <Reveal>
          <p className="mono text-[12px] uppercase text-go2">Why build this</p>
          <h2 className="kin mt-4 text-[clamp(32px,4.8vw,60px)]">Switching takes one line. Deciding takes a number.</h2>
          <div className="mt-8 space-y-5 text-[17px] md:text-[19px] leading-relaxed text-[#333] max-w-[52ch]">
            <p>Your quick start already lets an agent switch a repo in one pull request. What stops most teams earlier is the question their lead asks first: what will it cost us?</p>
            <p>The answer is sitting in public. GitHub keeps every job's runner label and start and end time. This reads them, maps each label to your runner, and multiplies by your price per minute. No signup, no GitHub app, ten seconds.</p>
            <p>It could live on the pricing page, or go into an outbound email with the prospect's own repo already filled in.</p>
          </div>
        </Reveal>
        <Reveal delay={.1}>
          <div className="border border-[#d4d4d4] bg-white">
            <div className="mono text-[11px] uppercase px-4 py-3 border-b border-[#d4d4d4] text-[#666]">how a label is mapped</div>
            {[["ubuntu-latest / 24.04", "warp-ubuntu-latest-x64-2x"], ["ubuntu-22.04", "warp-ubuntu-2204-x64-2x"], ["ubuntu-24.04-arm", "warp-ubuntu-latest-arm64-2x"], ["macos-latest / 15", "warp-macos-15-arm64-6x"], ["macos-14", "warp-macos-14-arm64-6x"], ["windows-latest / 2022", "warp-windows-latest-x64-4x"], ["windows-2025", "warp-windows-2025-x64-4x"], ["self-hosted, custom", "left as is, not priced"]].map(([a, b]) => (
              <div key={a} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] gap-3 px-4 py-2.5 border-b border-[#eee] last:border-0">
                <span className="mono text-[12.5px]">{a}</span><span className="mono text-[12.5px] text-go2 break-all">{b}</span>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

const TESTS = [
  "every mapped tag exists in the price table from the docs",
  "labels map to the right family and size",
  "self-hosted, custom and existing WarpBuild labels are not priced",
  "minutes are rounded up per job and priced from the docs",
  "a 3-day sample is scaled to 30 days",
  "bigger size doubles the Linux price, macOS stays",
  "diff gives one runs-on line per runner",
  "real snapshots: every job is counted",
  "fetchRepo accepts a URL, rejects junk, explains GitHub errors",
  "money formats small and large amounts",
];
function Tests() {
  return (
    <section className="max-w-[1280px] mx-auto px-5 md:px-8 py-20 md:py-28 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-12 items-start">
      <Reveal>
        <p className="mono text-[12px] uppercase text-go">How it works</p>
        <h2 className="kin mt-4 text-[clamp(30px,4.4vw,54px)]">Small, tested, and honest about what it doesn't know.</h2>
        <ul className="mt-8 space-y-4 text-[16px] md:text-[17px] text-soft max-w-[50ch]">
          <li><b className="text-paper">Real history.</b> GitHub's jobs API gives each job's runner labels and timings; no YAML guessing, matrix jobs included.</li>
          <li><b className="text-paper">Your table.</b> Tags and prices are copied from the cloud runners page, and a test fails if a mapped tag isn't in it.</li>
          <li><b className="text-paper">Errs high.</b> Every job rounds up to a whole minute, and a short sample is labelled as short.</li>
          <li><b className="text-paper">Says when it can't.</b> Self-hosted and custom labels are listed, not priced.</li>
        </ul>
      </Reveal>
      <Reveal delay={.1}>
        <div className="cell">
          <div className="mono text-[11px] uppercase px-4 py-3 border-b border-edge flex justify-between text-mute"><span>npm test</span><span className="text-go">{TESTS.length} passing</span></div>
          <ul className="p-4 mono text-[12px] space-y-1.5 text-soft">
            {TESTS.map((t) => <li key={t} className="flex gap-2"><span className="text-go">✔</span><span>{t}</span></li>)}
          </ul>
        </div>
      </Reveal>
    </section>
  );
}

const ROLE = [
  ["I've been the founder", "I co-founded Soul Yatri and built the Jyotish app there, now used by 5,000 astrologers. Product, code and the customers, all at once."],
  ["Fullstack, for real", "5 years building for the web: NestJS backends, the WhatsApp API, AI automations and MCP servers. At Taiuo Tech I helped ship an AI app for web and mobile with FastAPI, Next.js and Expo."],
  ["Customers first", "Sales since I was 15 at Go Shoonya, 20,000+ consultations and 600+ interviews. I like being close to the person using the thing."],
  ["Honest about the gap", "Staff is a stretch for me today. I haven't run CI infrastructure at your scale. I'd start on the product and dashboard side and learn the runner fleet fast."],
];
function Role() {
  return (
    <section id="me" className="border-t border-edge">
      <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-20 md:py-28">
        <Reveal>
          <p className="mono text-[12px] uppercase text-go">Why me</p>
          <h2 className="kin mt-4 text-[clamp(32px,5vw,64px)] max-w-[16ch]">I ship the whole thing, then talk to the user.</h2>
        </Reveal>
        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-px bg-edge border border-edge">
          {ROLE.map(([h, t], i) => (
            <Reveal key={h} delay={i * .05} className="bg-ink p-6 md:p-8">
              <h3 className="text-[20px] font-bold tracking-[-0.02em]">{h}</h3>
              <p className="mt-2 text-[16px] text-soft leading-relaxed">{t}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Final() {
  return (
    <section className="bg-go text-black">
      <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-20 md:py-28">
        <Reveal>
          <h2 className="kin text-[clamp(40px,7vw,96px)] max-w-[14ch]">Let me build the next one with you.</h2>
          <p className="mt-6 text-[18px] max-w-[52ch]">I'm Dhruv Paleja, 20, from Mumbai, already in India for the remote role. I can join immediately.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="mailto:chindhru@gmail.com?subject=WarpBuild%20Fullstack%20Engineer" className="btn bg-black text-white">chindhru@gmail.com <Arrow className="w-4 h-4" /></a>
            <a href={REPO} className="btn border border-black">The code</a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export default function App() {
  return (
    <>
      <SmoothScroll />
      <div className="bg-go text-black text-[12.5px] text-center px-4 py-2.5 mono">Not WarpBuild's website. A job sample by Dhruv Paleja for the Senior/Staff Fullstack Engineer role.</div>
      <div className="sticky top-0 z-30 bg-black/85 backdrop-blur border-b border-edge">
        <div className="max-w-[1280px] mx-auto px-5 md:px-8 h-14 flex items-center justify-between gap-3">
          <span className="mono text-[13px] uppercase tracking-[.08em] whitespace-nowrap">ci estimator <span className="hidden sm:inline text-mute">for WarpBuild</span></span>
          <nav className="flex items-center gap-5">
            <a href="#estimate" className="hidden sm:inline mono text-[12px] uppercase text-soft hover:text-paper">Estimate</a>
            <a href="#me" className="btn btn-w !py-2 whitespace-nowrap">About me</a>
          </nav>
        </div>
      </div>
      <main>
        <Hero />
        <Marquee />
        <Estimator />
        <Why />
        <Tests />
        <Role />
        <Final />
      </main>
      <footer className="max-w-[1280px] mx-auto px-5 md:px-8 py-8 mono text-[11.5px] text-mute">Made by Dhruv Paleja as a job sample. Not affiliated with WarpBuild. Screens are from warpbuild.com. Demo data is public GitHub Actions history, read 9 Dec 2026.</footer>
    </>
  );
}
