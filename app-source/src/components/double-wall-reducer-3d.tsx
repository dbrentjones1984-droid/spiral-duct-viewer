import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, RotateCw, X } from "lucide-react";
import { HomeButton } from "@/components/home-button";
import { ModelSubtitle } from "@/components/model-subtitle";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { buildFlangeScrews, JOIN_LENGTH, type BuiltConnection } from "@/components/duct-connections";
import { shadowTexture, spangleTexture } from "@/components/spiral-pipe-3d";
import {
  buildSection,
  disposeGroup,
  drawWall,
  easeInOut,
  fiberTexture,
  FLANGE_APART,
  FLANGE_T,
  flatRing,
  GASKET_T,
  SCREW_TURNS,
  segsFor,
  STEP_PAUSE_MS,
  type DwMats,
} from "@/components/double-wall-pipe-3d";
import { buildEnd, STICK_OUT } from "@/components/double-wall-elbow-3d";
import { COLLAR, CR_TABLE_MAX, CRIMP_TAPER, CRIMP_X, crimpScrews, eccentricLength, gridGeo, reducerLength, TEX_LENGTH } from "@/components/gored-elbow-3d";
import { DW_INS, DW_RED_3D_HASH, DW_RED_TYPES, dwRedHash, type DwElbowConn, type DwIns, type DwRedType } from "@/lib/route";
import { dwFittingGauge, STOCK_DIAMETERS } from "@/lib/sheets";

/*
 * Interactive 3D model of the double wall round reducers (Double Wall Fittings > Round, Brent's "Concentric and Eccentric
 * Reducer" sheet, printed page 13): DCR concentric and DER eccentric, large end A down to small end B. One model with a
 * type picker. The single wall round reducer's build (gored-elbow-3d.tsx, buildReducer: a cone R long between the two
 * ends, a seam at each end, 2" collars; the ER's bottom line flat, as drawn) drawn twice, as the double wall fittings: the
 * inner liner at the inside diameter and the outer shell at the diameter + 2 x insulation (1", 2" or 3"), the insulation
 * between. Exterior only, no cutaway; solid liner only (Brent: no perforated option on fittings). Each end is the double
 * wall fittings' end (buildEnd in double-wall-elbow-3d.tsx): a 2" outer collar, the inner collar 2" past it.
 * R from the sheet, as the single wall reducer and the double wall tees' reducers: DCR by the reduction A - B (1"-4" -> 4,
 * 5"-8" -> 8, 9"-12" -> 12, 13"-16" -> 16), DER 6" for 1"-3", else (A - B) x 1.5.
 * Connection (None / Slip Joint / Flange) on the small B end, as the other double wall fittings (same steps).
 * Assumed (flagged * in the UI): A and B are the inside (liner) diameters, stock sizes, B under A; outer = + 2 x insulation;
 * the DCR past 16" in 4" steps (as the single wall one); gauges by A from the double wall fittings table (+2" W.G., same
 * for liner and shell); both collars crimped for the slip joint; at a flange the liner runs flush to the flange.
 */

type PlayState = "idle" | "playing" | "paused" | "done";
type ScrewItem = NonNullable<BuiltConnection["screws"]>["items"][number];

export const DW_RRED: Record<DwRedType, { code: string; name: string; short: string; ecc: boolean }> = {
  dcr: { code: "DCR", name: "DW Concentric Reducer (DCR)", short: "Concentric", ecc: false },
  der: { code: "DER", name: "DW Eccentric Reducer (DER)", short: "Eccentric", ecc: true },
};
const CONN_LABEL: Record<DwElbowConn, string> = { none: "None", slip: "Slip Joint", flange: "Flange" };

const STEPS: Record<Exclude<DwElbowConn, "none">, { title: string; text: string }[]> = {
  slip: [
    { title: "Slip Joint · inner, then outer", text: "Shown apart on the small B end: the reducer's inner collar sticks out 2″ past its outer collar, both crimped. The duct's outer shell* is pulled back. Press Play." },
    { title: "1 · Inner connects", text: "The duct's inner liner slides over the reducer's crimped inner collar, up to its bead." },
    { title: "2 · Screw the inner", text: "Screws go through the duct liner into the reducer's inner collar." },
    { title: "3 · Outer closes", text: "The duct's outer shell slides over the reducer's crimped outer collar*, up to its bead." },
    { title: "4 · Screw the outer", text: "Screws go through the outer shell into the reducer's outer collar." },
    { title: "Assembled", text: "Same as the other double wall slip joints: the inner connects first, then the outer. * assumed" },
  ],
  flange: [
    { title: "Flange · each end capped", text: "Shown apart on the small B end. The reducer end and the duct end are each capped by one flange ring (outer shell and liner run out to it*); gasket between. Press Play." },
    { title: "1 · Flanges together", text: "The ends meet flange face to face on the gasket." },
    { title: "2 · Screw the flanges", text: "Screws go through both flanges and the gasket." },
    { title: "Assembled", text: "Same as the other flanges: one flange per end, gasket, screws. * assumed" },
  ],
};

/** R and the rule behind it. */
function redDims(ecc: boolean, a: number, b: number) {
  const drop = a - b;
  return { drop, R: ecc ? eccentricLength(a, b) : reducerLength(a, b), past: !ecc && drop > CR_TABLE_MAX };
}

type RedMats = Parameters<typeof buildEnd>[4] & { insul: THREE.Material };

/**
 * The reducer along x: outer shell and (solid) liner cone from A (left, x = -R/2) to B (right), the DER's bottom line
 * flat (the centre drops by the radius difference), a seam at each end of the outer shell, and the two end frames (+X
 * out). ends[0] is the small B end (the connection plays there), ends[1] the A end.
 */
function buildDwReducer(ecc: boolean, a: number, b: number, t: number, conn: DwElbowConn, m: RedMats, liner: THREE.Material) {
  const { R } = redDims(ecc, a, b);
  const group = new THREE.Group();
  const rA = a / 2;
  const rB = b / 2;
  const dy = ecc ? rB - rA : 0;
  const radial = Math.min(144, 64 + Math.round((a + 2 * t) * 4));
  const x0 = -R / 2;
  const x1 = R / 2;
  const cone = (ra: number, rb: number) => {
    const rows = 12;
    const pos: number[] = [];
    const nor: number[] = [];
    const uv: number[] = [];
    const dr = (rb - ra) / R;
    const dc = ecc ? (rB - rA) / R : 0;
    for (let i = 0; i <= rows; i++) {
      const x = x0 + (R * i) / rows;
      const k = (x - x0) / R;
      const rad = ra + (rb - ra) * k;
      const c = ecc ? (rB - rA) * k : 0;
      for (let j = 0; j <= radial; j++) {
        const phi = (j / radial) * Math.PI * 2;
        const cy = Math.cos(phi);
        const sz = Math.sin(phi);
        pos.push(x, c + rad * cy, rad * sz);
        const n = new THREE.Vector3(-(dc * cy + dr) * rad, rad * cy, rad * sz).normalize();
        nor.push(n.x, n.y, n.z);
        uv.push(j / radial, (x + 40) / TEX_LENGTH);
      }
    }
    return gridGeo(pos, nor, uv, rows + 1, radial + 1);
  };
  group.add(new THREE.Mesh(cone(rA + t, rB + t), m.outer.metal));
  group.add(new THREE.Mesh(cone(rA, rB), liner));
  // raised seam at each end of the outer shell
  for (const [x, ro, y] of [
    [x0, rA + t, 0],
    [x1, rB + t, dy],
  ] as const) {
    const rib = Math.min(0.34, 0.04 + 2 * ro * 0.012);
    const tor = new THREE.TorusGeometry(ro + rib * 0.2, rib * 0.8, 8, radial);
    tor.rotateY(Math.PI / 2);
    tor.translate(x, y, 0);
    group.add(new THREE.Mesh(tor, m.outer.seam));
  }
  const off = conn === "flange" ? COLLAR : COLLAR + STICK_OUT;
  const fB = new THREE.Group();
  fB.position.set(x1 + off, dy, 0);
  buildEnd(fB, b, t, conn, m);
  const fA = new THREE.Group();
  fA.position.set(x0 - off, 0, 0);
  fA.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-1, 0, 0));
  buildEnd(fA, a, t, conn, m);
  group.add(fB, fA);
  return { group, ends: [fB, fA] };
}

export default function DoubleWallReducer3D({
  onClose,
  initialType = "dcr",
  initialIns = 1,
  initialConn = "slip",
}: {
  onClose: () => void;
  initialType?: DwRedType;
  initialIns?: DwIns;
  initialConn?: DwElbowConn;
}) {
  const host = useRef<HTMLDivElement>(null);
  const caption = useRef<HTMLDivElement>(null);
  const api = useRef<{
    set: (a: number, b: number, t: DwIns, kind: DwRedType, c: DwElbowConn) => void;
    setTopInset: (px: number) => void;
    reset: () => void;
    play: () => void;
  } | null>(null);
  const [play, setPlay] = useState<PlayState>("idle");
  const [kind, setKind] = useState<DwRedType>(initialType);
  const [A, setA] = useState(12);
  const [wantB, setWantB] = useState(8);
  const [ins, setIns] = useState<DwIns>(initialIns);
  const [connection, setConnection] = useState<DwElbowConn>(initialConn);
  const [step, setStep] = useState(0);
  const [failed, setFailed] = useState(false);
  const [hint, setHint] = useState(true);
  const spec = DW_RRED[kind];

  // A: any stock size with a smaller one under it; B: the stock sizes under A.
  const stock: readonly number[] = STOCK_DIAMETERS;
  const majors = stock.filter((d) => d > stock[0]);
  const bList = stock.filter((d) => d < A);
  const B = bList.includes(wantB) ? wantB : bList.reduce((best, d) => (Math.abs(d - wantB) < Math.abs(best - wantB) ? d : best), bList[0]);
  const rd = redDims(spec.ecc, A, B);
  const gauge = dwFittingGauge(A);

  useEffect(() => setKind(initialType), [initialType]);
  useEffect(() => setIns(initialIns), [initialIns]);
  useEffect(() => setConnection(initialConn), [initialConn]);
  useEffect(() => {
    if (location.hash.startsWith(DW_RED_3D_HASH)) history.replaceState(history.state, "", location.pathname + location.search + dwRedHash(kind, ins, connection));
  }, [kind, ins, connection]);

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
    scene.add(new THREE.HemisphereLight(0xf4f7fb, 0x7d8b99, 0.6));
    const sun = new THREE.DirectionalLight(0xffffff, 1.6);
    sun.position.set(30, 60, 40);
    scene.add(sun);

    // The double wall elbows' materials: the fitting's (UVs around 0..1, along / TEX_LENGTH) and the duct pieces' (UVs in inches).
    const spangleE = spangleTexture();
    const metalE = new THREE.MeshStandardMaterial({ color: 0xffffff, map: spangleE, metalness: 0.82, roughness: 0.36, envMapIntensity: 0.95 });
    const seamE = new THREE.MeshStandardMaterial({ color: 0xd4d9de, metalness: 0.85, roughness: 0.3, envMapIntensity: 1.05 });
    const insideE = new THREE.MeshStandardMaterial({ color: 0x9aa3ac, metalness: 0.7, roughness: 0.5, side: THREE.BackSide, envMapIntensity: 0.6 });
    const collarE = new THREE.MeshStandardMaterial({ color: 0xdfe3e7, map: spangleE, metalness: 0.8, roughness: 0.4, envMapIntensity: 0.85 });
    const linerE = new THREE.MeshStandardMaterial({ color: 0xb4bcc4, map: spangleE, metalness: 0.75, roughness: 0.45, envMapIntensity: 0.7, side: THREE.DoubleSide });
    const spangle = spangleTexture();
    spangle.repeat.set(1 / 10, 1 / 10);
    const fiber = fiberTexture();
    const outer = new THREE.MeshStandardMaterial({ color: 0xffffff, map: spangle, metalness: 0.82, roughness: 0.36, envMapIntensity: 0.95, side: THREE.DoubleSide });
    const seam = new THREE.MeshStandardMaterial({ color: 0xd4d9de, metalness: 0.85, roughness: 0.3, envMapIntensity: 1.05 });
    const edge = new THREE.MeshStandardMaterial({ color: 0xf4f7fa, metalness: 0.6, roughness: 0.25, envMapIntensity: 1.3, side: THREE.DoubleSide });
    const insul = new THREE.MeshStandardMaterial({ color: 0xf0b640, map: fiber, metalness: 0, roughness: 0.95, envMapIntensity: 0.55, side: THREE.DoubleSide });
    const insulCut = new THREE.MeshStandardMaterial({ color: 0xd9962a, map: fiber, metalness: 0, roughness: 1, envMapIntensity: 0.45, side: THREE.DoubleSide });
    const linerSolid = new THREE.MeshStandardMaterial({ color: 0xdfe3e7, map: spangle, metalness: 0.8, roughness: 0.4, envMapIntensity: 0.85, side: THREE.DoubleSide });
    const linerSeam = new THREE.MeshStandardMaterial({ color: 0xc9cfd5, metalness: 0.85, roughness: 0.35 });
    const couplingMat = new THREE.MeshStandardMaterial({ color: 0xf2f5f8, metalness: 0.8, roughness: 0.24, envMapIntensity: 1.25, side: THREE.DoubleSide });
    const screwMat = new THREE.MeshStandardMaterial({ color: 0x6f7a86, metalness: 0.75, roughness: 0.32, envMapIntensity: 1.1 });
    const gasketMat = new THREE.MeshStandardMaterial({ color: 0x1c1d20, metalness: 0, roughness: 0.92, envMapIntensity: 0.4, side: THREE.DoubleSide });
    const allMats = [metalE, seamE, insideE, collarE, linerE, outer, seam, edge, insul, insulCut, linerSolid, linerSeam, couplingMat, screwMat, gasketMat];
    const mats: RedMats = { outer: { metal: metalE, inside: insideE, seam: seamE }, collar: { metal: collarE, inside: insideE, seam: seamE }, insulCut, flange: couplingMat, insul };
    const ductMats: DwMats = { outer, seam, edge, insul, insulCut, liner: linerSolid, linerSeam };

    const shadowTex = shadowTexture();
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2;
    scene.add(shadow);

    const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 2000);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.rotateSpeed = 0.8;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.2;
    controls.addEventListener("start", () => {
      controls.autoRotate = false;
      setHint(false);
    });

    let W = 1;
    let H = 1;
    let inset = 0;
    const project = () => {
      const h = Math.max(1, H - inset);
      camera.aspect = W / h;
      camera.setViewOffset(W, h, 0, -inset, W, H);
      camera.updateProjectionMatrix();
    };

    let model: THREE.Group | null = null;
    const view = new THREE.Vector3(0.22, 0.3, 1);
    const frame = (d: number) => {
      if (!model) return;
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const spin = Math.hypot(size.x, size.z) / 2;
      shadow.scale.set(spin * 2.3, spin * 2.3, 1);
      shadow.position.set(0, box.min.y - 0.05, 0);
      const vHalf = THREE.MathUtils.degToRad(camera.fov) / 2;
      const hHalf = Math.atan(Math.tan(vHalf) * camera.aspect);
      const halfW = spin * 1.12;
      const halfH = (size.y / 2) * 1.08;
      const dist = Math.max(halfH / Math.tan(vHalf), halfW / Math.tan(hHalf)) * 1.04 + d / 4;
      camera.position.copy(view.clone().normalize().multiplyScalar(dist));
      controls.target.set(0, 0, 0);
      controls.minDistance = d * 0.5;
      controls.maxDistance = dist * 2.2;
      camera.near = Math.max(0.1, d * 0.05);
      camera.far = dist * 6;
      project();
      controls.update();
    };

    // ---- Play: the double wall pipe's step list (moves along each part's end-frame X, or a set of screws), one caption per step.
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
        for (const mv of st.moves ?? []) off.set(mv.obj, (off.get(mv.obj) ?? 0) + mv.delta * easeInOut(p));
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

    let cur = { a: 12, b: 8, t: 1 as DwIns, kind: "dcr" as DwRedType, c: "slip" as DwElbowConn };
    const build = () => {
      if (model) {
        scene.remove(model);
        disposeGroup(model);
      }
      const { a, b, t, kind: k, c } = cur;
      spangleE.repeat.set(Math.max(2, Math.round((Math.PI * (a + 2 * t)) / 10)), TEX_LENGTH / 10);
      const r = buildDwReducer(DW_RRED[k].ecc, a, b, t, c, mats, linerE);
      steps = [];
      bases = new Map();
      allScrews = [];
      const pause: Step = { ms: STEP_PAUSE_MS, cap: -1 };
      const move = (obj: THREE.Object3D, delta: number) => {
        if (!bases.has(obj)) bases.set(obj, obj.position.x);
        return { obj, delta };
      };
      // The connection goes on the small B end (the outlet), at its own size.
      const f = r.ends[0];
      const dc = b;
      const OD = dc + 2 * t;
      const ro = dc / 2 + t;
      const w = drawWall(OD);
      const segs = segsFor(OD);
      if (c === "slip") {
        const stopI = CRIMP_X - 0.03;
        const stopO = -STICK_OUT + CRIMP_X - 0.03;
        const lead = stopI - stopO;
        const back = 4;
        const gap = dc <= 8 ? 1.5 : dc <= 16 ? 2 : 2.5;
        const D = new THREE.Group();
        D.position.x = gap;
        f.add(D);
        D.add(buildSection(dc, t, ductMats, { liner: [0, JOIN_LENGTH], win: [] }));
        const dO = buildSection(dc, t, ductMats, { outer: [-lead, JOIN_LENGTH], ins: [0.05, JOIN_LENGTH], win: [] });
        dO.position.x = back;
        D.add(dO);
        const sx = (CRIMP_X + CRIMP_TAPER) / 2 - 0.15;
        const innerS = crimpScrews(dc, sx, screwMat);
        const outerS = crimpScrews(OD, -STICK_OUT + sx, screwMat);
        f.add(innerS.group, outerS.group);
        allScrews = [...innerS.items, ...outerS.items];
        steps = [
          { ms: 2000, cap: 1, moves: [move(D, stopI - gap)] },
          { ...pause, cap: 2 },
          { ms: 2200, cap: 2, screws: innerS.items },
          { ...pause, cap: 3 },
          { ms: 1800, cap: 3, moves: [move(dO, -back)] },
          { ...pause, cap: 4 },
          { ms: 2200, cap: 4, screws: outerS.items },
        ];
      } else if (c === "flange") {
        const rf = ro + (OD <= 12 ? 1.25 : 1.5);
        const ft = FLANGE_T;
        const gt = GASKET_T;
        const S = FLANGE_APART;
        const r0 = dc / 2 - w * 0.5;
        const Bg = new THREE.Group();
        Bg.position.x = S;
        f.add(Bg);
        const b0 = gt + ft;
        Bg.add(buildSection(dc, t, ductMats, { liner: [b0, b0 + JOIN_LENGTH], outer: [b0, b0 + JOIN_LENGTH], ins: [b0, b0 + JOIN_LENGTH], win: [] }));
        Bg.add(flatRing(r0, rf, gt, b0, segs, couplingMat, true));
        const gasket = flatRing(r0 + 0.02, rf - 0.03, 0, gt, segs, gasketMat, false);
        gasket.position.x = S / 2;
        f.add(gasket);
        const fS = buildFlangeScrews(OD, (ro + rf) / 2, b0, screwMat);
        f.add(fS.group);
        allScrews = fS.items;
        steps = [
          { ms: 1900, cap: 1, moves: [move(Bg, -S), move(gasket, -S / 2)] },
          { ...pause, cap: 2 },
          { ms: 2400, cap: 2, screws: fS.items },
        ];
      }
      doneCap = c === "none" ? 0 : STEPS[c].length - 1;
      steps = steps.map((st, i) => (st.cap === -1 ? { ...st, cap: steps[i + 1]?.cap ?? 0 } : st));
      playMs = steps.reduce((sum, st) => sum + st.ms, 0);
      stopPlay();
      const g = r.group;
      g.updateMatrixWorld(true);
      g.position.sub(new THREE.Box3().setFromObject(g).getCenter(new THREE.Vector3()));
      model = new THREE.Group();
      model.add(g);
      scene.add(model);
      renderer.domElement.setAttribute(
        "aria-label",
        `3D double wall round ${DW_RRED[k].name.toLowerCase()}, solid liner, ${a} inch inside to ${b} inch, ${t} inch insulation, ${c === "none" ? "no connection" : c === "slip" ? "slip joint" : "flanged"}. Drag to turn, pinch to zoom.`,
      );
      frame(a + 2 * t);
    };

    const resize = () => {
      W = el.clientWidth || 1;
      H = el.clientHeight || 1;
      renderer.setSize(W, H, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      project();
    };
    resize();
    const ro = new ResizeObserver(() => {
      resize();
      frame(cur.a + 2 * cur.t);
    });
    ro.observe(el);

    api.current = {
      set: (a, b, t, k, c) => {
        if (model && a === cur.a && b === cur.b && t === cur.t && k === cur.kind && c === cur.c) return;
        cur = { a, b, t, kind: k, c };
        build();
      },
      setTopInset: (px) => {
        if (Math.abs(px - inset) < 1) return;
        inset = px;
        frame(cur.a + 2 * cur.t);
      },
      reset: () => {
        stopPlay();
        frame(cur.a + 2 * cur.t);
        controls.autoRotate = true;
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
      ro.disconnect();
      renderer.setAnimationLoop(null);
      controls.dispose();
      if (model) disposeGroup(model);
      shadow.geometry.dispose();
      (shadow.material as THREE.Material).dispose();
      allMats.forEach((m) => m.dispose());
      [spangleE, spangle, fiber, shadowTex].forEach((tx) => tx.dispose());
      scene.environment?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, []);

  useEffect(() => {
    api.current?.set(A, B, ins, kind, connection);
  }, [A, B, ins, kind, connection]);

  useLayoutEffect(() => {
    const c = caption.current;
    const h = host.current;
    if (!c || !h) return;
    const measure = () => api.current?.setTopInset(Math.max(0, c.getBoundingClientRect().bottom - h.getBoundingClientRect().top));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(c);
    ro.observe(h);
    return () => ro.disconnect();
  }, [connection, failed]);

  const rule = spec.ecc ? (rd.drop <= 3 ? "sheet table, 1″–3″" : "(A − B) × 1.5") : rd.past ? `past the ${CR_TABLE_MAX}″ table, +4″ steps, assumed` : "sheet table";
  const noneText =
    `Solid liner. A ${A}″ inside on the left to B ${B}″ on the right; outer shell ${A + 2 * ins}″ to ${B + 2 * ins}″* (+2 × ${ins}″ insulation). ` +
    `R = ${rd.R}″ (A − B = ${rd.drop}″; ${rule}). ${spec.ecc ? "Flat along the bottom, as drawn. " : ""}2″ outer collars, the inner collar 2″ past each.`;
  const info = connection === "none" ? { title: spec.name, text: noneText } : STEPS[connection][step];
  const radio = "btn-raised btn-raised-sm h-10 rounded-[0.65rem] font-display text-lg leading-none short:h-8";
  const label = "text-[11px] font-medium tracking-wide text-muted uppercase";

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-gradient-to-b from-[#eef2f6] to-[#bcc7d3]" role="dialog" aria-modal="true" aria-label="3D model: double wall round reducers">
      <header className="flex items-center gap-2 bg-accent px-3 py-2 text-accent-ink" style={{ paddingTop: "max(0.5rem, env(safe-area-inset-top))" }}>
        <div className="min-w-0 flex-1">
          <p className="font-display text-xl leading-none tracking-wide">3D MODEL</p>
          <ModelSubtitle family="Double Wall Round" name={spec.name} />
        </div>
        <HomeButton variant="round" />
        <button type="button" onClick={onClose} className="grid size-10 place-items-center rounded-full bg-white/15 active:bg-white/25" aria-label="Close 3D model">
          <X className="size-6" />
        </button>
      </header>
      <div ref={host} className="relative min-h-0 flex-1">
        {failed && <p className="absolute inset-0 grid place-items-center px-8 text-center text-sm text-muted">3D isn&apos;t available on this device (WebGL is turned off or not supported).</p>}
        {!failed && (
          <div
            ref={caption}
            className="pointer-events-none absolute inset-x-3 top-3 rounded-[0.65rem] border border-[#8e9bab]/60 bg-surface/90 px-3 py-2 shadow-[0_2px_8px_rgb(0_28_64/0.18)] short:inset-x-auto short:left-3 short:py-1"
            aria-live="polite"
            data-testid="connection-caption"
            data-step={connection === "none" ? 0 : step}
          >
            <p className="font-display text-lg leading-tight text-accent">{info?.title}</p>
            <p className="text-xs leading-snug text-ink short:hidden">{info?.text}</p>
          </div>
        )}
        {hint && !failed && <p className="pointer-events-none absolute inset-x-0 bottom-2 text-center text-xs font-medium text-steel">Drag to turn · pinch to zoom</p>}
      </div>
      <div className="border-t border-[#8e9bab]/50 bg-surface/90 px-3 pt-2 short:pt-1">
        <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Reducer type">
          <span className={`${label} col-span-3 -mb-1`}>Reducer · {spec.short}</span>
          {DW_RED_TYPES.map((k) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={kind === k}
              aria-label={DW_RRED[k].name}
              onClick={() => setKind(k)}
              className="btn-raised btn-raised-sm col-span-1 flex h-12 min-w-0 flex-col items-center justify-center gap-0.5 rounded-[0.65rem] px-1 font-display text-lg leading-none short:h-9"
            >
              {DW_RRED[k].code}
              <span className="font-sans text-[10px] leading-none font-medium tracking-wider uppercase opacity-75">{DW_RRED[k].short}</span>
            </button>
          ))}
          <label className="flex min-w-0 flex-col">
            <select
              value={B}
              onChange={(e) => setWantB(Number(e.target.value))}
              aria-label="Size B · small end"
              className="btn-raised btn-raised-sm h-12 min-w-0 rounded-[0.65rem] px-2 font-display text-lg short:h-9"
            >
              {bList.map((d) => (
                <option key={d} value={d}>
                  B {d}&Prime;
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Connection">
          <span className={`${label} col-span-3 -mb-1`}>Connection</span>
          {(["none", "slip", "flange"] as const).map((c) => (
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
        <label className="flex w-[5.5rem] shrink-0 flex-col">
          <span className={label}>A · inside Ø</span>
          <select value={A} onChange={(e) => setA(Number(e.target.value))} aria-label="Size A · large end (inside diameter)" className="btn-raised btn-raised-sm mt-1 h-10 rounded-[0.65rem] px-2 font-display text-lg">
            {majors.map((d) => (
              <option key={d} value={d}>
                {d}&Prime; ID
              </option>
            ))}
          </select>
        </label>
        <div className="min-w-0 flex-1 text-[11px] leading-snug whitespace-nowrap text-ink" data-testid="dw-readout">
          <p className="truncate">
            <b className="font-semibold">
              R {rd.R}&Prime;{rd.past ? "*" : ""} · {rd.R + 2 * (COLLAR + STICK_OUT)}&Prime; long
            </b>
          </p>
          <p className="truncate">
            OD {A + 2 * ins}&Prime; → {B + 2 * ins}&Prime;*
          </p>
          <p className="truncate text-muted">
            {gauge} ga outer · {gauge} liner* · +2&Prime; W.G.
          </p>
        </div>
        <button type="button" onClick={() => api.current?.reset()} className="btn-raised btn-raised-sm grid size-11 shrink-0 place-items-center rounded-[0.65rem]" aria-label="Reset view">
          <RotateCcw className="size-5" />
        </button>
      </div>
    </div>
  );
}
