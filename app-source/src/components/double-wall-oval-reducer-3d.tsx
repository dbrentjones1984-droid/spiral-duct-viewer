import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, RotateCw, X } from "lucide-react";
import { HomeButton } from "@/components/home-button";
import { ModelSubtitle } from "@/components/model-subtitle";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { flangeScrewCount, JOIN_LENGTH, screwCount, screwMesh, screwScale, type BuiltConnection } from "@/components/duct-connections";
import { shadowTexture, spangleTexture } from "@/components/spiral-pipe-3d";
import { disposeGroup, easeInOut, fiberTexture, FLANGE_APART, FLANGE_T, GASKET_T, SCREW_TURNS, STEP_PAUSE_MS } from "@/components/double-wall-pipe-3d";
import {
  buildCollar,
  COLLAR,
  CRIMP_TAPER,
  CRIMP_X,
  helix,
  inches,
  ovalKit,
  ovalRedDims,
  OVAL_CR_TABLE_MAX,
  redOutsFor,
  redTransGeo,
  szKey,
  szText,
  TEX_LENGTH,
  teeEndFrame,
  type EndStyle,
  type Kit,
  type Mats,
  type OvalSz,
} from "@/components/oval-elbow-3d";
import { DW_INS, DW_ORED_3D_HASH, DW_RED_TYPES, dwOredHash, type DwElbowConn, type DwIns, type DwRedType } from "@/lib/route";
import { OVAL_MAJORS, ovalMinorsFor, ovalSize } from "@/lib/oval-sizes";
import { dwFittingGauge } from "@/lib/sheets";

/*
 * Interactive 3D model of the double wall oval reducers (Double Wall Fittings > Oval, Brent's "Concentric and Eccentric
 * Reducer" sheet, printed page 11): DCR concentric and DER eccentric, in flat oval A x a (large end) down to B x b (small
 * end). One model with a type picker.
 * The single wall oval reducer's build (oval-elbow-3d.tsx, buildOvalReducer: straight-line transition between the two
 * flat ovals, a seam at each end, 2" collars) drawn twice, as the double wall round fittings: the inner liner at the
 * inside size A x a and the outer shell at (A + 2 x insulation) x (a + 2 x insulation) (the flats stay the same, the
 * round ends grow), with the insulation between (1", 2" or 3"). Exterior only, no cutaway; solid liner only (Brent: no
 * perforated option on fittings). Each end has a 2" outer collar and the inner collar sticks out 2" past it.
 * R from the sheet: DCR by the reduction A - B: 1"-4" -> 4, 5"-8" -> 8, 9"-12" -> 12, 13"-16" -> 16; DER 1"-3" -> 6, else
 * (A - B) x 1.5. DER is flat along the bottom with the small end offset down, as drawn.
 * Connection (None / Slip Joint / Flange), on the small B x b end, as the other double wall fittings: Slip Joint works
 * inner first, then outer (a 12" piece of double wall oval duct, its outer shell pulled back, slides its liner over the
 * crimped inner collar up to the bead and is screwed; then its outer shell over the crimped outer collar); Flange: one
 * flange ring caps each end, gasket between, screws through both.
 * Assumed (flagged * in the UI): A x a is the inside (liner) size and outer = +2 x insulation on both axes; the sizes are
 * the single wall oval chart's; R when only the minor axis reduces (a - b larger than A - B) and past 16" on the DCR
 * table (+4" steps) as the single wall oval reducer; gauges by the chart's spiral diameter from the double wall fittings
 * table (+2" W.G., same for liner and shell); both collars crimped for the slip joint; at a flange the liner runs flush
 * to the flange (no 2" stick-out).
 */

const STICK_OUT = 2; // inner collar past the outer collar (Brent)
const SLIDE_PAUSE = STEP_PAUSE_MS;
type PlayState = "idle" | "playing" | "paused" | "done";
type ScrewItem = NonNullable<BuiltConnection["screws"]>["items"][number];

export const DW_REDS: Record<DwRedType, { code: string; name: string; short: string; build: "cr" | "er" }> = {
  dcr: { code: "DCR", name: "DW Concentric Reducer (DCR)", short: "Concentric", build: "cr" },
  der: { code: "DER", name: "DW Eccentric Reducer (DER)", short: "Eccentric", build: "er" },
};
const CONN_LABEL: Record<DwElbowConn, string> = { none: "None", slip: "Slip Joint", flange: "Flange" };

/** Play captions (0 = shown apart, before Play; then one per step; the last when assembled). * = assumed. */
const STEPS: Record<Exclude<DwElbowConn, "none">, { title: string; text: string }[]> = {
  slip: [
    { title: "Slip Joint · inner, then outer", text: "Shown apart on the small B × b end: the reducer's inner collar sticks out 2″ past its outer collar, both crimped. The duct's outer shell* is pulled back. Press Play." },
    { title: "1 · Inner connects", text: "The duct's inner liner slides over the reducer's crimped inner collar, up to its bead." },
    { title: "2 · Screw the inner", text: "Screws go through the duct liner into the reducer's inner collar." },
    { title: "3 · Outer closes", text: "The duct's outer shell slides over the reducer's crimped outer collar*, up to its bead." },
    { title: "4 · Screw the outer", text: "Screws go through the outer shell into the reducer's outer collar." },
    { title: "Assembled", text: "Same as the other double wall slip joints: the inner connects first, then the outer. * assumed" },
  ],
  flange: [
    { title: "Flange · each end capped", text: "Shown apart on the small B × b end. The reducer end and the duct end are each capped by one flange ring (outer shell and liner run out to it*); gasket between. Press Play." },
    { title: "1 · Flanges together", text: "The ends meet flange face to face on the gasket." },
    { title: "2 · Screw the flanges", text: "Screws go through both flanges and the gasket." },
    { title: "Assembled", text: "Same as the other flanges: one flange per end, gasket, screws. * assumed" },
  ],
};

/** The wanted size if it is in the list, else the nearest one. */
const snapSz = (want: OvalSz, list: OvalSz[]) =>
  list.find((s) => s.A === want.A && s.a === want.a) ?? list.reduce((b, s) => (Math.abs(s.A - want.A) + Math.abs(s.a - want.a) < Math.abs(b.A - want.A) + Math.abs(b.a - want.a) ? s : b), list[0]);

type DwOvalMats = {
  outer: Mats; // outer shell + outer collars
  liner: THREE.Material; // liner (solid, double sided)
  collar: Mats; // inner collars
  insul: THREE.Material;
  insulCut: THREE.Material;
  flange: THREE.Material;
};

const segsOf = (k: Kit) => Math.min(220, 96 + Math.round(k.perimeter(k.R0) * 1.2));
const ribOf = (k: Kit) => Math.min(0.34, 0.04 + k.eqD * 0.012);

/** A flat-oval insulation-end face (the cut edge of the insulation) in the plane x, from end radius r1 out to r0. */
function insulFace(kL: Kit, r0: number, r1: number, x: number, mat: THREE.Material) {
  const m = new THREE.Mesh(kL.rim(r0, r1, x, segsOf(kL)), mat);
  return m;
}

/**
 * One open end, in its end frame (+X out): None / Slip Joint: outer collar x = -4..-2 (beaded / crimped), inner collar
 * -2..0 (plain / crimped) with the liner carried on through the outer collar, insulation face at x = -2.
 * Flange: both collars plain, x = -2.12..-0.12, capped by the flange ring at the face (x = -FLANGE_T..0).
 */
function buildEnd(f: THREE.Group, kL: Kit, kO: Kit, conn: DwElbowConn, m: DwOvalMats) {
  const S = Math.max(segsOf(kO), segsOf(kL));
  if (conn === "flange") {
    const oc = buildCollar(kO, "plain", m.outer, ribOf(kO) * 0.8, S);
    oc.position.x = -FLANGE_T;
    const ic = buildCollar(kL, "plain", m.collar, ribOf(kL) * 0.8, S);
    ic.position.x = -FLANGE_T;
    const ring = new THREE.Mesh(kO.ring(kO.R0 + (kO.eqD <= 12 ? 1.25 : 1.5), kL.R0 - kL.wall * 0.5, FLANGE_T, S, 1 / TEX_LENGTH), m.flange);
    ring.position.x = -FLANGE_T;
    f.add(oc, ic, ring);
  } else {
    const slip = conn === "slip";
    const oc = buildCollar(kO, slip ? "crimp" : "bead", m.outer, ribOf(kO) * 0.8, S);
    oc.position.x = -STICK_OUT;
    const ic = buildCollar(kL, slip ? "crimp" : "plain", m.collar, ribOf(kL) * 0.8, S);
    f.add(oc, ic);
    // Liner on through the outer collar (inside face), and the insulation's face where the outer collar ends.
    f.add(new THREE.Mesh(kL.shell([-STICK_OUT - COLLAR, -STICK_OUT], S, () => kL.R0 - kL.wall, 1 / TEX_LENGTH), m.collar.inside));
    const rIns = slip ? kO.R0 - kO.wall * 2 - 0.15 - kO.eqD * 0.003 : kO.R0 - kO.wall;
    f.add(insulFace(kL, rIns, kL.R0 + 0.01, -STICK_OUT - 0.03, m.insulCut));
  }
}

/**
 * The reducer: outer shell and (solid) liner transition between the inlet A x a (left) and the outlet B x b (right,
 * raised dy for the DER), a seam at each end of the outer shell, and the two end frames (+X out, collar built there).
 * ends[0] is the outlet (the connection plays there), ends[1] the inlet.
 */
function buildDwOvalReducer(kind: "cr" | "er", inl: OvalSz, out: OvalSz, t: number, conn: DwElbowConn, m: DwOvalMats) {
  const kiL = ovalKit(inl.A, inl.a);
  const koL = ovalKit(out.A, out.a);
  const kiO = ovalKit(inl.A + 2 * t, inl.a + 2 * t);
  const koO = ovalKit(out.A + 2 * t, out.a + 2 * t);
  const { R, dy } = ovalRedDims(kind, inl, out);
  const group = new THREE.Group();
  const x0 = -R / 2;
  const x1 = R / 2;
  group.add(new THREE.Mesh(redTransGeo(kiO, kiO.R0, koO, koO.R0, x0, x1, dy, 256), m.outer.metal));
  group.add(new THREE.Mesh(redTransGeo(kiL, kiL.R0, koL, koL.R0, x0, x1, dy, 256), m.liner));
  group.add(new THREE.Mesh(new THREE.TubeGeometry(new kiO.Loop(kiO.R0 + ribOf(kiO) * 0.2, x0), segsOf(kiO), ribOf(kiO) * 0.8, 8, true), m.outer.seam));
  group.add(new THREE.Mesh(new THREE.TubeGeometry(new koO.Loop(koO.R0 + ribOf(koO) * 0.2, x1), segsOf(koO), ribOf(koO) * 0.8, 8, true).translate(0, dy, 0), m.outer.seam));
  const X = new THREE.Vector3(1, 0, 0);
  const Z = new THREE.Vector3(0, 0, 1);
  const off = conn === "flange" ? COLLAR + FLANGE_T : COLLAR + STICK_OUT;
  const fr = teeEndFrame(new THREE.Vector3(x1 + off, dy, 0), X.clone(), Z.clone());
  buildEnd(fr, koL, koO, conn, m);
  const fl = teeEndFrame(new THREE.Vector3(x0 - off, 0, 0), X.clone().negate(), Z.clone());
  buildEnd(fl, kiL, kiO, conn, m);
  group.add(fr, fl);
  return { group, ends: [fr, fl], outletL: koL, outletO: koO };
}

/**
 * A piece of double wall oval duct for the joints (same kits as the fitting's end): liner, outer shell (with the spiral
 * seam) and insulation, each over its own x range (relative to the piece), cut ends closed with faces.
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

/** Screws around an oval at x, on the surface (rho = R0), tilted to the surface normal: the slip joint's. */
function ovalCrimpScrews(kit: Kit, x: number, mat: THREE.Material) {
  const n = screwCount(kit.eqD);
  const k = screwScale(kit.eqD);
  const group = new THREE.Group();
  const items: ScrewItem[] = [];
  const each = 0.4;
  for (let i = 0; i < n; i++) {
    const [y, z, ny, nz] = kit.point((i + 0.25) / n, kit.R0);
    const obj = new THREE.Group();
    obj.position.set(x, y, z);
    obj.rotation.x = Math.atan2(nz, ny);
    const s = screwMesh(k, mat);
    obj.add(s.obj);
    group.add(obj);
    const start = (i / Math.max(1, n - 1)) * (1 - each);
    items.push({ obj, drive: s.obj, start, end: start + each, lift: s.length + 0.5 * k });
  }
  return { group, items };
}

/** Screws through the flange rings and gasket, parallel to the duct, on the flange face at faceX. */
function ovalFlangeScrews(kit: Kit, rs: number, faceX: number, mat: THREE.Material) {
  const n = flangeScrewCount(kit.eqD);
  const k = screwScale(kit.eqD);
  const group = new THREE.Group();
  const items: ScrewItem[] = [];
  const each = 0.4;
  for (let i = 0; i < n; i++) {
    const [y, z] = kit.point((i + 0.5) / n, rs);
    const obj = new THREE.Group();
    obj.position.set(faceX, y, z);
    obj.rotation.z = -Math.PI / 2;
    const s = screwMesh(k, mat);
    obj.add(s.obj);
    group.add(obj);
    const start = (i / Math.max(1, n - 1)) * (1 - each);
    items.push({ obj, drive: s.obj, start, end: start + each, lift: s.length + 0.5 * k });
  }
  return { group, items };
}

const DEFAULT_IN: OvalSz = { A: 25, a: 16 };
const DEFAULT_OUT: OvalSz = { A: 21, a: 12 };

export default function DoubleWallOvalReducer3D({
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
    set: (inl: OvalSz, out: OvalSz, t: DwIns, kind: DwRedType, c: DwElbowConn) => void;
    setTopInset: (px: number) => void;
    reset: () => void;
    play: () => void;
  } | null>(null);
  const [play, setPlay] = useState<PlayState>("idle");
  const [kind, setKind] = useState<DwRedType>(initialType);
  const [A, setA] = useState(DEFAULT_IN.A);
  const [minor, setMinor] = useState(DEFAULT_IN.a);
  const [wantOut, setWantOut] = useState<OvalSz>(DEFAULT_OUT);
  const [ins, setIns] = useState<DwIns>(initialIns);
  const [connection, setConnection] = useState<DwElbowConn>(initialConn);
  const [step, setStep] = useState(0);
  const [failed, setFailed] = useState(false);
  const [hint, setHint] = useState(true);
  const spec = DW_REDS[kind];

  // Only inlets with a smaller outlet on the chart (B up to A, b up to a, not both equal).
  const main: OvalSz = { A, a: minor };
  const outList = redOutsFor(main);
  const out = outList.length ? snapSz(wantOut, outList) : main;
  const majors = OVAL_MAJORS.filter((d) => ovalMinorsFor(d).some((m) => redOutsFor({ A: d, a: m }).length));
  const minors = ovalMinorsFor(A).filter((m) => redOutsFor({ A, a: m }).length);
  const pickA = (d: number) => {
    setA(d);
    const ms = ovalMinorsFor(d).filter((m) => redOutsFor({ A: d, a: m }).length);
    if (!ms.includes(minor)) setMinor(ms.reduce((b, m) => (Math.abs(m - minor) < Math.abs(b - minor) ? m : b), ms[0]));
  };
  const rd = ovalRedDims(spec.build, main, out);
  const size = ovalSize(A, minor);
  const gauge = dwFittingGauge(size?.D ?? Math.round((2 * (A - minor) + Math.PI * minor) / Math.PI));

  // Follow a deep link change (back / forward).
  useEffect(() => setKind(initialType), [initialType]);
  useEffect(() => setIns(initialIns), [initialIns]);
  useEffect(() => setConnection(initialConn), [initialConn]);
  // Keep the address on what is shown (replace, so the back button still closes the model).
  useEffect(() => {
    if (location.hash.startsWith(DW_ORED_3D_HASH)) history.replaceState(history.state, "", location.pathname + location.search + dwOredHash(kind, ins, connection));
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
    const allMats = [metal, seam, inside, collarMat, linerMat, insul, insulCut, flangeMat, screwMat, gasketMat];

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
    // From the side (the rounded end) a little to the right and above, so the DER's flat bottom and sloped top read as drawn.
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

    let cur = { inl: DEFAULT_IN, out: DEFAULT_OUT, t: 1 as DwIns, kind: "dcr" as DwRedType, c: "slip" as DwElbowConn };
    const build = () => {
      if (model) {
        scene.remove(model);
        disposeGroup(model);
      }
      const { inl, out: outSz, t, kind: k, c } = cur;
      const r = buildDwOvalReducer(DW_REDS[k].build, inl, outSz, t, c, mats);
      const kL = r.outletL;
      const kO = r.outletO;
      spangle.repeat.set(Math.max(2, Math.round(kO.perimeter(kO.R0) / 10)), TEX_LENGTH / 10);
      steps = [];
      bases = new Map();
      allScrews = [];
      const pause: Step = { ms: SLIDE_PAUSE, cap: -1 };
      const move = (obj: THREE.Object3D, delta: number) => {
        if (!bases.has(obj)) bases.set(obj, obj.position.x);
        return { obj, delta };
      };
      // The connection goes on the small B x b end (the outlet), as the single wall oval reducer.
      const f = r.ends[0];
      if (c === "slip") {
        // Duct piece D (its liner end at D's x = 0): 12" liner; its outer shell + insulation (dO) start pulled back.
        // Assembled: the liner end against the inner collar's bead, the outer shell's end against the outer collar's bead.
        const stopI = CRIMP_X - 0.03;
        const stopO = -STICK_OUT + CRIMP_X - 0.03;
        const lead = stopI - stopO; // the duct liner sticks out this far past its outer shell when assembled
        const back = 4; // outer shell pulled back this far (the inner screws show)
        const gap = kO.eqD <= 8 ? 1.5 : kO.eqD <= 16 ? 2 : 2.5;
        const D = new THREE.Group();
        D.position.x = gap;
        f.add(D);
        D.add(buildDwOvalPiece(kL, kO, mats, { liner: [0, JOIN_LENGTH] }));
        const dO = buildDwOvalPiece(kL, kO, mats, { outer: [-lead, JOIN_LENGTH], ins: [0.05, JOIN_LENGTH] });
        dO.position.x = back;
        D.add(dO);
        const sx = (CRIMP_X + CRIMP_TAPER) / 2 - 0.15; // over the crimp, as the single wall slip joint
        const innerS = ovalCrimpScrews(kL, sx, screwMat);
        const outerS = ovalCrimpScrews(kO, -STICK_OUT + sx, screwMat);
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
        // As the double wall pipe's flange: the duct piece B capped by its flange ring, gasket between, screws.
        const rfo = kO.R0 + (kO.eqD <= 12 ? 1.25 : 1.5);
        const ft = FLANGE_T;
        const gt = GASKET_T;
        const S = FLANGE_APART;
        const rri = kL.R0 - kL.wall * 0.5;
        const B = new THREE.Group();
        B.position.x = S;
        f.add(B);
        const b0 = gt + ft;
        B.add(buildDwOvalPiece(kL, kO, mats, { liner: [b0, b0 + JOIN_LENGTH], outer: [b0, b0 + JOIN_LENGTH], ins: [b0, b0 + JOIN_LENGTH] }));
        const ring = new THREE.Mesh(kO.ring(rfo, rri, ft, segsOf(kO), 1 / TEX_LENGTH), flangeMat);
        ring.position.x = gt;
        B.add(ring);
        const gasket = new THREE.Mesh(kO.ring(rfo - 0.03, rri + 0.02, gt, segsOf(kO), 1 / TEX_LENGTH), gasketMat);
        gasket.position.x = S / 2;
        f.add(gasket);
        const fS = ovalFlangeScrews(kO, (kO.R0 + rfo) / 2, b0, screwMat);
        f.add(fS.group);
        allScrews = fS.items;
        steps = [
          { ms: 1900, cap: 1, moves: [move(B, -S), move(gasket, -S / 2)] },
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
        `3D double wall oval ${DW_REDS[k].name.toLowerCase()}, solid liner, ${inl.A} by ${inl.a} inches inside to ${outSz.A} by ${outSz.a}, ${t} inch insulation, ${c === "none" ? "no connection" : c === "slip" ? "slip joint" : "flanged"}. Drag to turn, pinch to zoom.`,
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
      set: (inl, outSz, t, k, c) => {
        if (model && inl.A === cur.inl.A && inl.a === cur.inl.a && outSz.A === cur.out.A && outSz.a === cur.out.a && t === cur.t && k === cur.kind && c === cur.c) return;
        cur = { inl, out: outSz, t, kind: k, c };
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
    api.current?.set(main, out, ins, kind, connection);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [A, minor, szKey(out), ins, kind, connection]);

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
  }, [connection, failed]);

  const outerIn = `${A + 2 * ins}×${minor + 2 * ins}`;
  const outerOut = `${out.A + 2 * ins}×${out.a + 2 * ins}`;
  const redBasis = rd.byMinor ? `a − b = ${rd.red}″, more than A − B (assumed)` : `A − B = ${rd.red}″`;
  const redRule =
    spec.build === "cr" ? (rd.past ? `past the ${OVAL_CR_TABLE_MAX}″ table, +4″ steps, assumed` : "sheet table") : rd.red <= 3 ? "sheet table, 1″–3″" : `(A − B) × 1.5${rd.byMinor ? " on a − b" : ""}`;
  const noneText =
    `Solid liner. A × a (${szText(main)}) inside on the left to B × b (${szText(out)}) on the right; outer shell ${outerIn} to ${outerOut}* (+2 × ${ins}″ insulation). ` +
    `R = ${inches(rd.R)}″ (${redBasis}; ${redRule}). ${spec.build === "er" ? "Flat along the bottom, the small end offset down, as drawn. " : ""}2″ outer collars, the inner collar 2″ past each.`;
  const info = connection === "none" ? { title: spec.name, text: noneText } : STEPS[connection][step];
  const radio = "btn-raised btn-raised-sm h-10 rounded-[0.65rem] font-display text-lg leading-none short:h-8";
  const label = "text-[11px] font-medium tracking-wide text-muted uppercase";

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-gradient-to-b from-[#eef2f6] to-[#bcc7d3]" role="dialog" aria-modal="true" aria-label="3D model: double wall oval reducers">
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
            data-step={connection === "none" ? 0 : step}
          >
            <p className="font-display text-lg leading-tight text-accent">{info?.title}</p>
            <p className="text-xs leading-snug text-ink short:hidden">{info?.text}</p>
          </div>
        )}
        {hint && !failed && <p className="pointer-events-none absolute inset-x-0 bottom-2 text-center text-xs font-medium text-steel">Drag to turn · pinch to zoom</p>}
      </div>
      <div className="border-t border-[#8e9bab]/50 bg-surface/90 px-3 pt-2 short:pt-1">
        <div className="grid grid-cols-3 gap-1.5">
          <span className={`${label} col-span-2 -mb-1`}>Reducer · {spec.short}</span>
          <span className={`${label} -mb-1 truncate`}>B×b · small end</span>
          <div className="col-span-2 grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="Oval reducer type">
            {DW_RED_TYPES.map((k) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={kind === k}
                aria-label={`${DW_REDS[k].name}`}
                onClick={() => setKind(k)}
                className="btn-raised btn-raised-sm flex h-12 min-w-0 flex-col items-center justify-center gap-0.5 rounded-[0.65rem] px-1 font-display text-lg leading-none short:h-9"
              >
                {DW_REDS[k].code}
                <span className="font-sans text-[10px] leading-none font-medium tracking-wider uppercase opacity-75">{DW_REDS[k].short}</span>
              </button>
            ))}
          </div>
          <label className="flex min-w-0 flex-col" data-testid="dw-oval-red-sizes">
            <select
              value={szKey(out)}
              onChange={(e) => {
                const [a1, a2] = e.target.value.split("x").map(Number);
                setWantOut({ A: a1, a: a2 });
              }}
              aria-label="Size B×b · small end"
              className="btn-raised btn-raised-sm h-12 min-w-0 rounded-[0.65rem] px-2 font-display text-lg short:h-9"
            >
              {outList.map((d) => (
                <option key={szKey(d)} value={szKey(d)}>
                  {szText(d)}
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
              R {inches(rd.R)}&Prime;{rd.past || rd.byMinor ? "*" : ""} · {inches(rd.R + 2 * (COLLAR + STICK_OUT))}&Prime; long
            </b>
          </p>
          <p className="truncate">
            OD {outerIn} → {outerOut}*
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
