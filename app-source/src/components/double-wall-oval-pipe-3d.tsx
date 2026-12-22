import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, RotateCw, X } from "lucide-react";
import { HomeButton } from "@/components/home-button";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { screwMesh, screwScale, type BuiltConnection } from "@/components/duct-connections";
import { ovalKit, type Kit } from "@/components/oval-elbow-3d";
import { fiberTexture, perfTexture, TYPE_LABEL } from "@/components/double-wall-pipe-3d";
import { shadowTexture, spangleTexture } from "@/components/spiral-pipe-3d";
import { DW_INS, DW_OVAL_3D_HASH, dwOvalHash, type DwConn, type DwIns, type DwType, type DwOvalPipe } from "@/lib/route";
import { OVAL_SIZES } from "@/lib/oval-sizes";

/**
 * Double Wall Oval, sheets 1-2: nominal major axis 8" to 60". The single wall oval table gives the same A x a
 * grid and initial spiral diameters; keep the sizes whose major axis is on the double wall chart (10" to 60").
 */
export const DW_OVAL_SIZES = OVAL_SIZES.filter((s) => s.A <= 60);
export const DW_OVAL_MAJORS: readonly number[] = [...new Set(DW_OVAL_SIZES.map((s) => s.A))].sort((x, y) => x - y);
export const dwOvalMinorsFor = (A: number) => DW_OVAL_SIZES.filter((s) => s.A === A).map((s) => s.a).sort((x, y) => x - y);
export const dwOvalSize = (A: number, a: number) => DW_OVAL_SIZES.find((s) => s.A === A && s.a === a) ?? null;
/** Gauge by nominal major axis, from the sheet 1 bands: 24 ga 8-17, 22 ga 18-22, 20 ga 23-46, 18 ga 48-60. */
export const dwOvalGauge = (A: number) => (A <= 17 ? 24 : A <= 22 ? 22 : A <= 46 ? 20 : 18);

/*
 * Interactive 3D model of double wall flat oval duct (Double Wall Duct > Oval), built like the double wall round
 * spiral pipe model (double-wall-pipe-3d.tsx): same viewer, materials, lighting, cutaway, controls (Shells
 * Solid / Solid or Solid / Perforated, Connection None / Coupling / Flange, Insulation 1" / 2" / 3", Play) and
 * readouts, with the round section replaced by a flat oval (A x a). Adds the pipe construction from sheet 3:
 * Spiral Oval Pipe (spiral lockseam, standard length 10'-0") or Long-Seam Oval Pipe (longitudinal seam, 5'-0").
 * Sizes and gauges from sheets 1-2 (Nominal / Actual I.D. Sizes - Gauge Chart).
 *
 * Assumptions (not on the sheets, flagged * in the UI): outside size = inside + 2 x insulation on both axes;
 * the gauge on the chart is the outer shell gauge and the liner is the same gauge; 1" insulation standard;
 * the liner is spiral-wound in both constructions; coupling / flange joints follow the double wall round joint
 * (Brent's drawing / sketch) with the same lengths. Units are inches; pipe axis is X, minor axis Y, major axis Z.
 */

type PlayState = "idle" | "playing" | "paused" | "done";
type ScrewItem = NonNullable<BuiltConnection["screws"]>["items"][number];
type Mats = { outer: THREE.Material; seam: THREE.Material; longSeam: THREE.Material; edge: THREE.Material; insul: THREE.Material; insulCut: THREE.Material; liner: THREE.Material; linerSeam: THREE.Material };
type Range = [number, number];

const STEP_PAUSE_MS = 250;
const SCREW_TURNS = 4;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const STEPS: Record<Exclude<DwConn, "none">, { title: string; text: string }[]> = {
  coupling: [
    { title: "Coupling · inner + outer", text: "Shown apart: the inner liners stick out past the outer shells; the outer pipe coupling (bead) and inner pipe coupling sit between. Press Play." },
    { title: "1 · Inner coupling", text: "The inner coupling slides into the lower inner liner, then the inner liners slide together on it." },
    { title: "2 · Screw the inner liners", text: "Screws go through both inner liners into the inner coupling." },
    { title: "3 · Outer coupling", text: "The outer coupling drops over the joint and the outer shells* slide together onto it, up to its bead." },
    { title: "4 · Screw the outer shells", text: "Screws go through both outer shells into the outer coupling." },
    { title: "Assembled", text: "Inner connected first, then the outer. * assumed (as the double wall round joint)" },
  ],
  flange: [
    { title: "Flange · each end capped", text: "Shown apart. Outer shell and inner liner both run out to one flange ring that caps the insulation; gasket between. Press Play." },
    { title: "1 · Flanges together", text: "The pipe ends meet flange face to face on the gasket." },
    { title: "2 · Screw the flanges", text: "Screws go through both flanges and the gasket." },
    { title: "Assembled", text: "Flanged joint: one flange per end, gasket, screws. * assumed (as the double wall round joint)" },
  ],
};
const CONN_LABEL: Record<DwConn, string> = { none: "None", coupling: "Coupling", flange: "Flange" };
export const PIPE_LABEL: Record<DwOvalPipe, string> = { spiral: "Spiral Oval Pipe", longseam: "Long-Seam Oval Pipe" };
const PIPE_LEN: Record<DwOvalPipe, string> = { spiral: "10′–0″", longseam: "5′–0″" };

const SECTION_LENGTH = 48; // 4 ft shown (same as the double wall round model)
const STRIP_PITCH = 5.6;
/** Cutaway window on the side facing the camera (+Z end of the oval): u is the fraction around the oval from the middle of the top flat. */
const CUT_U0 = 0.06;
const CUT_U1 = 0.25;
const CUT_OUTER = 13;
const CUT_STEP = 4;
const INS_SETBACK = 3;
const MAIN_LENGTH = 30;
const PIECE_LENGTH = 22;
const BEAD = 0.5;
const FLANGE_T = 0.12;
const GASKET_T = 0.125;
const FLANGE_APART = 4;
const S = 192; // samples around the oval

const inCut = (u: number) => u > CUT_U0 && u < CUT_U1;

function retime(items: ScrewItem[]) {
  const each = 0.3;
  items.forEach((it, i) => {
    it.start = items.length > 1 ? (i / (items.length - 1)) * (1 - each) : 0;
    it.end = it.start + each;
  });
}

function geo(pos: number[], uv: number[], idx: number[]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Oval surface at wall offset rho, x0..x1, from fraction u0 to u1 around. */
function ovalPatch(k: Kit, rho: number, x0: number, x1: number, u0: number, u1: number, segX = 1) {
  const segU = Math.max(2, Math.ceil((u1 - u0) * S));
  const P = k.perimeter(rho);
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= segX; i++) {
    const x = x0 + ((x1 - x0) * i) / segX;
    for (let j = 0; j <= segU; j++) {
      const u = u0 + ((u1 - u0) * j) / segU;
      const [y, z] = k.point(u, rho);
      pos.push(x, y, z);
      uv.push(u * P, x);
    }
  }
  for (let i = 0; i < segX; i++) {
    for (let j = 0; j < segU; j++) {
      const a = i * (segU + 1) + j;
      const b = a + segU + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  return geo(pos, uv, idx);
}

/** Side of a cutaway window along the wall: from rhoA to rhoB at fraction u, x0..x1. */
function sideFace(k: Kit, rhoA: number, rhoB: number, x0: number, x1: number, u: number) {
  const pos: number[] = [];
  const uv: number[] = [];
  for (const [x, rho] of [[x0, rhoA], [x1, rhoA], [x1, rhoB], [x0, rhoB]] as const) {
    const [y, z] = k.point(u, rho);
    pos.push(x, y, z);
    uv.push(rho, x);
  }
  return geo(pos, uv, [0, 1, 2, 0, 2, 3]);
}

/** Flat oval ring (plate) at x, from rho0 to rho1, fractions u0..u1 around (full ring when u0 = 0, u1 = 1). */
function plateSector(k: Kit, rho0: number, rho1: number, x: number, u0: number, u1: number) {
  const segU = Math.max(2, Math.ceil((u1 - u0) * S));
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (const rho of [rho0, rho1]) {
    for (let j = 0; j <= segU; j++) {
      const u = u0 + ((u1 - u0) * j) / segU;
      const [y, z] = k.point(u, rho);
      pos.push(x, y, z);
      uv.push(z, y);
    }
  }
  for (let j = 0; j < segU; j++) {
    const a = j;
    const b = segU + 1 + j;
    idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  return geo(pos, uv, idx);
}

/** Oval tube wall from rho0 to rho1, x from..to, surfaces at `radii`, open over the cutaway fractions inside each window. */
function ovalTube(k: Kit, add: (g: THREE.BufferGeometry, m: THREE.Material) => void, radii: number[], rho0: number, rho1: number, from: number, to: number, wins: Range[], surf: THREE.Material, cut: THREE.Material, end: THREE.Material) {
  const eps = 1e-3;
  const ws = wins
    .map(([a, b]): Range => [Math.max(a, from), Math.min(b, to)])
    .filter(([a, b]) => b - a > eps)
    .sort((p, q) => p[0] - q[0]);
  const parts: [number, number, boolean][] = [];
  let x = from;
  for (const [a, b] of ws) {
    if (a > x + eps) parts.push([x, a, false]);
    parts.push([a, b, true]);
    x = b;
  }
  if (x < to - eps) parts.push([x, to, false]);
  for (const [a, b, open] of parts) {
    const segX = Math.max(1, Math.round((b - a) / 12));
    if (open) {
      for (const r of radii) add(ovalPatch(k, r, a, b, CUT_U1, CUT_U0 + 1, segX), surf);
      for (const u of [CUT_U0, CUT_U1]) add(sideFace(k, rho0, rho1, a, b, u), cut);
      if (a > from + eps) add(plateSector(k, rho0, rho1, a, CUT_U0, CUT_U1), cut);
      if (b < to - eps) add(plateSector(k, rho0, rho1, b, CUT_U0, CUT_U1), cut);
    } else {
      for (const r of radii) add(ovalPatch(k, r, a, b, 0, 1, segX), surf);
    }
  }
  for (const xe of [from, to]) {
    const open = ws.some(([a, b]) => xe >= a - eps && xe <= b + eps);
    add(open ? plateSector(k, rho0, rho1, xe, CUT_U1, CUT_U0 + 1) : plateSector(k, rho0, rho1, xe, 0, 1), end);
  }
}

/**
 * One double wall oval duct section. rho = a / 2 (inner liner), t = insulation; outer shell offset = rho + t.
 */
function buildSection(k: Kit, rho: number, eqD: number, t: number, m: Mats, pipe: DwOvalPipe, spec: { liner?: Range; outer?: Range; ins?: Range; win: { o: Range; i: Range }[] }) {
  const group = new THREE.Group();
  const ro = rho + t;
  const w = Math.max(0.06, (eqD + 2 * t) * 0.006);
  const add = (g: THREE.BufferGeometry, mat: THREE.Material) => group.add(new THREE.Mesh(g, mat));
  const P = k.perimeter(ro);

  if (spec.outer) ovalTube(k, add, [ro], ro - w, ro + 0.005, spec.outer[0], spec.outer[1], spec.win.map((x) => x.o), m.outer, m.edge, m.edge);
  const rib = Math.min(0.2, 0.09 + (eqD + 2 * t) * 0.004);
  const spiralRun = (r: number, x0: number, x1: number, phase: number, tr: number, mat: THREE.Material, cut: boolean) => {
    // Helix sampled finely; drop the pieces that fall in a cutaway window.
    const len = x1 - x0;
    const n = Math.max(8, Math.round((len / STRIP_PITCH) * 120));
    let run: THREE.Vector3[] = [];
    const flush = () => {
      if (run.length > 1) {
        const curve = new THREE.CatmullRomCurve3(run);
        add(new THREE.TubeGeometry(curve, run.length, tr, 6, false), mat);
      }
      run = [];
    };
    for (let i = 0; i <= n; i++) {
      const f = i / n;
      const x = x0 + f * len;
      const u = ((x / STRIP_PITCH + phase) % 1 + 1) % 1;
      const hole = cut && x > -CUT_OUTER - tr * 2 && x < CUT_OUTER + tr * 2 && inCut(u);
      const holeJ = cut && spec.win.some(({ o }) => x > o[0] - tr * 2 && x < o[1] + tr * 2) && inCut(u);
      if (hole || holeJ) {
        flush();
        continue;
      }
      const [y, z] = k.point(u, r);
      run.push(new THREE.Vector3(x, y, z));
    }
    flush();
  };
  /** Longitudinal seam along X at fraction u, split around the cutaway windows. */
  const longSeam = (r: number, tr: number, x0: number, x1: number, u: number, mat: THREE.Material, wins: Range[]) => {
    const cuts = (inCut(u) ? wins : []).map(([a, b]): Range => [Math.max(a - tr * 2, x0), Math.min(b + tr * 2, x1)]).filter(([a, b]) => b > a).sort((p, q) => p[0] - q[0]);
    let x = x0;
    const pieces: Range[] = [];
    for (const [a, b] of cuts) {
      if (a > x) pieces.push([x, a]);
      x = Math.max(x, b);
    }
    if (x < x1) pieces.push([x, x1]);
    for (const [a, b] of pieces) if (b - a > tr * 2) longRun(r + tr * 0.15, a, b, u, tr, mat);
  };
  const longRun = (r: number, x0: number, x1: number, u: number, tr: number, mat: THREE.Material) => {
    const [y, z, ny, nz] = k.point(u, r);
    const c = new THREE.LineCurve3(new THREE.Vector3(x0 + tr, y, z), new THREE.Vector3(x1 - tr, y, z));
    void ny;
    void nz;
    add(new THREE.TubeGeometry(c, 1, tr, 6, false), mat);
  };
  if (spec.outer) {
    const [o0, o1] = spec.outer;
    if (pipe === "spiral") {
      spiralRun(ro + rib * 0.15, o0, o1, 0, rib, m.seam, true);
      spiralRun(ro + rib * 0.05, o0, o1, (rib * 2.1) / P, rib * 0.75, m.seam, true);
    } else {
      // Longitudinal seam along the lower front of the +Z rounded end, just below the cutaway, as the long-seam drawing's seam line.
      longSeam(ro, rib * 1.3, o0, o1, 0.285, m.longSeam, spec.win.map((x) => x.o));
    }
  }

  if (spec.ins) ovalTube(k, add, [rho + w * 0.6, ro - w], rho + w * 0.6, ro - w, spec.ins[0], spec.ins[1], spec.win.map((x) => x.i), m.insul, m.insulCut, m.insulCut);

  if (!spec.liner) return group;
  const [l0, l1] = spec.liner;
  add(ovalPatch(k, rho, l0, l1, 0, 1, Math.max(2, Math.round((l1 - l0) / 12))), m.liner);
  for (const x of [l0, l1]) add(plateSector(k, rho - w * 0.5, rho + w * 0.5, x, 0, 1), m.edge);
  const lrib = rib * 0.55;
  // Inner liner: spiral lock seam (assumed the same in both constructions; the sheets draw the liner dashed).
  const n = Math.max(8, Math.round(((l1 - l0) / STRIP_PITCH) * 120));
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i++) {
    const x = l0 + ((l1 - l0) * i) / n;
    const u = ((x / STRIP_PITCH + 0.6) % 1 + 1) % 1;
    const [y, z] = k.point(u, rho - lrib * 0.4);
    pts.push(new THREE.Vector3(x, y, z));
  }
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, lrib, 6, false), m.linerSeam);
  return group;
}

/** Oval pipe coupling sleeve centred on x = 0, offset rc (outer surface), wall w, optional bead. */
function buildPC(k: Kit, rc: number, len: number, w: number, beadTo: number | null, cut: boolean, mat: THREE.Material, edge: THREE.Material) {
  const group = new THREE.Group();
  const add = (g: THREE.BufferGeometry, m: THREE.Material) => group.add(new THREE.Mesh(g, m));
  const h = len / 2;
  ovalTube(k, add, cut ? [rc] : [rc, rc - w], rc - w, rc, -h, h, cut ? [[-h - 1, h + 1]] : [], mat, edge, edge);
  if (beadTo !== null) ovalTube(k, add, [beadTo], rc, beadTo, -BEAD / 2, BEAD / 2, [[-h - 1, h + 1]], mat, edge, edge);
  return group;
}

/** Flat oval ring x0..x1 from rho0 to rho1 (flange plate or gasket). */
function flatRing(k: Kit, rho0: number, rho1: number, x0: number, x1: number, mat: THREE.Material, lip: boolean) {
  const group = new THREE.Group();
  const add = (g: THREE.BufferGeometry) => group.add(new THREE.Mesh(g, mat));
  add(plateSector(k, rho0, rho1, x0, 0, 1));
  add(plateSector(k, rho0, rho1, x1, 0, 1));
  add(ovalPatch(k, rho1, x0, x1, 0, 1));
  add(ovalPatch(k, rho0, x0, x1, 0, 1));
  if (lip) {
    const tor = new THREE.TubeGeometry(new k.Loop(rho1, (x0 + x1) / 2), 192, 0.07, 8, true);
    add(tor);
  }
  return group;
}

/** Screws around the oval at two x positions, standing on the surface and driven inward along the normal. */
function ovalScrews(k: Kit, rho: number, xs: number[], n: number, scale: number, mat: THREE.Material, axial = false, faceTo = -1) {
  const group = new THREE.Group();
  const items: ScrewItem[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  xs.forEach((x, side) => {
    for (let i = 0; i < n; i++) {
      const u = ((i + (xs.length > 1 ? side * 0.5 : 0.5)) / n) % 1;
      const [y, z, ny, nz] = k.point(u, rho);
      const obj = new THREE.Group();
      obj.position.set(x, y, z);
      const dir = axial ? new THREE.Vector3(faceTo, 0, 0) : new THREE.Vector3(0, ny, nz);
      obj.quaternion.setFromUnitVectors(up, dir);
      const s = screwMesh(scale, mat);
      obj.add(s.obj);
      obj.userData.u = u;
      group.add(obj);
      const win = xs.length > 1 ? 0.5 : 1;
      const each = win * (xs.length > 1 ? 0.55 : 0.4);
      const start = side * win + (i / Math.max(1, n - 1)) * (win - each);
      items.push({ obj, drive: s.obj, start, end: start + each, lift: s.length + 0.5 * scale });
    }
  });
  return { group, items };
}

const screwCount = (d: number) => (d <= 6 ? 3 : d <= 10 ? 4 : d <= 14 ? 5 : d <= 18 ? 6 : 8) + 2;

function disposeGroup(group: THREE.Object3D) {
  group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry.dispose();
  });
}

export default function DoubleWallOvalPipe3D({
  onClose,
  initialType = "ss",
  initialIns = 1,
  initialConn = "coupling",
  initialPipe = "spiral",
}: {
  onClose: () => void;
  initialType?: DwType;
  initialIns?: DwIns;
  initialConn?: DwConn;
  initialPipe?: DwOvalPipe;
}) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<{
    set: (A: number, a: number, t: DwIns, type: DwType, c: DwConn, p: DwOvalPipe) => void;
    reset: () => void;
    play: () => void;
  } | null>(null);
  const [play, setPlay] = useState<PlayState>("idle");
  const [major, setMajor] = useState(25);
  const [minor, setMinor] = useState(16);
  const [type, setType] = useState<DwType>(initialType);
  const [ins, setIns] = useState<DwIns>(initialIns);
  const [connection, setConnection] = useState<DwConn>(initialConn);
  const [pipe, setPipe] = useState<DwOvalPipe>(initialPipe);
  const [step, setStep] = useState(0);
  const [failed, setFailed] = useState(false);
  const [hint, setHint] = useState(true);
    const minors = dwOvalMinorsFor(major);
  const gOuter = dwOvalGauge(major);

  useEffect(() => setType(initialType), [initialType]);
  useEffect(() => setIns(initialIns), [initialIns]);
  useEffect(() => setConnection(initialConn), [initialConn]);
  useEffect(() => setPipe(initialPipe), [initialPipe]);
  useEffect(() => {
    if (location.hash.startsWith(DW_OVAL_3D_HASH)) history.replaceState(history.state, "", location.pathname + location.search + dwOvalHash(type, ins, connection, pipe));
  }, [type, ins, connection, pipe]);

  useEffect(() => {
    const el = host.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.style.touchAction = "none";
    renderer.domElement.setAttribute("role", "img");
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    scene.environment = pmrem.fromScene(room, 0.04).texture;
    room.dispose();
    pmrem.dispose();
    scene.add(new THREE.HemisphereLight(0xf4f7fb, 0x7d8b99, 0.7));
    const sun = new THREE.DirectionalLight(0xffffff, 1.6);
    sun.position.set(30, 60, 40);
    scene.add(sun);

    const spangle = spangleTexture();
    spangle.repeat.set(1 / 10, 1 / 10);
    const fiber = fiberTexture();
    const perf = perfTexture();
    const outer = new THREE.MeshStandardMaterial({ color: 0xffffff, map: spangle, metalness: 0.82, roughness: 0.36, envMapIntensity: 0.95, side: THREE.DoubleSide });
    const seam = new THREE.MeshStandardMaterial({ color: 0xd4d9de, metalness: 0.85, roughness: 0.3, envMapIntensity: 1.05 });
    // Long-seam pipe: the longitudinal seam drawn a little darker so it reads against the galvanized shell.
    const longSeamMat = new THREE.MeshStandardMaterial({ color: 0x8e99a5, metalness: 0.7, roughness: 0.4, envMapIntensity: 0.8 });
    const edge = new THREE.MeshStandardMaterial({ color: 0xf4f7fa, metalness: 0.6, roughness: 0.25, envMapIntensity: 1.3, side: THREE.DoubleSide });
    const insul = new THREE.MeshStandardMaterial({ color: 0xf0b640, map: fiber, metalness: 0, roughness: 0.95, envMapIntensity: 0.55, side: THREE.DoubleSide });
    const insulCut = new THREE.MeshStandardMaterial({ color: 0xd9962a, map: fiber, metalness: 0, roughness: 1, envMapIntensity: 0.45, side: THREE.DoubleSide });
    const linerSolid = new THREE.MeshStandardMaterial({ color: 0xdfe3e7, map: spangle, metalness: 0.8, roughness: 0.4, envMapIntensity: 0.85, side: THREE.DoubleSide });
    const linerPerf = linerSolid.clone();
    linerPerf.alphaMap = perf;
    linerPerf.alphaTest = 0.5;
    linerPerf.alphaToCoverage = true;
    const linerSeam = new THREE.MeshStandardMaterial({ color: 0xc9cfd5, metalness: 0.85, roughness: 0.35 });
    const couplingMat = new THREE.MeshStandardMaterial({ color: 0xf2f5f8, metalness: 0.8, roughness: 0.24, envMapIntensity: 1.25, side: THREE.DoubleSide });
    const screwMat = new THREE.MeshStandardMaterial({ color: 0x6f7a86, metalness: 0.75, roughness: 0.32, envMapIntensity: 1.1 });
    const gasketMat = new THREE.MeshStandardMaterial({ color: 0x1c1d20, metalness: 0, roughness: 0.92, envMapIntensity: 0.4, side: THREE.DoubleSide });

    const shadowTex = shadowTexture();
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2;
    scene.add(shadow);

    const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 2000);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.rotateSpeed = 0.8;
    controls.autoRotate = false;
    controls.addEventListener("start", () => setHint(false));

    let model: THREE.Group | null = null;
    let focus: { focusX: number; focusR: number } | null = null;
    let fitDistance = 100;
    const frame = (d: number) => {
      const upright = camera.aspect < 0.9;
      if (!model) return;
      model.rotation.z = upright ? Math.PI / 2 : 0;
      model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model);
      if (upright) {
        shadow.scale.set(d * 2.4, d * 2.4, 1);
        shadow.position.set(0, box.min.y - 0.05, 0);
      } else {
        shadow.scale.set((box.max.x - box.min.x) * 1.15, d * 2.2, 1);
        shadow.position.set((box.max.x + box.min.x) / 2, box.min.y - 0.05, 0);
      }
      const vHalf = THREE.MathUtils.degToRad(camera.fov) / 2;
      const hHalf = Math.atan(Math.tan(vHalf) * camera.aspect);
      const along = SECTION_LENGTH / 2 + d * 0.3;
      const across = d / 2 + d * 0.15;
      const halfH = upright ? along : across + SECTION_LENGTH * 0.12;
      const halfW = upright ? across : along * 0.92;
      fitDistance = Math.max(halfH / Math.tan(vHalf), halfW / Math.tan(hHalf)) * 1.12 + d / 2;
      if (focus) {
        const at = model.localToWorld(new THREE.Vector3(focus.focusX - (upright ? focus.focusR * 0.22 : 0), 0, 0));
        const dist = focus.focusR / Math.sin(Math.min(vHalf, hHalf));
        const dir = (upright ? new THREE.Vector3(0.55, 0.5, 1) : new THREE.Vector3(1, 0.45, 0.9)).normalize();
        camera.position.copy(at).addScaledVector(dir, dist);
        controls.target.copy(at);
      } else {
        const dir = (upright ? new THREE.Vector3(0.42, 0.3, 1) : new THREE.Vector3(0.45, 0.42, 1)).normalize();
        camera.position.copy(dir.multiplyScalar(fitDistance));
        controls.target.set(0, 0, 0);
      }
      controls.minDistance = Math.max(2, d * 0.35);
      controls.maxDistance = fitDistance * 2.2;
      camera.near = Math.max(0.05, d * 0.02);
      camera.far = fitDistance * 6;
      camera.updateProjectionMatrix();
      controls.update();
    };

    type Step = { ms: number; cap: number; moves?: { obj: THREE.Object3D; delta: number }[]; screws?: ScrewItem[] };
    let steps: Step[] = [];
    let bases = new Map<THREE.Object3D, number>();
    let allScrews: ScrewItem[] = [];
    let playMs = 0;
    let doneCap = 0;
    let playT = 0;
    let playing = false;
    let lastTime = 0;
    let shownCap = -1;
    const showCap = (c: number) => {
      if (c !== shownCap) {
        shownCap = c;
        setStep(c);
      }
    };
    const pose = (t: number | null) => {
      const off = new Map<THREE.Object3D, number>();
      for (const k of bases.keys()) off.set(k, 0);
      for (const sc of allScrews) sc.obj.visible = false;
      let start = 0;
      let cap = 0;
      for (const st of steps) {
        const raw = t === null ? -1 : (t - start) / st.ms;
        const p = Math.max(0, Math.min(1, raw));
        if (t !== null && t >= start) cap = st.cap;
        for (const m of st.moves ?? []) off.set(m.obj, (off.get(m.obj) ?? 0) + m.delta * easeInOut(p));
        for (const sc of st.screws ?? []) {
          const shown = raw >= sc.start;
          sc.obj.visible = shown;
          if (!shown) continue;
          const u = Math.min(1, (raw - sc.start) / (sc.end - sc.start));
          const e = easeInOut(u);
          sc.drive.position.y = sc.lift * (1 - e);
          sc.drive.rotation.y = -e * SCREW_TURNS * Math.PI * 2;
          sc.drive.scale.setScalar(Math.min(1, 0.4 + u * 4));
        }
        start += st.ms;
      }
      for (const [obj, base] of bases) obj.position.x = base + (off.get(obj) ?? 0);
      showCap(t === null ? 0 : t >= playMs ? doneCap : cap);
    };
    const stopPlay = () => {
      playing = false;
      playT = 0;
      pose(null);
      setPlay("idle");
    };
    const togglePlay = () => {
      if (!steps.length) return;
      if (playing) {
        playing = false;
        setPlay("paused");
        return;
      }
      if (playT === 0 || playT >= playMs) {
        playT = 0;
        pose(0);
      }
      playing = true;
      lastTime = performance.now();
      setPlay("playing");
    };
    const stepPlay = (now: number) => {
      if (!playing) return;
      playT = Math.min(playMs, playT + (now - lastTime));
      lastTime = now;
      pose(playT);
      if (playT >= playMs) {
        playing = false;
        setPlay("done");
      }
    };

    let cur = { A: 25, a: 16, t: 1 as DwIns, type: "ss" as DwType, c: initialConn, p: initialPipe };
    const build = () => {
      if (model) {
        scene.remove(model);
        disposeGroup(model);
      }
      const { A, a, t, type: ty, c, p: pp } = cur;
      const k = ovalKit(A, a);
      const rho = a / 2;
      const eqD = k.eqD;
      const ro = rho + t;
      const OD = eqD + 2 * t;
      const w = Math.max(0.06, OD * 0.006);
      const mats: Mats = { outer, seam, longSeam: longSeamMat, edge, insul, insulCut, liner: ty === "sp" ? linerPerf : linerSolid, linerSeam };
      const sec = (spec: Parameters<typeof buildSection>[6]) => buildSection(k, rho, eqD, t, mats, pp, spec);
      model = new THREE.Group();
      steps = [];
      bases = new Map();
      allScrews = [];
      const pause: Step = { ms: STEP_PAUSE_MS, cap: -1 };
      const move = (obj: THREE.Object3D, delta: number) => {
        if (!bases.has(obj)) bases.set(obj, obj.position.x);
        return { obj, delta };
      };
      const kOut = screwScale(OD);
      if (c === "none") {
        const h = SECTION_LENGTH / 2;
        const ie = h - INS_SETBACK;
        model.add(sec({ liner: [-h, h], outer: [-h, h], ins: [-ie, ie], win: [{ o: [-CUT_OUTER, CUT_OUTER], i: [-CUT_OUTER + CUT_STEP, CUT_OUTER - CUT_STEP] }] }));
        focus = null;
      } else if (c === "coupling") {
        const Ci = eqD <= 12 ? 4 : 6;
        const Co = OD <= 12 ? 4 : 6;
        const Pj = Co + 0.75;
        const back = Pj - BEAD / 2;
        const gap = eqD <= 8 ? 1 : eqD <= 16 ? 1.25 : 1.5;
        const insEnd = Co / 2 + 0.1;
        const bead = BEAD / 2;
        model.add(sec({ liner: [-MAIN_LENGTH, 0], win: [] }));
        const aO = sec({ outer: [-MAIN_LENGTH, -bead], ins: [-MAIN_LENGTH, -insEnd], win: [{ o: [-bead - 13, -bead], i: [-insEnd - 4, -insEnd] }] });
        aO.position.x = -back;
        model.add(aO);
        const innerPC = buildPC(k, rho - w * 0.5 - 0.03, Ci, w, null, false, couplingMat, edge);
        innerPC.position.x = gap + Ci / 2;
        model.add(innerPC);
        const Sj = gap + Ci + gap + Co + gap;
        const B = new THREE.Group();
        B.position.x = Sj;
        model.add(B);
        B.add(sec({ liner: [0, PIECE_LENGTH], win: [] }));
        const bO = sec({ outer: [bead, PIECE_LENGTH], ins: [insEnd, PIECE_LENGTH], win: [{ o: [bead, bead + 13], i: [insEnd, insEnd + 4] }] });
        bO.position.x = back;
        B.add(bO);
        const outerPC = buildPC(k, ro - w - 0.03, Co, w, ro + 0.14, true, couplingMat, edge);
        const parkAt = Co / 2 + 0.4;
        outerPC.position.x = -gap - Co / 2;
        B.add(outerPC);
        const innerS = ovalScrews(k, rho + 0.01, [-Ci / 4, Ci / 4], screwCount(eqD), screwScale(eqD), screwMat);
        model.add(innerS.group);
        const outerS = ovalScrews(k, ro + 0.01, [-bead - Co / 4, bead + Co / 4], screwCount(OD), kOut, screwMat);
        const keep = outerS.items.filter((it) => {
          const u = it.obj.userData.u as number;
          const ok = !inCut(u);
          if (!ok) outerS.group.remove(it.obj);
          return ok;
        });
        retime(keep);
        model.add(outerS.group);
        allScrews = [...innerS.items, ...keep];
        steps = [
          { ms: 1400, cap: 1, moves: [move(innerPC, -(gap + Ci / 2)), move(outerPC, parkAt + gap + Co / 2)] },
          { ms: 1500, cap: 1, moves: [move(B, -Sj)] },
          { ...pause, cap: 2 },
          { ms: 2200, cap: 2, screws: innerS.items },
          { ...pause, cap: 3 },
          { ms: 1300, cap: 3, moves: [move(outerPC, -parkAt)] },
          { ms: 1600, cap: 3, moves: [move(aO, back), move(bO, -back)] },
          { ...pause, cap: 4 },
          { ms: 2200, cap: 4, screws: keep },
        ];
        const f0 = -Pj - 4;
        const f1 = Sj + Pj + 4;
        focus = { focusX: (f0 + f1) / 2, focusR: Math.hypot((f1 - f0) / 2, ro + 0.6) * 1.05 };
      } else {
        const fw = OD <= 12 ? 1.25 : 1.5;
        const rf = ro + fw;
        const ft = FLANGE_T;
        const gt = GASKET_T;
        const Sj = FLANGE_APART;
        const B = new THREE.Group();
        B.position.x = Sj;
        model.add(B);
        const r0 = rho - w * 0.5;
        model.add(sec({ liner: [-MAIN_LENGTH, -ft], outer: [-MAIN_LENGTH, -ft], ins: [-MAIN_LENGTH, -ft], win: [{ o: [-14, -ft], i: [-10, -ft] }] }));
        model.add(flatRing(k, r0, rf, -ft, 0, couplingMat, true));
        const b0 = gt + ft;
        B.add(sec({ liner: [b0, b0 + PIECE_LENGTH], outer: [b0, b0 + PIECE_LENGTH], ins: [b0, b0 + PIECE_LENGTH], win: [{ o: [b0, b0 + 14], i: [b0, b0 + 10] }] }));
        B.add(flatRing(k, r0, rf, gt, b0, couplingMat, true));
        const gasket = flatRing(k, r0 + 0.02, rf - 0.03, 0, gt, gasketMat, false);
        gasket.position.x = Sj / 2;
        model.add(gasket);
        const fS = ovalScrews(k, (ro + rf) / 2, [b0], 12, kOut, screwMat, true, -1);
        model.add(fS.group);
        allScrews = fS.items;
        steps = [
          { ms: 1900, cap: 1, moves: [move(B, -Sj), move(gasket, -Sj / 2)] },
          { ...pause, cap: 2 },
          { ms: 2400, cap: 2, screws: fS.items },
        ];
        focus = { focusX: Sj / 2, focusR: Math.hypot(Sj / 2 + 7, rf + 0.3) * 0.85 };
      }
      doneCap = c === "none" ? 0 : STEPS[c].length - 1;
      steps = steps.map((st, i) => (st.cap === -1 ? { ...st, cap: steps[i + 1]?.cap ?? 0 } : st));
      playMs = steps.reduce((sum, st) => sum + st.ms, 0);
      stopPlay();
      scene.add(model);
      renderer.domElement.setAttribute(
        "aria-label",
        `3D double wall ${PIPE_LABEL[pp].toLowerCase()}, ${TYPE_LABEL[ty]}, ${A} by ${a} inch inside, ${t} inch insulation, ${A + 2 * t} by ${a + 2 * t} inch outside, ${c === "none" ? "cut away to show the layers" : c === "coupling" ? "inner and outer coupling joint, cut away" : "flanged joint, cut away"}. Drag to turn, pinch to zoom.`,
      );
      frame(a + 2 * t + (A - a) * 0.35);
    };

    const resize = () => {
      const w = el.clientWidth || 1;
      const h = el.clientHeight || 1;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const robs = new ResizeObserver(() => {
      resize();
      frame(cur.a + 2 * cur.t + (cur.A - cur.a) * 0.35);
    });
    robs.observe(el);

    api.current = {
      set: (A, a, t, ty, c, p) => {
        if (model && A === cur.A && a === cur.a && t === cur.t && ty === cur.type && c === cur.c && p === cur.p) return;
        cur = { A, a, t, type: ty, c, p };
        build();
      },
      reset: () => {
        stopPlay();
        frame(cur.a + 2 * cur.t + (cur.A - cur.a) * 0.35);
      },
      play: togglePlay,
    };

    renderer.setAnimationLoop((now) => {
      stepPlay(now);
      controls.update();
      renderer.render(scene, camera);
    });

    return () => {
      api.current = null;
      robs.disconnect();
      renderer.setAnimationLoop(null);
      controls.dispose();
      if (model) disposeGroup(model);
      shadow.geometry.dispose();
      (shadow.material as THREE.Material).dispose();
      [outer, seam, longSeamMat, edge, insul, insulCut, linerSolid, linerPerf, linerSeam, couplingMat, screwMat, gasketMat].forEach((m) => m.dispose());
      [spangle, fiber, perf, shadowTex].forEach((t) => t.dispose());
      scene.environment?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, []);

  useEffect(() => {
    api.current?.set(major, minor, ins, type, connection, pipe);
  }, [major, minor, ins, type, connection, pipe]);

  const radio = "btn-raised btn-raised-sm h-10 rounded-[0.65rem] font-display text-lg leading-none short:h-8";
  const label = "text-[11px] font-medium tracking-wide text-muted uppercase";
  const sel = "btn-raised btn-raised-sm mt-1 h-10 rounded-[0.65rem] px-1 font-display text-lg";

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-gradient-to-b from-[#eef2f6] to-[#bcc7d3]" role="dialog" aria-modal="true" aria-label="3D model: double wall oval duct">
      <header className="flex items-center gap-2 bg-accent px-3 py-2 text-accent-ink" style={{ paddingTop: "max(0.5rem, env(safe-area-inset-top))" }}>
        <div className="min-w-0 flex-1">
          <p className="font-display text-xl leading-none tracking-wide">3D MODEL</p>
          <p className="truncate text-xs text-white/80">
            Double Wall Oval · {PIPE_LABEL[pipe]} · {TYPE_LABEL[type]}
          </p>
        </div>
        <HomeButton variant="round" />
        <button type="button" onClick={onClose} className="grid size-10 place-items-center rounded-full bg-white/15 active:bg-white/25" aria-label="Close 3D model">
          <X className="size-6" />
        </button>
      </header>
      <div ref={host} className="relative min-h-0 flex-1">
        {failed && <p className="absolute inset-0 grid place-items-center px-8 text-center text-sm text-muted">3D isn&apos;t available on this device (WebGL is turned off or not supported).</p>}
        {hint && !failed && <p className="pointer-events-none absolute inset-x-0 top-3 text-center text-xs font-medium text-steel">Drag to turn · pinch to zoom</p>}
        {!failed &&
          (connection !== "none" ? (
            <div
              className="pointer-events-none absolute inset-x-3 bottom-3 rounded-[0.65rem] border border-[#8e9bab]/60 bg-surface/90 px-3 py-2 shadow-[0_2px_8px_rgb(0_28_64/0.18)] short:inset-x-auto short:top-3 short:bottom-auto short:left-3 short:py-1"
              aria-live="polite"
              data-testid="connection-caption"
              data-step={step}
            >
              <p className="font-display text-lg leading-tight text-accent">{STEPS[connection][step]?.title}</p>
              <p className="text-xs leading-snug text-ink short:hidden">{STEPS[connection][step]?.text}</p>
            </div>
          ) : (
            <ul
              className="pointer-events-none absolute bottom-3 left-3 flex flex-col gap-1 rounded-[0.65rem] border border-[#8e9bab]/60 bg-surface/90 px-2.5 py-1.5 text-xs leading-tight text-ink shadow-[0_2px_8px_rgb(0_28_64/0.18)] short:top-3 short:bottom-auto"
              aria-label="Layers"
              data-testid="layer-key"
            >
              <li className="flex items-center gap-1.5">
                <span className="size-3 shrink-0 rounded-sm bg-[#c9d0d7] ring-1 ring-[#7d8b99]" />
                <span>
                  <b className="font-semibold">Outer shell</b> · solid · {major + 2 * ins}&Prime; × {minor + 2 * ins}&Prime; OD*
                </span>
              </li>
              <li className="flex items-center gap-1.5">
                <span className="size-3 shrink-0 rounded-sm bg-[#e6c45e] ring-1 ring-[#a88a2e]" />
                <span>
                  <b className="font-semibold">Insulation</b> · {ins}&Prime; fiberglass, 1-1/2 lb
                </span>
              </li>
              <li className="flex items-center gap-1.5">
                <span className="size-3 shrink-0 rounded-sm ring-1 ring-[#7d8b99]" style={{ background: type === "sp" ? "radial-gradient(circle, #5b6876 28%, #e3e7eb 32%) 0 0 / 6px 6px" : "#e3e7eb" }} />
                <span>
                  <b className="font-semibold">Inner liner</b> · {type === "sp" ? "perforated" : "solid"} · {major}&Prime; × {minor}&Prime; ID
                </span>
              </li>
            </ul>
          ))}
      </div>
      <div className="border-t border-[#8e9bab]/50 bg-surface/90 px-3 pt-2 short:pt-1">
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Pipe">
          <span className={`${label} col-span-2 -mb-1`}>Pipe · sheet 3</span>
          {(["spiral", "longseam"] as const).map((p) => (
            <button key={p} type="button" role="radio" aria-checked={pipe === p} onClick={() => setPipe(p)} className={`${radio} px-0 text-base`}>
              {PIPE_LABEL[p]}
            </button>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Shells: outer / inner">
          <span className={`${label} col-span-2 -mb-1`}>Shells · outer / inner</span>
          {(["ss", "sp"] as const).map((t) => (
            <button key={t} type="button" role="radio" aria-checked={type === t} onClick={() => setType(t)} className={radio}>
              {TYPE_LABEL[t]}
            </button>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Connection">
          <span className={`${label} col-span-3 -mb-1`}>Connection</span>
          {(["none", "coupling", "flange"] as const).map((c) => (
            <button key={c} type="button" role="radio" aria-checked={connection === c} onClick={() => setConnection(c)} className={`${radio} px-0`}>
              {CONN_LABEL[c]}
            </button>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-6 gap-2">
          <div className="col-span-3 grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Insulation thickness">
            <span className={`${label} col-span-3 -mb-1`}>Insulation</span>
            {DW_INS.map((t) => (
              <button key={t} type="button" role="radio" aria-checked={ins === t} aria-label={`${t} inch insulation`} onClick={() => setIns(t)} className={`${radio} px-0`}>
                {t}&Prime;
              </button>
            ))}
          </div>
          {connection !== "none" && !failed ? (
            <div className="col-span-3 flex flex-col">
              <span className={`${label} -mb-1`}>How it goes together</span>
              <button
                type="button"
                onClick={() => api.current?.play()}
                aria-label={play === "playing" ? "Pause" : play === "done" ? "Replay how it goes together" : "Play how it goes together"}
                className={`${radio} mt-2 flex items-center justify-center gap-1.5`}
              >
                {play === "playing" ? <Pause className="size-4" aria-hidden="true" /> : play === "done" ? <RotateCw className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
                {play === "playing" ? "Pause" : play === "done" ? "Replay" : play === "paused" ? "Resume" : "Play"}
              </button>
            </div>
          ) : null}
        </div>
      </div>
      <div className="flex items-center gap-1.5 bg-surface/90 px-3 py-2" style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}>
        <label className="flex w-[4.6rem] shrink-0 flex-col">
          <span className={label}>Major A</span>
          <select
            value={major}
            onChange={(e) => {
              const A = Number(e.target.value);
              setMajor(A);
              const ms = dwOvalMinorsFor(A);
              if (!ms.includes(minor)) setMinor(ms.reduce((b, m) => (Math.abs(m - minor) < Math.abs(b - minor) ? m : b), ms[0]));
            }}
            className={sel}
            aria-label="Major axis A"
          >
            {DW_OVAL_MAJORS.map((d) => (
              <option key={d} value={d}>
                {d}&Prime;
              </option>
            ))}
          </select>
        </label>
        <label className="flex w-[4.6rem] shrink-0 flex-col">
          <span className={label}>Minor a</span>
          <select value={minor} onChange={(e) => setMinor(Number(e.target.value))} className={sel} aria-label="Minor axis a">
            {minors.map((d) => (
              <option key={d} value={d}>
                {d}&Prime;
              </option>
            ))}
          </select>
        </label>
        <div className="min-w-0 flex-1 text-[11px] leading-snug whitespace-nowrap text-ink" data-testid="dw-readout">
          <p className="truncate">
            <b className="font-semibold">
              {major}&Prime; × {minor}&Prime; ID · {major + 2 * ins}&Prime; × {minor + 2 * ins}&Prime; OD*
            </b>
          </p>
          <p className="truncate">
            {gOuter} ga outer · {gOuter} ga liner*
          </p>
          <p className="truncate text-muted">
            * assumed · {connection === "none" ? "4′ shown" : "joint shown"} · std {PIPE_LEN[pipe]}
          </p>
        </div>
        <button type="button" onClick={() => api.current?.reset()} className="btn-raised btn-raised-sm grid size-11 shrink-0 place-items-center rounded-[0.65rem]" aria-label="Reset view">
          <RotateCcw className="size-5" />
        </button>
      </div>
    </div>
  );
}
