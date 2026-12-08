// WarpBuild runner tags and per-minute prices, copied from
// https://www.warpbuild.com/docs/ci/cloud-runners (checked 9 Dec 2026).
export const DOCS = "https://www.warpbuild.com/docs/ci/cloud-runners";

export const WARP = {
  "warp-ubuntu-latest-x64-2x": { os: "Ubuntu 24.04", cpu: 2, mem: 8, price: 0.004 },
  "warp-ubuntu-latest-x64-4x": { os: "Ubuntu 24.04", cpu: 4, mem: 16, price: 0.008 },
  "warp-ubuntu-latest-x64-8x": { os: "Ubuntu 24.04", cpu: 8, mem: 32, price: 0.016 },
  "warp-ubuntu-latest-x64-2x-xfast": { os: "Ubuntu 24.04 · bare metal", cpu: 4, mem: 8, price: 0.006 },
  "warp-ubuntu-latest-x64-4x-xfast": { os: "Ubuntu 24.04 · bare metal", cpu: 8, mem: 16, price: 0.012 },
  "warp-ubuntu-2204-x64-2x": { os: "Ubuntu 22.04", cpu: 2, mem: 8, price: 0.004 },
  "warp-ubuntu-2204-x64-4x": { os: "Ubuntu 22.04", cpu: 4, mem: 16, price: 0.008 },
  "warp-ubuntu-latest-arm64-2x": { os: "Ubuntu 24.04 ARM64", cpu: 2, mem: 8, price: 0.003 },
  "warp-ubuntu-latest-arm64-4x": { os: "Ubuntu 24.04 ARM64", cpu: 4, mem: 16, price: 0.006 },
  "warp-macos-15-arm64-6x": { os: "macOS 15 · M4 Pro / M5 Pro", cpu: 6, mem: 14, price: 0.08 },
  "warp-macos-14-arm64-6x": { os: "macOS 14 · M4 Pro / M5 Pro", cpu: 6, mem: 14, price: 0.08 },
  "warp-macos-26-arm64-6x": { os: "macOS 26 · M4 Pro / M5 Pro", cpu: 6, mem: 14, price: 0.08 },
  "warp-windows-latest-x64-4x": { os: "Windows Server 2022", cpu: 4, mem: 16, price: 0.016 },
  "warp-windows-2025-x64-4x": { os: "Windows Server 2025", cpu: 4, mem: 16, price: 0.016 },
};

// The smallest WarpBuild runner per family. "size" lets the user step up.
const FAMILY = [
  { test: /^ubuntu-(latest|24\.04)$/, base: "warp-ubuntu-latest-x64", sizes: ["2x", "4x", "8x"] },
  { test: /^ubuntu-22\.04$/, base: "warp-ubuntu-2204-x64", sizes: ["2x", "4x"] },
  { test: /^ubuntu-(24\.04|22\.04|latest)-arm$/, base: "warp-ubuntu-latest-arm64", sizes: ["2x", "4x"] },
  { test: /^macos-(latest|15)(-arm64)?$/, base: "warp-macos-15-arm64", sizes: ["6x"] },
  { test: /^macos-14(-arm64)?$/, base: "warp-macos-14-arm64", sizes: ["6x"] },
  { test: /^macos-26(-arm64)?$/, base: "warp-macos-26-arm64", sizes: ["6x"] },
  { test: /^windows-(latest|2022)$/, base: "warp-windows-latest-x64", sizes: ["4x"] },
  { test: /^windows-2025$/, base: "warp-windows-2025-x64", sizes: ["4x"] },
];

// "step" 0 = smallest size, 1 = next size up, and so on (clamped).
export function mapLabel(labels, step = 0) {
  const ls = (Array.isArray(labels) ? labels : [labels]).map((l) => String(l).toLowerCase());
  if (ls.some((l) => l.startsWith("warp-"))) return { kind: "already", tag: ls.find((l) => l.startsWith("warp-")) };
  if (ls.includes("self-hosted")) return { kind: "self-hosted" };
  for (const l of ls) {
    const f = FAMILY.find((x) => x.test.test(l));
    if (f) {
      const size = f.sizes[Math.min(step, f.sizes.length - 1)];
      const tag = `${f.base}-${size}`;
      return { kind: "hosted", from: l, tag, ...WARP[tag] };
    }
  }
  return { kind: "unknown", from: ls[0] || "none" };
}
