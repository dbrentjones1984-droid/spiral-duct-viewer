import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, RotateCw, X } from "lucide-react";
import { HomeButton } from "@/components/home-button";
import { ModelSubtitle } from "@/components/model-subtitle";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { samples, screwCount, screwMesh, screwScale, type BuiltConnection } from "@/components/duct-connections";
import { shadowTexture, spangleTexture } from "@/components/spiral-pipe-3d";
import { BEAD, FLANGE_T, GASKET_T, disposeGroup, easeInOut, fiberTexture, SCREW_TURNS, STEP_PAUSE_MS } from "@/components/double-wall-pipe-3d";
import { buildCollar, helix, ovalKit, TEX_LENGTH, type Kit, type Mats, type OvalSz } from "@/components/oval-elbow-3d";
import { DW_INS, DW_OCAP_3D_HASH, DW_OCAP_TYPES, dwOcapHash, type DwIns, type DwOCapType } from "@/lib/route";
import { OVAL_MAJORS, ovalMinorsFor, ovalSize } from "@/lib/oval-sizes";
import { dwFittingGauge } from "@/lib/sheets";

/*
 * Interactive 3D model of the double wall oval couplings, end cap, flange and bell mouth (Double Wall Fittings > Oval,
 * Brent's sheet "Double Wall Oval" printed page 14, "Pipe and Fitting Coupling, End Cap, and Start Collar"; no start
 * collar is drawn, so none is modelled): PC pipe coupling, FC fitting coupling, OEC oval end cap, OF oval flange, BM bell
 * mouth; one size A x a (inside / liner size), insulation 1", 2" or 3". The codes are kept exactly as printed (no D prefix).
 * Built like the double wall round couplings (double-wall-caps-3d.tsx: DPC / DFC / DEC) with the single wall oval
 * couplings' shapes (oval-elbow-3d.tsx, "Oval Couplings & Ends": PC, FC, OEC, OF, BM), each part shown with the solid
 * double wall oval pipe / fitting ends it goes on, pulled apart; Play puts it together and drives the screws.
 * The liner and outer shell are solid galvanized metal (Brent's rule), the insulation between seen at the open ends.
 * Exterior only: no cutaway, no perforated option. No connection picker (as the double wall round couplings).
 * Sheet reading (flagged * in the UI), following the double wall round couplings: the drawn outer band is 2" long,
 * the inner piece 4" (1" past the outer band each side).
 *   PC   pipe to pipe: 4"* plain inner coupling inside the two pipes' liners + 2" outer coupling (raised centre bead)
 *        inside the outer shells; the liners stick out past the outer shells*.
 *   FC   fitting to fitting: 4"* inner sleeve over the two fittings' inner collars (they stick out 2" past the outer
 *        collars), dimpled at its centre as the stop, and the 2" outer band, dimpled too.
 *   OEC  one plain oval end cap (Brent: no ring): an oval disc over the whole end with a skirt that slips over the
 *        outer shell, closing outer shell, insulation and liner; seat assumed*.
 *   OF   oval flange (printed: 1" flange, 2" deep, 1" collar): modelled like the existing Flange connection of the
 *        DW oval 3D models (double-wall-oval-offset-3d.tsx buildEnd "flange"), in oval form and with no plate (Brent):
 *        each DW oval duct end capped by one oval flange ring (outer shell and liner run out to it), gasket between,
 *        screws through both flanges. Flange leg 1" past the outer shell as printed.
 *   BM   bell mouth: A x a top, 3" tall, flared to B x b = A + 4" by a + 4"*, on the oval duct's liner end*.
 */

const STICK_OUT = 2; // fitting's inner collar past the outer collar (Brent)
const IN_LEN = 4; // inner coupling / sleeve (1" past the 2" outer band each side; assumed, as the DW round couplings)
const OUT_LEN = 2; // outer coupling / band (sheet 2")
const LEN = 6; // pipe / fitting body length shown
const OEC_OVER = 1; // end cap skirt onto the outer shell past its end (assumed, as the DW round end cap)
const OEC_GAP = 0.1; // end cap face just past the liner end
const OF_DEPTH = 2; // OF collar depth (sheet 2")
const OF_FLANGE = 1; // OF flange past the collar (sheet 1")
const BM_H = 3; // BM height (sheet 3")
const BM_FLARE = 2; // each side: B = A + 4 (sheet), b = a + 4 (assumed)

type PlayState = "idle" | "playing" | "paused" | "done";
type ScrewItem = NonNullable<BuiltConnection["screws"]>["items"][number];

export const DW_OCAPS: Record<DwOCapType, { code: string; name: string; short: string; word: string }> = {
  pc: { code: "PC", name: "DW Oval Pipe Coupling (PC)", short: "Pipe", word: "pipe to pipe" },
  fc: { code: "FC", name: "DW Oval Fitting Coupling (FC)", short: "Fitting", word: "fitting to fitting" },
  oec: { code: "OEC", name: "DW Oval End Cap (OEC)", short: "End cap", word: "end cap" },
  of: { code: "OF", name: "DW Oval Flange (OF)", short: "Flange", word: "oval flange" },
  bm: { code: "BM", name: "DW Oval Bell Mouth (BM)", short: "Bell", word: "bell mouth" },
};

const STEPS: Record<DwOCapType, { title: string; text: string }[]> = {
  pc: [
    { title: "Pipe Coupling · inner + outer", text: "Pipe to pipe, shown apart: the pipes' liners stick out past their outer shells*; the 4″* inner coupling and the 2″ outer coupling (centre bead) sit between. Press Play." },
    { title: "1 · Inner coupling", text: "The inner coupling slides into the left liner, then the liners slide together on it." },
    { title: "2 · Screw the liners", text: "Screws go through both liners into the inner coupling." },
    { title: "3 · Outer coupling", text: "The outer coupling moves over the joint and the outer shells* slide together onto it, up to its bead." },
    { title: "4 · Screw the outer shells", text: "Screws go through both outer shells into the outer coupling." },
    { title: "Assembled", text: "Same joint as the double wall pipe: the inner connects first, then the outer. * assumed lengths" },
  ],
  fc: [
    { title: "Fitting Coupling · inner + outer", text: "Fitting to fitting, shown apart: each fitting's inner collar sticks out 2″ past its outer collar. A 4″* inner sleeve (dimples at its centre as the stop) goes over the inner collars; the 2″ outer band waits on the left fitting. Press Play." },
    { title: "1 · Fittings onto the sleeve", text: "The two fittings' inner collars slide into the inner sleeve, up to its dimples." },
    { title: "2 · Screw the inner sleeve", text: "Screws go through the sleeve into each inner collar." },
    { title: "3 · Outer band", text: "The outer band slides along the left fitting's outer collar and over the joint*, dimples at its centre." },
    { title: "4 · Screw the band", text: "Screws go through the band into the outer collars." },
    { title: "Assembled", text: "Inner connects first, then the outer. * assumed: the band closes the middle of the 4″ between the outer collars." },
  ],
  oec: [
    { title: "End Cap · one piece", text: "One plain oval end cap, shown apart on a pipe end: an oval disc over the whole end with a skirt that slips over the outer shell, closing the outer shell, the insulation and the liner*. Press Play." },
    { title: "1 · Cap on", text: "The end cap slides on over the pipe end until its skirt is on the outer shell." },
    { title: "2 · Screw the cap", text: "Screws go through the skirt into the outer shell." },
    { title: "Assembled", text: "One cap closes the whole end: outer shell, insulation and liner. * assumed: the sheet draws the cap but not how it seats" },
  ],
  of: [
    { title: "Oval Flange · 1″ flange", text: "Oval flange, shown apart: two double wall oval duct ends, each capped by one oval flange ring with a 1″ flange leg standing out past the outer shell, gasket between*. Press Play." },
    { title: "1 · Flanges together", text: "The ends meet flange face to face on the gasket." },
    { title: "2 · Screw the flanges", text: "Screws go through both flanges and the gasket." },
    { title: "Assembled", text: "Same as the other double wall oval flanges: one flange per end, gasket, screws. * assumed" },
  ],
  bm: [
    { title: "Bell Mouth · 3″ tall", text: "Bell mouth, shown apart on the oval duct end: A × a top, flared out to B × b (A + 4″ by a + 4″*), 3″ tall, crimped collar*. Press Play." },
    { title: "1 · Bell mouth on", text: "The bell mouth's crimped collar slides into the duct's liner end*." },
    { title: "2 · Screw the collar", text: "Screws go through the liner into the collar." },
    { title: "Assembled", text: "Bell mouth on the duct end. * assumed: b = a + 4″ and the seat on the liner" },
  ],
};

type DwOvalMats = {
  outer: Mats;
  liner: THREE.Material;
  collar: Mats;
  insul: THREE.Material;
  insulCut: THREE.Material;
  flange: THREE.Material;
};

const segsOf = (k: Kit) => Math.min(220, 96 + Math.round(k.perimeter(k.R0) * 1.2));
const ribOf = (k: Kit) => Math.min(0.34, 0.04 + k.eqD * 0.012);

function insulFace(kL: Kit, r0: number, r1: number, x: number, mat: THREE.Material) {
  return new THREE.Mesh(kL.rim(r0, r1, x, segsOf(kL)), mat);
}

/**
 * A piece of double wall oval duct (same kits as the ends): liner, outer shell (with the spiral seam) and insulation,
 * each over its own x range, cut ends closed with faces.
 */
function buildDwOvalPiece(kL: Kit, kO: Kit, m: DwOvalMats, spec: { liner?: [number, number]; outer?: [number, number]; ins?: [number, number] }) {
  const g = new THREE.Group();
  const S = Math.max(segsOf(kO), segsOf(kL));
  const uv = 1 / TEX_LENGTH;
  const rIns = kO.R0 - kO.wall - 0.03;
  if (spec.liner) {
    const [a, b] = spec.liner;
    g.add(new THREE.Mesh(kL.shell([a, b], S, () => kL.R0, uv), m.liner));
    for (const x of [a, b]) g.add(new THREE.Mesh(kL.rim(kL.R0 + 0.005, kL.R0 - kL.wall, x, S), m.collar.metal));
  }
  if (spec.outer) {
    const [a, b] = spec.outer;
    g.add(new THREE.Mesh(kO.shell([a, b], S, () => kO.R0, uv), m.outer.metal));
    g.add(new THREE.Mesh(kO.shell([a, b], S, () => kO.R0 - kO.wall, uv), m.outer.inside));
    for (const x of [a, b]) g.add(new THREE.Mesh(kO.rim(kO.R0 + 0.005, kO.R0 - kO.wall, x, S), m.outer.metal));
    const len = b - a;
    const rib = Math.min(0.2, 0.09 + kO.eqD * 0.004);
    const seamL = Math.max(0.1, len - rib * 4);
    const segs = Math.max(8, Math.round((len / 5.6) * 160));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(helix(kO, kO.R0 + rib * 0.15, seamL), segs, rib, 8, false).translate((a + b) / 2, 0, 0), m.outer.seam));
  }
  if (spec.ins) {
    const [a, b] = spec.ins;
    g.add(new THREE.Mesh(kO.shell([a, b], S, () => rIns, uv), m.insul));
    for (const x of [a, b]) g.add(insulFace(kL, rIns, kL.R0 + 0.01, x, m.insulCut));
  }
  return g;
}

/** DW oval fitting end (solid metal), open tip at x = 0, +X out: outer collar x -4..-2, inner collar -2..0. */
function fittingEnd(kL: Kit, kO: Kit, m: DwOvalMats) {
  const f = new THREE.Group();
  const S = Math.max(segsOf(kO), segsOf(kL));
  f.add(buildDwOvalPiece(kL, kO, m, { liner: [-LEN - 4, -4], outer: [-LEN - 4, -4], ins: [-LEN - 4, -2.05] }));
  const oc = buildCollar(kO, "bead", m.outer, ribOf(kO) * 0.8, S);
  oc.position.x = -STICK_OUT;
  const ic = buildCollar(kL, "plain", m.collar, ribOf(kL) * 0.8, S);
  f.add(oc, ic);
  f.add(new THREE.Mesh(kL.shell([-4, -STICK_OUT], S, () => kL.R0 - kL.wall, 1 / TEX_LENGTH), m.collar.inside));
  f.add(insulFace(kL, kO.R0 - kO.wall, kL.R0 + 0.01, -STICK_OUT - 0.03, m.insulCut));
  return f;
}

/** Screws round the oval at x on kit's surface, one row per x, driven one row after another. */
function ovalRowsScrews(kit: Kit, xs: number[], mat: THREE.Material) {
  const n = screwCount(kit.eqD);
  const k = screwScale(kit.eqD);
  const group = new THREE.Group();
  const items: ScrewItem[] = [];
  const win = 1 / xs.length;
  const each = win * 0.55;
  xs.forEach((x, side) => {
    for (let i = 0; i < n; i++) {
      const [y, z, ny, nz] = kit.point((i + 0.25 + side * 0.5) / n, kit.R0);
      const obj = new THREE.Group();
      obj.position.set(x, y, z);
      obj.rotation.x = Math.atan2(nz, ny);
      const s = screwMesh(k, mat);
      obj.add(s.obj);
      group.add(obj);
      const start = side * win + (i / Math.max(1, n - 1)) * (win - each);
      items.push({ obj, drive: s.obj, start, end: start + each, lift: s.length + 0.5 * k });
    }
  });
  return { group, items };
}

/** Screws through the two flange legs and the gasket, parallel to the duct, heads facing +X at faceX. */
function ovalAxialScrews(kit: Kit, rho: number, faceX: number, mat: THREE.Material) {
  const n = screwCount(kit.eqD);
  const k = screwScale(kit.eqD);
  const group = new THREE.Group();
  const items: ScrewItem[] = [];
  const each = 0.4;
  for (let i = 0; i < n; i++) {
    const [y, z] = kit.point((i + 0.5) / n, rho);
    const obj = new THREE.Group();
    obj.position.set(faceX, y, z);
    obj.rotation.z = -Math.PI / 2;
    const s = screwMesh(k * 0.85, mat);
    obj.add(s.obj);
    group.add(obj);
    const start = (i / Math.max(1, n - 1)) * (1 - each);
    items.push({ obj, drive: s.obj, start, end: start + each, lift: s.length + 0.5 * k });
  }
  return { group, items };
}

/** Oval sleeve over kit's surface, length len, inner radius rho_in = kit.R0 + gapc; dimples round the middle as the stop. */
function ovalDimpledSleeve(kit: Kit, ri: number, len: number, mat: THREE.Material) {
  const g = new THREE.Group();
  const wall = kit.wall;
  const ro = ri + wall;
  const nd = Math.max(10, Math.round(kit.perimeter(ro) / 1.1));
  const dw = 0.14;
  const depth = 0.07 + kit.eqD * 0.002;
  const xs = samples(-len / 2, len / 2, (x) => Math.abs(x) < dw + 0.05, 0.025, 0.25);
  const dent = (x: number, u: number) => {
    if (Math.abs(x) >= dw) return 0;
    const p = 0.5 * (1 + Math.cos(nd * u * Math.PI * 2));
    const dash = Math.min(1, Math.max(0, (p - 0.35) / 0.3));
    return depth * 0.5 * (1 + Math.cos((Math.PI * x) / dw)) * dash * dash * (3 - 2 * dash);
  };
  const uv = 1 / TEX_LENGTH;
  const S = Math.min(900, nd * 14);
  g.add(new THREE.Mesh(kit.shell(xs, S, (x, u) => ro - dent(x, u), uv, ro), mat));
  g.add(new THREE.Mesh(kit.shell(xs, S, () => ri, uv, ro), mat));
  const SL = segsOf(kit);
  for (const x of [-len / 2, len / 2]) {
    g.add(new THREE.Mesh(kit.rim(ro + 0.005, ri, x, SL), mat));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new kit.Loop(ro - wall / 2, x), SL, Math.max(0.045, wall * 0.9), 6, true), mat));
  }
  return g;
}

/** Oval disc face (filled oval of end radius rho) in the plane x. */
function ovalFace(kit: Kit, rho: number, x: number, S: number) {
  const face = new THREE.ShapeGeometry(new THREE.Shape(kit.outline(rho, S)), 1);
  face.rotateY(Math.PI / 2);
  const fuv = face.getAttribute("uv") as THREE.BufferAttribute;
  for (let i = 0; i < fuv.count; i++) fuv.setXY(i, fuv.getX(i) / TEX_LENGTH, fuv.getY(i) / TEX_LENGTH);
  face.translate(x, 0, 0);
  return face;
}

const DEFAULT_SZ: OvalSz = { A: 25, a: 16 };

export default function DoubleWallOvalCouplings3D({
  onClose,
  initialType = "pc",
  initialIns = 1,
}: {
  onClose: () => void;
  initialType?: DwOCapType;
  initialIns?: DwIns;
}) {
  const host = useRef<HTMLDivElement>(null);
  const caption = useRef<HTMLDivElement>(null);
  const api = useRef<{
    set: (sz: OvalSz, t: DwIns, kind: DwOCapType) => void;
    setTopInset: (px: number) => void;
    reset: () => void;
    play: () => void;
  } | null>(null);
  const [play, setPlay] = useState<PlayState>("idle");
  const [kind, setKind] = useState<DwOCapType>(initialType);
  const [A, setA] = useState(DEFAULT_SZ.A);
  const [minor, setMinor] = useState(DEFAULT_SZ.a);
  const [ins, setIns] = useState<DwIns>(initialIns);
  const [step, setStep] = useState(0);
  const [failed, setFailed] = useState(false);
  const [hint, setHint] = useState(true);
  const spec = DW_OCAPS[kind];

  const main: OvalSz = { A, a: minor };
  const majors = OVAL_MAJORS;
  const minors = ovalMinorsFor(A);
  const pickA = (d: number) => {
    setA(d);
    const ms = ovalMinorsFor(d);
    if (!ms.includes(minor)) setMinor(ms.reduce((b, m) => (Math.abs(m - minor) < Math.abs(b - minor) ? m : b), ms[0]));
  };
  const size = ovalSize(A, minor);
  const gauge = dwFittingGauge(size?.D ?? Math.round((2 * (A - minor) + Math.PI * minor) / Math.PI));

  // Follow a deep link change (back / forward).
  useEffect(() => setKind(initialType), [initialType]);
  useEffect(() => setIns(initialIns), [initialIns]);
  // Keep the address on what is shown (replace, so the back button still closes the model).
  useEffect(() => {
    if (location.hash.startsWith(DW_OCAP_3D_HASH)) history.replaceState(history.state, "", location.pathname + location.search + dwOcapHash(kind, ins));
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

    // The single wall oval reducer's materials (UVs around 0..1, along / TEX_LENGTH) and the double wall ones.
    const spangle = spangleTexture();
    const fiber = fiberTexture();
    const metal = new THREE.MeshStandardMaterial({ color: 0xffffff, map: spangle, metalness: 0.82, roughness: 0.36, envMapIntensity: 0.95 });
    const seam = new THREE.MeshStandardMaterial({ color: 0xd4d9de, metalness: 0.85, roughness: 0.3, envMapIntensity: 1.05 });
    const inside = new THREE.MeshStandardMaterial({ color: 0x9aa3ac, metalness: 0.7, roughness: 0.5, side: THREE.BackSide, envMapIntensity: 0.6 });
    const collarMat = new THREE.MeshStandardMaterial({ color: 0xdfe3e7, map: spangle, metalness: 0.8, roughness: 0.4, envMapIntensity: 0.85 });
    const linerMat = new THREE.MeshStandardMaterial({ color: 0xb4bcc4, map: spangle, metalness: 0.75, roughness: 0.45, envMapIntensity: 0.7, side: THREE.DoubleSide });
    const insul = new THREE.MeshStandardMaterial({ color: 0xf0b640, map: fiber, metalness: 0, roughness: 0.95, envMapIntensity: 0.55, side: THREE.DoubleSide });
    const insulCut = new THREE.MeshStandardMaterial({ color: 0xd9962a, map: fiber, metalness: 0, roughness: 1, envMapIntensity: 0.45, side: THREE.DoubleSide });
    const flangeMat = new THREE.MeshStandardMaterial({ color: 0xf2f5f8, metalness: 0.8, roughness: 0.24, envMapIntensity: 1.25, side: THREE.DoubleSide });
    const part = new THREE.MeshStandardMaterial({ color: 0xe1e9f2, metalness: 0.8, roughness: 0.24, envMapIntensity: 1.25, side: THREE.DoubleSide });
    const screwMat = new THREE.MeshStandardMaterial({ color: 0x6f7a86, metalness: 0.75, roughness: 0.32, envMapIntensity: 1.1 });
    const gasketMat = new THREE.MeshStandardMaterial({ color: 0x1c1d20, metalness: 0, roughness: 0.92, envMapIntensity: 0.4, side: THREE.DoubleSide });
    const mats: DwOvalMats = {
      outer: { metal, inside, seam },
      liner: linerMat,
      collar: { metal: collarMat, inside, seam },
      insul,
      insulCut,
      flange: flangeMat,
    };
    const allMats = [metal, seam, inside, collarMat, linerMat, insul, insulCut, flangeMat, screwMat, gasketMat, part];

    const shadowTex = shadowTexture();
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2;
    scene.add(shadow);

    const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 4000);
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
    // From the front, a little from the right and above, as drawn on the sheet.
    let fit: THREE.Box3 | null = null; // the model apart and put together, so Play never leaves the frame
    let view = new THREE.Vector3(0.35, 0.3, 1); // set per type in build()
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

    let cur = { inl: DEFAULT_SZ, t: 1 as DwIns, kind: "pc" as DwOCapType };

    const build = () => {
      if (model) {
        scene.remove(model);
        disposeGroup(model);
      }
      const { inl, t, kind: k } = cur;
      const kL = ovalKit(inl.A, inl.a);
      const kO = ovalKit(inl.A + 2 * t, inl.a + 2 * t);
      const S = Math.max(segsOf(kO), segsOf(kL));
      const uv = 1 / TEX_LENGTH;
      spangle.repeat.set(Math.max(2, Math.round(kO.perimeter(kO.R0) / 10)), TEX_LENGTH / 10);
      const g = new THREE.Group();
      steps = [];
      bases = new Map();
      allScrews = [];
      const pause: Step = { ms: STEP_PAUSE_MS, cap: -1 };
      const move = (obj: THREE.Object3D, delta: number) => {
        if (!bases.has(obj)) bases.set(obj, obj.position.x);
        return { obj, delta };
      };
      const gap = kO.eqD <= 8 ? 1.25 : kO.eqD <= 16 ? 1.75 : 2.25;
      view = new THREE.Vector3(0.3, 0.32, 1);

      if (k === "pc") {
        // Assembled (as the double wall pipe's coupling joint): liners meet at x = 0, outer shells at the bead.
        const P = OUT_LEN + 0.75; // liner sticks out this far past each pulled-back outer shell
        const bead = BEAD / 2;
        const back = P - bead;
        const insEnd = OUT_LEN / 2 + 0.1;
        const aP = new THREE.Group();
        aP.add(buildDwOvalPiece(kL, kO, mats, { liner: [-LEN, 0] }));
        const aO = buildDwOvalPiece(kL, kO, mats, { outer: [-LEN, -bead], ins: [-LEN, -insEnd] });
        aO.position.x = -back;
        aP.add(aO);
        const innerPC = new THREE.Group();
        const rc = kL.R0 - kL.wall * 0.5 - 0.03;
        innerPC.add(new THREE.Mesh(kL.shell([-IN_LEN / 2, IN_LEN / 2], S, () => rc, uv), part));
        innerPC.add(new THREE.Mesh(kL.shell([-IN_LEN / 2, IN_LEN / 2], S, () => rc - kL.wall, uv), part));
        for (const x of [-IN_LEN / 2, IN_LEN / 2]) innerPC.add(new THREE.Mesh(kL.rim(rc + 0.005, rc - kL.wall, x, S), part));
        innerPC.position.x = gap + IN_LEN / 2;
        const Sp = gap + IN_LEN + gap + OUT_LEN + gap;
        const B = new THREE.Group();
        B.position.x = Sp;
        B.add(buildDwOvalPiece(kL, kO, mats, { liner: [0, LEN] }));
        const bO = buildDwOvalPiece(kL, kO, mats, { outer: [bead, LEN], ins: [insEnd, LEN] });
        bO.position.x = back;
        B.add(bO);
        // Outer coupling: 2" sleeve just inside the outer shells, raised centre bead.
        const outerPC = new THREE.Group();
        const rco = kO.R0 - kO.wall - 0.03;
        const bh = kO.R0 + 0.14 - rco;
        const bw = BEAD;
        const xs = samples(-OUT_LEN / 2, OUT_LEN / 2, (x) => Math.abs(x) < bw / 2 + 0.1, 0.025, 0.25);
        const rho = (x: number) => rco + (Math.abs(x) < bw / 2 ? bh * 0.5 * (1 + Math.cos((Math.PI * x) / (bw / 2))) : 0);
        outerPC.add(new THREE.Mesh(kO.shell(xs, S, rho, uv, rco), part));
        outerPC.add(new THREE.Mesh(kO.shell([-OUT_LEN / 2, OUT_LEN / 2], S, () => rco - kO.wall, uv), part));
        for (const x of [-OUT_LEN / 2, OUT_LEN / 2]) outerPC.add(new THREE.Mesh(kO.rim(rco + 0.005, rco - kO.wall, x, S), part));
        const parkAt = OUT_LEN / 2 + 0.4;
        outerPC.position.x = -gap - OUT_LEN / 2;
        B.add(outerPC);
        const innerS = ovalRowsScrews(kL, [-IN_LEN / 4, IN_LEN / 4], screwMat);
        const outerS = ovalRowsScrews(kO, [-bead - OUT_LEN / 4, bead + OUT_LEN / 4], screwMat);
        g.add(aP, innerPC, B, innerS.group, outerS.group);
        allScrews = [...innerS.items, ...outerS.items];
        steps = [
          { ms: 1400, cap: 1, moves: [move(innerPC, -(gap + IN_LEN / 2)), move(outerPC, parkAt + gap + OUT_LEN / 2)] },
          { ms: 1500, cap: 1, moves: [move(B, -Sp)] },
          { ...pause, cap: 2 },
          { ms: 2200, cap: 2, screws: innerS.items },
          { ...pause, cap: 3 },
          { ms: 1300, cap: 3, moves: [move(outerPC, -parkAt)] },
          { ms: 1600, cap: 3, moves: [move(aO, back), move(bO, -back)] },
          { ...pause, cap: 4 },
          { ms: 2200, cap: 4, screws: outerS.items },
        ];
      } else if (k === "fc") {
        // Assembled: the two fittings' inner collar tips meet at x = 0 (a hair short of it, on the dimples).
        const stop = 0.06;
        const apart = IN_LEN / 2 + gap * 1.5;
        const fL = fittingEnd(kL, kO, mats);
        fL.position.x = -stop - apart;
        const fR = fittingEnd(kL, kO, mats);
        fR.rotation.y = Math.PI;
        fR.position.x = stop + apart;
        const sleeve = ovalDimpledSleeve(kL, kL.R0 + 0.06, IN_LEN, part);
        const band = ovalDimpledSleeve(kO, kO.R0 + 0.06, OUT_LEN, part);
        const bandStart = -apart - stop - 3;
        band.position.x = bandStart;
        const sx = IN_LEN / 4 + 0.15;
        const innerS = ovalRowsScrews(kL, [-sx, sx], screwMat);
        const bandS = ovalRowsScrews(kO, [-OUT_LEN / 4, OUT_LEN / 4], screwMat);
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
      } else if (k === "oec") {
        view = new THREE.Vector3(0.75, 0.32, 1);
        // Pipe end: liner to x = 0, outer shell ends at x = -STICK_OUT, insulation face where the outer shell ends.
        const X = -STICK_OUT;
        g.add(buildDwOvalPiece(kL, kO, mats, { liner: [-LEN, 0], outer: [-LEN, X], ins: [-LEN, X - 0.03] }));
        // One plain oval end cap (no ring): disc over the whole end, rolled rim, skirt back over the liner end onto the
        // outer shell (OEC_OVER past the shell end). Cap origin = the disc's face.
        const rs = kO.R0 + kO.wall + 0.04;
        const depth = STICK_OUT + OEC_GAP + OEC_OVER;
        const capG = new THREE.Group();
        capG.add(new THREE.Mesh(ovalFace(kO, rs, 0, S), part));
        capG.add(new THREE.Mesh(new THREE.TubeGeometry(new kO.Loop(rs, 0), S, Math.max(0.07, kO.eqD * 0.005), 8, true), part));
        capG.add(new THREE.Mesh(kO.shell([-depth, -0.02], S, () => rs, uv), part));
        capG.add(new THREE.Mesh(kO.shell([-depth, -0.02], S, () => rs - kO.wall * 0.6, uv), part));
        capG.add(new THREE.Mesh(kO.rim(rs + 0.005, rs - kO.wall * 0.6, -depth, S), part));
        capG.add(new THREE.Mesh(new THREE.TubeGeometry(new kO.Loop(rs, -depth), S, Math.max(0.05, kO.eqD * 0.004), 6, true), part));
        capG.add(new THREE.Mesh(new THREE.TubeGeometry(new kO.Loop(kO.R0 * 0.62, 0.01), S, Math.min(0.12, 0.04 + kO.eqD * 0.004), 8, true), part));
        const capApart = 4;
        capG.position.x = OEC_GAP + capApart;
        const capS = ovalRowsScrews(kO, [X - OEC_OVER / 2], screwMat);
        g.add(capG, capS.group);
        allScrews = [...capS.items];
        steps = [
          { ms: 2000, cap: 1, moves: [move(capG, -capApart)] },
          { ...pause, cap: 2 },
          { ms: 2200, cap: 2, screws: capS.items },
        ];
      } else if (k === "of") {
        view = new THREE.Vector3(0.55, 0.32, 1);
        // As the existing DW oval Flange connection: each duct end capped by one oval flange ring (plain collars behind
        // it, liner and outer shell out to the ring), gasket between, screws. OF flange leg 1" (printed).
        const ft = FLANGE_T;
        const gt = GASKET_T;
        const rfo = kO.R0 + OF_FLANGE;
        const rri = kL.R0 - kL.wall * 0.5;
        const apart = 4;
        const cappedEnd = (dir: 1 | -1) => {
          const e = new THREE.Group();
          const body = buildDwOvalPiece(kL, kO, mats, dir < 0 ? { liner: [-LEN - 2, -ft], outer: [-LEN - 2, -ft], ins: [-LEN - 2, -ft] } : { liner: [ft, LEN + 2], outer: [ft, LEN + 2], ins: [ft, LEN + 2] });
          e.add(body);
          const oc = buildCollar(kO, "plain", mats.outer, ribOf(kO) * 0.8, S);
          const ic = buildCollar(kL, "plain", mats.collar, ribOf(kL) * 0.8, S);
          const ring = new THREE.Mesh(kO.ring(rfo, rri, ft, S, uv), flangeMat);
          if (dir < 0) {
            oc.position.x = -ft;
            ic.position.x = -ft;
            ring.position.x = -ft;
          } else {
            oc.rotation.y = Math.PI;
            ic.rotation.y = Math.PI;
            oc.position.x = ft;
            ic.position.x = ft;
          }
          e.add(oc, ic, ring);
          return e;
        };
        const left = cappedEnd(-1);
        left.position.x = -gt / 2 - apart / 2;
        const right = cappedEnd(1);
        right.position.x = gt / 2 + ft + apart / 2;
        const gasket = new THREE.Mesh(kO.ring(rfo - 0.03, rri + 0.02, gt, S, uv), gasketMat);
        gasket.position.x = apart / 2 - gt / 2;
        const fS = ovalAxialScrews(kO, (kO.R0 + rfo) / 2, gt / 2 + ft, screwMat);
        g.add(left, right, gasket, fS.group);
        allScrews = [...fS.items];
        steps = [
          { ms: 1900, cap: 1, moves: [move(left, apart / 2), move(right, -apart / 2), move(gasket, -apart / 2)] },
          { ...pause, cap: 2 },
          { ms: 2400, cap: 2, screws: fS.items },
        ];
      } else {
        // BM bell mouth standing up (+X -> up): flare x 0..2 from B x b to A x a, bead, crimped collar to x = 3.
        const flare = (x: number) => kL.R0 + BM_FLARE - Math.sqrt(Math.max(0, BM_FLARE * BM_FLARE - (x - BM_FLARE) * (x - BM_FLARE)));
        const fx: number[] = [];
        for (let i = 0; i <= 28; i++) fx.push(BM_FLARE - BM_FLARE * Math.sin((i / 28) * (Math.PI / 2)));
        fx.reverse();
        const bm = new THREE.Group();
        bm.add(new THREE.Mesh(kL.shell(fx, S, (x) => flare(x), uv), part));
        bm.add(new THREE.Mesh(kL.shell(fx, S, (x) => flare(x) - kL.wall, uv), part));
        bm.add(new THREE.Mesh(kL.rim(kL.R0 + BM_FLARE + 0.12, kL.R0 + BM_FLARE - kL.wall - 0.12, 0, S), part));
        const rcr = kL.R0 - kL.wall - 0.05;
        const flutes = Math.max(24, Math.round(kL.perimeter(rcr) / 0.42));
        const cd = 0.1 + kL.eqD * 0.003;
        const c0 = BM_FLARE + 0.3;
        const crad = (x: number, u: number) => {
          if (x < c0) return kL.R0;
          const e = Math.min(1, (x - c0) / 0.22);
          const kk = e * e * (3 - 2 * e);
          return kL.R0 - (kL.R0 - rcr) * kk - cd * kk * 0.5 * (1 - Math.cos(flutes * u * Math.PI * 2));
        };
        const cx = samples(BM_FLARE, BM_H, (x) => x > c0 - 0.05, 0.05, 0.3);
        bm.add(new THREE.Mesh(kL.shell(cx, flutes * 4, crad, uv), part));
        bm.add(new THREE.Mesh(kL.shell([BM_FLARE, BM_H], S, () => kL.R0 - kL.wall, uv), part));
        bm.add(new THREE.Mesh(kL.rim(rcr + 0.005, rcr - kL.wall, BM_H, flutes * 4), part));
        bm.add(new THREE.Mesh(new THREE.TubeGeometry(new kL.Loop(kL.R0 + 0.04, BM_FLARE + 0.12), S, ribOf(kL) * 0.8, 8, true), mats.outer.seam));
        bm.add(new THREE.Mesh(new THREE.TubeGeometry(new kL.Loop(kL.R0 + BM_FLARE, 0.06), Math.min(240, S + 24), 0.12, 8, true), part));
        const bmApart = gap * 2;
        bm.position.x = -bmApart;
        // Oval duct above, open end down at x = BM_H: liner to BM_H, outer shell ends 2" above, insulation between.
        const duct = buildDwOvalPiece(kL, kO, mats, { liner: [BM_H, BM_H + LEN + 2], outer: [BM_H + STICK_OUT, BM_H + LEN + 2], ins: [BM_H + STICK_OUT + 0.03, BM_H + LEN + 2] });
        const bS = ovalRowsScrews(kL, [(c0 + BM_H) / 2 + 0.1], screwMat);
        bS.group.position.x = 0;
        g.add(bm, duct, bS.group);
        allScrews = [...bS.items];
        steps = [
          { ms: 1900, cap: 1, moves: [move(bm, bmApart)] },
          { ...pause, cap: 2 },
          { ms: 2200, cap: 2, screws: bS.items },
        ];
        g.rotation.z = Math.PI / 2;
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
      renderer.domElement.setAttribute(
        "aria-label",
        `3D double wall oval ${DW_OCAPS[k].name.toLowerCase()}, solid liner and shell, ${inl.A} by ${inl.a} inches inside, ${t} inch insulation, shown apart on what it goes on. Drag to turn, pinch to zoom.`,
      );
      frame(inl.A + 2 * t);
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
      frame(cur.inl.A + 2 * cur.t);
    });
    ro.observe(el);

    api.current = {
      set: (inl, t, k) => {
        if (model && inl.A === cur.inl.A && inl.a === cur.inl.a && t === cur.t && k === cur.kind) return;
        cur = { inl, t, kind: k };
        build();
      },
      setTopInset: (px) => {
        if (Math.abs(px - inset) < 1) return;
        inset = px;
        frame(cur.inl.A + 2 * cur.t);
      },
      reset: () => {
        stopPlay();
        frame(cur.inl.A + 2 * cur.t);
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
      [spangle, fiber, shadowTex].forEach((tx) => tx.dispose());
      scene.environment?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, []);

  useEffect(() => {
    api.current?.set(main, ins, kind);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [A, minor, ins, kind]);

  // The caption card covers the top of the canvas: frame the model in the space below it.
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
  }, [kind, failed]);

  const info = STEPS[kind][step] ?? STEPS[kind][0];
  const radio = "btn-raised btn-raised-sm h-10 rounded-[0.65rem] font-display text-lg leading-none short:h-8";
  const label = "text-[11px] font-medium tracking-wide text-muted uppercase";

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-gradient-to-b from-[#eef2f6] to-[#bcc7d3]" role="dialog" aria-modal="true" aria-label="3D model: double wall oval pipe and fitting coupling, end cap and start collar">
      <header className="flex items-center gap-2 bg-accent px-3 py-2 text-accent-ink" style={{ paddingTop: "max(0.5rem, env(safe-area-inset-top))" }}>
        <div className="min-w-0 flex-1">
          <p className="font-display text-xl leading-none tracking-wide">3D MODEL</p>
          <ModelSubtitle family="Double Wall Oval" name={spec.name} />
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
            <p className="font-display text-lg leading-tight text-accent">{info?.title}</p>
            <p className="text-xs leading-snug text-ink short:hidden">{info?.text}</p>
          </div>
        )}
        {hint && !failed && <p className="pointer-events-none absolute inset-x-0 bottom-2 text-center text-xs font-medium text-steel">Drag to turn · pinch to zoom</p>}
      </div>
      <div className="border-t border-[#8e9bab]/50 bg-surface/90 px-3 pt-2 short:pt-1">
        <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Part">
          <span className={`${label} col-span-5 -mb-1`}>Part · {spec.short}</span>
          {DW_OCAP_TYPES.map((kk) => (
            <button
              key={kk}
              type="button"
              role="radio"
              aria-checked={kind === kk}
              aria-label={DW_OCAPS[kk].name}
              onClick={() => setKind(kk)}
              className="btn-raised btn-raised-sm flex h-12 min-w-0 flex-col items-center justify-center gap-0.5 rounded-[0.65rem] px-1 font-display text-lg leading-none short:h-9"
            >
              {DW_OCAPS[kk].code}
              <span className="font-sans text-[10px] leading-none font-medium tracking-wider uppercase opacity-75">{DW_OCAPS[kk].short}</span>
            </button>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-6 gap-2">
          <div className="col-span-3 grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Insulation thickness">
            <span className={`${label} col-span-3 -mb-1`}>Insulation</span>
            {DW_INS.map((tt) => (
              <button key={tt} type="button" role="radio" aria-checked={ins === tt} aria-label={`${tt} inch insulation`} onClick={() => setIns(tt)} className={`${radio} px-0`}>
                {tt}&Prime;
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
        <label className="flex w-[4.75rem] min-w-0 shrink-0 flex-col">
          <span className={`${label} truncate`}>A · major</span>
          <select value={A} onChange={(e) => pickA(Number(e.target.value))} aria-label="Size A (major axis, inside)" className="btn-raised btn-raised-sm mt-1 h-10 min-w-0 rounded-[0.65rem] px-2 font-display text-lg">
            {majors.map((d) => (
              <option key={d} value={d}>
                {d}&Prime;
              </option>
            ))}
          </select>
        </label>
        <label className="flex w-[4.75rem] min-w-0 shrink-0 flex-col">
          <span className={`${label} truncate`}>
            <span className="normal-case">a</span> · minor
          </span>
          <select value={minor} onChange={(e) => setMinor(Number(e.target.value))} aria-label="Size a (minor axis, inside)" className="btn-raised btn-raised-sm mt-1 h-10 min-w-0 rounded-[0.65rem] px-2 font-display text-lg">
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
              {kind === "bm" ? `${A}×${minor} → ${A + 4}×${minor + 4}* · 3″` : kind === "of" ? `${A}×${minor} · 1″ flange` : `${A}×${minor} · ${spec.word}`}
            </b>
          </p>
          <p className="truncate">OD {A + 2 * ins}×{minor + 2 * ins}*</p>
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
