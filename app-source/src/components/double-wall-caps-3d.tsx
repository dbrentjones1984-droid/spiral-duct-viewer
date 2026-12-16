import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, RotateCw, X } from "lucide-react";
import { HomeButton } from "@/components/home-button";
import { ModelSubtitle } from "@/components/model-subtitle";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { buildScrews, samples, screwCount, screwMesh, screwScale, shell, type BuiltConnection } from "@/components/duct-connections";
import { shadowTexture, spangleTexture } from "@/components/spiral-pipe-3d";
import {
  BEAD,
  buildInnerPC,
  buildOuterPC,
  buildSection,
  disposeGroup,
  drawWall,
  easeInOut,
  fiberTexture,
  SCREW_TURNS,
  segsFor,
  STEP_PAUSE_MS,
  type DwMats,
} from "@/components/double-wall-pipe-3d";
import { buildEnd, STICK_OUT } from "@/components/double-wall-elbow-3d";
import { TEX_LENGTH } from "@/components/gored-elbow-3d";
import { DW_CAP_3D_HASH, DW_CAP_TYPES, DW_INS, dwCapHash, type DwCapType, type DwIns } from "@/lib/route";
import { dwFittingGauge, STOCK_DIAMETERS } from "@/lib/sheets";

/*
 * Interactive 3D model of the double wall round couplings and end cap (Double Wall Fittings > Round, Brent's sheet
 * "Pipe and Fitting Coupling, End Cap, and Start Collar", printed page 14; no start collar is drawn, so none is
 * modelled): DPC pipe coupling, DFC fitting coupling, DEC end cap, one size A (inside / liner diameter), insulation
 * 1", 2" or 3". The single wall model (gored-elbow-3d.tsx, "Couplings, caps & collars": PC, FC, EC) and the double
 * wall pipe's coupling joint (double-wall-pipe-3d.tsx: an inner coupling for the liners, then an outer coupling with a
 * bead for the outer shells), each part shown with what it goes on (solid metal pipe / fitting ends), pulled apart; Play puts
 * it together and drives the screws. Exterior only: no cutaway, no perforated option.
 * Sheet reading (flagged * in the UI): the drawn outer band is shorter than the inner piece it sits over, the 2"
 * dimension being the single wall sheet's: outer band 2" long, inner piece 4" (1" past the band each side).
 *   DPC  inner coupling 4" (plain sleeve inside the liners) + outer coupling 2" (raised centre bead, inside the outer
 *        shells), joining two double wall pipe ends (liner sticks out past the outer shell, as the DW pipe joint).
 *   DFC  inner sleeve 4" over the two fittings' inner collars (they stick out 2" past the outer collars), dimpled at
 *        its centre as the stop (the sheet's dashed centre lines), and the 2" outer band, dimpled too, over the joint.
 *   DEC  one plain end cap (Brent: "the end cap doesn't get a ring, it's just an end cap"): a disc over the whole end
 *        with a skirt that slips over the outer shell, closing outer shell, insulation and liner. The sheet draws a thin
 *        disc of size A and does not show how it seats, so the seat is assumed*.
 */

type PlayState = "idle" | "playing" | "paused" | "done";
type ScrewItem = NonNullable<BuiltConnection["screws"]>["items"][number];

export const DW_CAP: Record<DwCapType, { code: string; name: string; short: string; word: string }> = {
  dpc: { code: "DPC", name: "DW Pipe Coupling (DPC)", short: "Pipe", word: "pipe to pipe" },
  dfc: { code: "DFC", name: "DW Fitting Coupling (DFC)", short: "Fitting", word: "fitting to fitting" },
  dec: { code: "DEC", name: "DW End Cap (DEC)", short: "End cap", word: "end cap" },
};
const IN_LEN = 4; // inner coupling / sleeve (sheet: the inner piece, 1" past the outer band each side; assumed)
const OUT_LEN = 2; // outer coupling / band (sheet 2")
const LEN = 7; // pipe / fitting body length shown
const DEC_OVER = 1; // end cap skirt: onto the outer shell past its end
const DEC_GAP = 0.1; // end cap face just past the liner end

const STEPS: Record<DwCapType, { title: string; text: string }[]> = {
  dpc: [
    { title: "Pipe Coupling · inner + outer", text: "Pipe to pipe, shown apart: the pipes' liners stick out past their outer shells*; the 4″* inner coupling and the 2″ outer coupling (centre bead) sit between. Press Play." },
    { title: "1 · Inner coupling", text: "The inner coupling slides into the lower liner, then the liners slide together on it." },
    { title: "2 · Screw the liners", text: "Screws go through both liners into the inner coupling." },
    { title: "3 · Outer coupling", text: "The outer coupling drops over the joint and the outer shells* slide together onto it, up to its bead." },
    { title: "4 · Screw the outer shells", text: "Screws go through both outer shells into the outer coupling." },
    { title: "Assembled", text: "Same joint as the double wall pipe: the inner connects first, then the outer. * assumed lengths" },
  ],
  dfc: [
    { title: "Fitting Coupling · inner + outer", text: "Fitting to fitting, shown apart: each fitting's inner collar sticks out 2″ past its outer collar. A 4″* inner sleeve (dimples at its centre as the stop) goes over the inner collars; the 2″ outer band waits on the left fitting. Press Play." },
    { title: "1 · Fittings onto the sleeve", text: "The two fittings' inner collars slide into the inner sleeve, up to its dimples." },
    { title: "2 · Screw the inner sleeve", text: "Screws go through the sleeve into each inner collar." },
    { title: "3 · Outer band", text: "The outer band slides along the left fitting's outer collar and over the joint*, dimples at its centre." },
    { title: "4 · Screw the band", text: "Screws go through the band and the sleeve (short ones)*." },
    { title: "Assembled", text: "Inner connects first, then the outer. * assumed: the band closes the middle of the 4″ between the outer collars." },
  ],
  dec: [
    { title: "End Cap · one piece", text: "One plain end cap, shown apart on a pipe end: a disc over the whole end with a skirt that slips over the outer shell, closing the outer shell, the insulation and the liner*. Press Play." },
    { title: "1 · Cap on", text: "The end cap slides on over the pipe end until its skirt is on the outer shell." },
    { title: "2 · Screw the cap", text: "Screws go through the skirt into the outer shell." },
    { title: "Assembled", text: "One cap closes the whole end: outer shell, insulation and liner. * assumed: the sheet draws the cap but not how it seats" },
  ],
};

/** A ring of screws at x around radius r, driven one after another in the step's phase. */
function ringScrews(d: number, r: number, xs: number[], mat: THREE.Material) {
  const n = screwCount(d);
  const k = screwScale(d);
  const group = new THREE.Group();
  const items: ScrewItem[] = [];
  const win = 1 / xs.length;
  const each = win * 0.55;
  xs.forEach((x, side) => {
    for (let i = 0; i < n; i++) {
      const a = ((i + side * 0.5) / n) * Math.PI * 2 + Math.PI / 4;
      const obj = new THREE.Group();
      obj.position.set(x, r * Math.cos(a), r * Math.sin(a));
      obj.rotation.x = a;
      const s = screwMesh(k, mat);
      obj.add(s.obj);
      group.add(obj);
      const start = side * win + (i / Math.max(1, n - 1)) * (win - each);
      items.push({ obj, drive: s.obj, start, end: start + each, lift: s.length + 0.5 * k });
    }
  });
  return { group, items };
}

/** Plain sleeve (single wall FC style): dimples around the middle as the stop, rolled hem at each end, length `len`, inner radius `ri`. */
function dimpledSleeve(ri: number, len: number, mat: THREE.Material) {
  const wall = Math.max(0.05, ri * 2 * 0.006);
  const ro = ri + wall;
  const nd = Math.max(10, Math.round((Math.PI * 2 * ro) / 1.1));
  const dw = 0.14;
  const depth = 0.07 + ri * 2 * 0.002;
  const xs = samples(-len / 2, len / 2, (x) => Math.abs(x) < dw + 0.05, 0.025, 0.25);
  const dent = (x: number, ang: number) => {
    if (Math.abs(x) >= dw) return 0;
    const p = 0.5 * (1 + Math.cos(nd * ang));
    const dash = Math.min(1, Math.max(0, (p - 0.35) / 0.3));
    return depth * 0.5 * (1 + Math.cos((Math.PI * x) / dw)) * dash * dash * (3 - 2 * dash);
  };
  const g = new THREE.Group();
  g.add(new THREE.Mesh(shell(xs, Math.min(900, nd * 14), (x, ang) => ro - dent(x, ang), 1 / TEX_LENGTH), mat));
  for (const x of [-len / 2, len / 2]) {
    const hem = new THREE.TorusGeometry(ro - wall / 2, Math.max(0.045, wall * 0.9), 6, Math.min(160, 64 + Math.round(ri * 8)));
    hem.rotateY(Math.PI / 2);
    hem.translate(x, 0, 0);
    g.add(new THREE.Mesh(hem, mat));
  }
  return g;
}

type Ghost = { gm: DwMats; end: Parameters<typeof buildEnd>[4] };

export default function DoubleWallCaps3D({
  onClose,
  initialType = "dpc",
  initialIns = 1,
}: {
  onClose: () => void;
  initialType?: DwCapType;
  initialIns?: DwIns;
}) {
  const host = useRef<HTMLDivElement>(null);
  const caption = useRef<HTMLDivElement>(null);
  const api = useRef<{
    set: (a: number, t: DwIns, kind: DwCapType) => void;
    setTopInset: (px: number) => void;
    reset: () => void;
    play: () => void;
  } | null>(null);
  const [play, setPlay] = useState<PlayState>("idle");
  const [kind, setKind] = useState<DwCapType>(initialType);
  const [A, setA] = useState(12);
  const [ins, setIns] = useState<DwIns>(initialIns);
  const [step, setStep] = useState(0);
  const [failed, setFailed] = useState(false);
  const [hint, setHint] = useState(true);
  const spec = DW_CAP[kind];
  const stock: readonly number[] = STOCK_DIAMETERS;
  const gauge = dwFittingGauge(A);

  useEffect(() => setKind(initialType), [initialType]);
  useEffect(() => setIns(initialIns), [initialIns]);
  useEffect(() => {
    if (location.hash.startsWith(DW_CAP_3D_HASH)) history.replaceState(history.state, "", location.pathname + location.search + dwCapHash(kind, ins));
  }, [kind, ins]);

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

    const spangleE = spangleTexture();
    const spangle = spangleTexture();
    spangle.repeat.set(1 / 10, 1 / 10);
    const fiber = fiberTexture();
    // The pipes / fitting ends the parts go on: solid galvanized metal, the same materials as the double wall pipe
    // (outer shell, liner, seams, cut edges) and the double wall reducer / elbows (fitting body and collars), so the
    // O.D. shell and the I.D. liner read as sheet metal with the insulation between them (seen at the open ends).
    const insul = new THREE.MeshStandardMaterial({ color: 0xf0b640, map: fiber, metalness: 0, roughness: 0.95, envMapIntensity: 0.55, side: THREE.DoubleSide });
    const insulCut = new THREE.MeshStandardMaterial({ color: 0xd9962a, map: fiber, metalness: 0, roughness: 1, envMapIntensity: 0.45, side: THREE.DoubleSide });
    const gOuter = new THREE.MeshStandardMaterial({ color: 0xffffff, map: spangle, metalness: 0.82, roughness: 0.36, envMapIntensity: 0.95, side: THREE.DoubleSide });
    const gSeam = new THREE.MeshStandardMaterial({ color: 0xd4d9de, metalness: 0.85, roughness: 0.3, envMapIntensity: 1.05 });
    const gEdge = new THREE.MeshStandardMaterial({ color: 0xf4f7fa, metalness: 0.6, roughness: 0.25, envMapIntensity: 1.3, side: THREE.DoubleSide });
    const gLiner = new THREE.MeshStandardMaterial({ color: 0xdfe3e7, map: spangle, metalness: 0.8, roughness: 0.4, envMapIntensity: 0.85, side: THREE.DoubleSide });
    const gLinerSeam = new THREE.MeshStandardMaterial({ color: 0xc9cfd5, metalness: 0.85, roughness: 0.35 });
    const gE = new THREE.MeshStandardMaterial({ color: 0xffffff, map: spangleE, metalness: 0.82, roughness: 0.36, envMapIntensity: 0.95 });
    const gEIn = new THREE.MeshStandardMaterial({ color: 0x9aa3ac, metalness: 0.7, roughness: 0.5, side: THREE.BackSide, envMapIntensity: 0.6 });
    const gEC = new THREE.MeshStandardMaterial({ color: 0xdfe3e7, map: spangleE, metalness: 0.8, roughness: 0.4, envMapIntensity: 0.85 });
    const gFlange = new THREE.MeshStandardMaterial({ color: 0xf2f5f8, metalness: 0.8, roughness: 0.24, envMapIntensity: 1.25, side: THREE.DoubleSide });
    const part = new THREE.MeshStandardMaterial({ color: 0xe1e9f2, metalness: 0.8, roughness: 0.24, envMapIntensity: 1.25, side: THREE.DoubleSide });
    const screwMat = new THREE.MeshStandardMaterial({ color: 0x6f7a86, metalness: 0.75, roughness: 0.32, envMapIntensity: 1.1 });
    const allMats = [insul, insulCut, gOuter, gSeam, gEdge, gLiner, gLinerSeam, gE, gEIn, gEC, gFlange, part, screwMat];
    const ghost: Ghost = {
      gm: { outer: gOuter, seam: gSeam, edge: gEdge, insul, insulCut, liner: gLiner, linerSeam: gLinerSeam },
      end: { outer: { metal: gE, inside: gEIn, seam: gSeam }, collar: { metal: gEC, inside: gEIn, seam: gSeam }, insulCut, flange: gFlange },
    };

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
    let fit: THREE.Box3 | null = null; // the model apart and put together, so Play never leaves the frame
    let view = new THREE.Vector3(0.3, 0.32, 1);
    const frame = (d: number) => {
      if (!model) return;
      const box = fit ?? new THREE.Box3().setFromObject(model);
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

    // ---- Play: the double wall pipe's step list (moves along X, or a set of screws), one caption per step.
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

    let cur = { a: 12, t: 1 as DwIns, kind: "dpc" as DwCapType };

    /** Fitting end (solid metal) with its short body, open tip at x = 0, +X out. */
    const fittingEnd = (a: number, t: number) => {
      const f = new THREE.Group();
      f.add(buildSection(a, t, ghost.gm, { liner: [-LEN - 4, -4], outer: [-LEN - 4, -4], ins: [-LEN - 4, -2.05], win: [] }));
      buildEnd(f, a, t, "none", ghost.end);
      return f;
    };

    const build = () => {
      if (model) {
        scene.remove(model);
        disposeGroup(model);
      }
      const { a, t, kind: k } = cur;
      spangleE.repeat.set(Math.max(2, Math.round((Math.PI * (a + 2 * t)) / 10)), TEX_LENGTH / 10);
      const OD = a + 2 * t;
      const ro = OD / 2;
      const w = drawWall(OD);
      const segs = segsFor(OD);
      const g = new THREE.Group();
      steps = [];
      bases = new Map();
      allScrews = [];
      const pause: Step = { ms: STEP_PAUSE_MS, cap: -1 };
      const move = (obj: THREE.Object3D, delta: number) => {
        if (!bases.has(obj)) bases.set(obj, obj.position.x);
        return { obj, delta };
      };
      const gap = a <= 8 ? 1 : a <= 16 ? 1.25 : 1.5;
      if (k === "dpc") {
        view = new THREE.Vector3(0.3, 0.32, 1);
        // Assembled coordinates (as the double wall pipe's coupling joint): liners meet at x = 0, the outer shells at the bead.
        const P = OUT_LEN + 0.75; // liner sticks out this far past each pulled-back outer shell
        const bead = BEAD / 2;
        const back = P - bead;
        const insEnd = OUT_LEN / 2 + 0.1;
        g.add(buildSection(a, t, ghost.gm, { liner: [-LEN, 0], win: [] }));
        const aO = buildSection(a, t, ghost.gm, { outer: [-LEN, -bead], ins: [-LEN, -insEnd], win: [] });
        aO.position.x = -back;
        g.add(aO);
        const innerPC = buildInnerPC(a / 2, IN_LEN, drawWall(a), segsFor(a), part, part);
        innerPC.position.x = gap + IN_LEN / 2;
        g.add(innerPC);
        const S = gap + IN_LEN + gap + OUT_LEN + gap;
        const B = new THREE.Group();
        B.position.x = S;
        g.add(B);
        B.add(buildSection(a, t, ghost.gm, { liner: [0, LEN], win: [] }));
        const bO = buildSection(a, t, ghost.gm, { outer: [bead, LEN], ins: [insEnd, LEN], win: [] });
        bO.position.x = back;
        B.add(bO);
        const outerPC = buildOuterPC(ro, OUT_LEN, w, segs, part, part);
        const parkAt = OUT_LEN / 2 + 0.4;
        outerPC.position.x = -gap - OUT_LEN / 2;
        B.add(outerPC);
        const innerS = buildScrews(a, -IN_LEN / 4, IN_LEN / 4, screwMat);
        const outerS = buildScrews(OD, -bead - OUT_LEN / 4, bead + OUT_LEN / 4, screwMat);
        g.add(innerS.group, outerS.group);
        allScrews = [...innerS.items, ...outerS.items];
        steps = [
          { ms: 1400, cap: 1, moves: [move(innerPC, -(gap + IN_LEN / 2)), move(outerPC, parkAt + gap + OUT_LEN / 2)] },
          { ms: 1500, cap: 1, moves: [move(B, -S)] },
          { ...pause, cap: 2 },
          { ms: 2200, cap: 2, screws: innerS.items },
          { ...pause, cap: 3 },
          { ms: 1300, cap: 3, moves: [move(outerPC, -parkAt)] },
          { ms: 1600, cap: 3, moves: [move(aO, back), move(bO, -back)] },
          { ...pause, cap: 4 },
          { ms: 2200, cap: 4, screws: outerS.items },
        ];
      } else if (k === "dfc") {
        view = new THREE.Vector3(0.3, 0.32, 1);
        // Assembled: the two fittings' inner collar tips meet at x = 0 (a hair short of it, on the dimples).
        const stop = 0.06;
        const apart = IN_LEN / 2 + gap * 1.5;
        const fL = fittingEnd(a, t);
        fL.position.x = -stop - apart;
        const fR = fittingEnd(a, t);
        fR.rotation.y = Math.PI;
        fR.position.x = stop + apart;
        const sleeve = dimpledSleeve(a / 2 + 0.06, IN_LEN, part);
        const band = dimpledSleeve(ro + 0.06, OUT_LEN, part);
        // The band waits on the left fitting's outer collar (x -4..-2 in its frame), then slides over the joint.
        const bandStart = -apart - stop - 3;
        band.position.x = bandStart;
        const sx = IN_LEN / 4 + 0.15;
        const innerS = ringScrews(a + 0.12 + 2 * drawWall(a), a / 2 + 0.06 + drawWall(a), [-sx, sx], screwMat);
        const bandS = ringScrews(OD, ro + 0.06 + drawWall(OD), [-OUT_LEN / 4, OUT_LEN / 4], screwMat);
        g.add(sleeve, fL, fR, band, innerS.group, bandS.group);
        allScrews = [...innerS.items, ...bandS.items];
        steps = [
          { ms: 2000, cap: 1, moves: [move(fL, apart), move(fR, -apart)] },
          { ...pause, cap: 2 },
          { ms: 2200, cap: 2, screws: innerS.items },
          { ...pause, cap: 3 },
          { ms: 1800, cap: 3, moves: [move(band, -bandStart)] },
          { ...pause, cap: 4 },
          { ms: 2000, cap: 4, screws: bandS.items },
        ];
      } else {
        view = new THREE.Vector3(0.75, 0.32, 1);
        // Pipe end (solid metal): liner to x = 0, outer shell ends at x = -STICK_OUT, insulation ends where the outer
        // shell ends (its face shows in the 2" between).
        const ri = a / 2;
        const X = -STICK_OUT;
        g.add(buildSection(a, t, ghost.gm, { liner: [-LEN, 0], outer: [-LEN, X], ins: [-LEN, X - 0.03], win: [] }));
        // One plain end cap (Brent: no ring): a disc covering the whole end, rolled rim, a skirt back over the liner end
        // and onto the outer shell (DEC_OVER past the shell end). Cap group origin = the disc's face.
        const rs = ro + drawWall(OD) + 0.04; // skirt just outside the outer shell
        const depth = STICK_OUT + DEC_GAP + DEC_OVER;
        const seg = Math.min(160, 64 + Math.round(OD * 4));
        const capG = new THREE.Group();
        const face = new THREE.CircleGeometry(rs, seg);
        face.rotateY(Math.PI / 2);
        capG.add(new THREE.Mesh(face, part));
        const rim = new THREE.TorusGeometry(rs, Math.max(0.07, OD * 0.005), 8, seg);
        rim.rotateY(Math.PI / 2);
        capG.add(new THREE.Mesh(rim, part));
        const sk = new THREE.CylinderGeometry(rs, rs, depth, seg, 1, true);
        sk.rotateZ(Math.PI / 2);
        sk.translate(-depth / 2, 0, 0);
        capG.add(new THREE.Mesh(sk, part));
        const hem = new THREE.TorusGeometry(rs, Math.max(0.05, OD * 0.004), 6, seg);
        hem.rotateY(Math.PI / 2);
        hem.translate(-depth, 0, 0);
        capG.add(new THREE.Mesh(hem, part));
        const emb = new THREE.TorusGeometry(rs * 0.62, Math.min(0.12, 0.04 + OD * 0.004), 8, seg);
        emb.rotateY(Math.PI / 2);
        emb.translate(0.01, 0, 0);
        capG.add(new THREE.Mesh(emb, part));
        // apart: the cap waits past the pipe end; assembled: its face sits DEC_GAP past the liner end (x = 0).
        const capApart = 4;
        capG.position.x = DEC_GAP + capApart;
        const capS = ringScrews(OD, rs, [X - DEC_OVER / 2], screwMat);
        g.add(capG, capS.group);
        allScrews = [...capS.items];
        steps = [
          { ms: 2000, cap: 1, moves: [move(capG, -capApart)] },
          { ...pause, cap: 2 },
          { ms: 2200, cap: 2, screws: capS.items },
        ];
      }
      doneCap = STEPS[k].length - 1;
      steps = steps.map((st, i) => (st.cap === -1 ? { ...st, cap: steps[i + 1]?.cap ?? 0 } : st));
      playMs = steps.reduce((sum, st) => sum + st.ms, 0);
      g.updateMatrixWorld(true);
      const apartBox = new THREE.Box3().setFromObject(g);
      pose(playMs);
      g.updateMatrixWorld(true);
      const unionBox = apartBox.union(new THREE.Box3().setFromObject(g));
      stopPlay();
      g.updateMatrixWorld(true);
      const mid = unionBox.getCenter(new THREE.Vector3());
      g.position.sub(mid);
      fit = unionBox.clone().translate(mid.clone().negate());
      model = new THREE.Group();
      model.add(g);
      scene.add(model);
      renderer.domElement.setAttribute("aria-label", `3D double wall round ${DW_CAP[k].name.toLowerCase()}, ${a} inch inside, ${t} inch insulation, shown apart on what it goes on. Drag to turn, pinch to zoom.`);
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
      set: (a, t, k) => {
        if (model && a === cur.a && t === cur.t && k === cur.kind) return;
        cur = { a, t, kind: k };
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
    api.current?.set(A, ins, kind);
  }, [A, ins, kind]);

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
  }, [failed]);

  const info = STEPS[kind][step] ?? STEPS[kind][0];
  const radio = "btn-raised btn-raised-sm h-10 rounded-[0.65rem] font-display text-lg leading-none short:h-8";
  const label = "text-[11px] font-medium tracking-wide text-muted uppercase";
  const parts = kind === "dec" ? "one cap*" : `inner ${IN_LEN}″* + outer ${OUT_LEN}″*`;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-gradient-to-b from-[#eef2f6] to-[#bcc7d3]" role="dialog" aria-modal="true" aria-label="3D model: double wall round couplings and end cap">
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
            data-step={step}
          >
            <p className="font-display text-lg leading-tight text-accent">{info.title}</p>
            <p className="text-xs leading-snug text-ink short:hidden">{info.text}</p>
          </div>
        )}
        {hint && !failed && <p className="pointer-events-none absolute inset-x-0 bottom-2 text-center text-xs font-medium text-steel">Drag to turn · pinch to zoom</p>}
      </div>
      <div className="border-t border-[#8e9bab]/50 bg-surface/90 px-3 pt-2 short:pt-1">
        <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Part">
          <span className={`${label} col-span-3 -mb-1`}>Part · {spec.short}</span>
          {DW_CAP_TYPES.map((k) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={kind === k}
              aria-label={DW_CAP[k].name}
              onClick={() => setKind(k)}
              className="btn-raised btn-raised-sm col-span-1 flex h-12 min-w-0 flex-col items-center justify-center gap-0.5 rounded-[0.65rem] px-1 font-display text-lg leading-none short:h-9"
            >
              {DW_CAP[k].code}
              <span className="font-sans text-[10px] leading-none font-medium tracking-wider uppercase opacity-75">{DW_CAP[k].short}</span>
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
          {!failed ? (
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
          <select value={A} onChange={(e) => setA(Number(e.target.value))} aria-label="Size A (inside diameter)" className="btn-raised btn-raised-sm mt-1 h-10 rounded-[0.65rem] px-2 font-display text-lg">
            {stock.map((d) => (
              <option key={d} value={d}>
                {d}&Prime; ID
              </option>
            ))}
          </select>
        </label>
        <div className="min-w-0 flex-1 text-[11px] leading-snug whitespace-nowrap text-ink" data-testid="dw-readout">
          <p className="truncate">
            <b className="font-semibold">
              A {A}&Prime; · {parts}
            </b>
          </p>
          <p className="truncate">
            OD {A + 2 * ins}&Prime;* · {spec.word}
          </p>
          <p className="truncate text-muted">
            {gauge} ga* · +2&Prime; W.G.
          </p>
        </div>
        <button type="button" onClick={() => api.current?.reset()} className="btn-raised btn-raised-sm grid size-11 shrink-0 place-items-center rounded-[0.65rem]" aria-label="Reset view">
          <RotateCcw className="size-5" />
        </button>
      </div>
    </div>
  );
}
