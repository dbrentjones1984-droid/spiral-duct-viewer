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
import { C45, COLLAR, CR_TABLE_MAX, CRIMP_TAPER, CRIMP_X, crimpScrews, FnCurve, gridGeo, reducerLength, TEX_LENGTH } from "@/components/gored-elbow-3d";
import { DW_INS, DW_WYE_3D_HASH, DW_WYE_TYPES, dwWyeHash, type DwElbowConn, type DwIns, type DwWyeType } from "@/lib/route";
import { dwFittingGauge, STOCK_DIAMETERS } from "@/lib/sheets";

/*
 * Interactive 3D model of the double wall round wyes (Double Wall Fittings > Round, Brent's "Wye and Reducing Wye"
 * sheet, printed page 15): DY45 wye 45 and DRY45 reducing wye 45. One model with a type picker. The single wall round
 * wye's build (gored-elbow-3d.tsx, buildWye: inlet A at the bottom mitred at 22.5 degrees each side, two legs at 45
 * degrees each side, 2" straight past the body, on the reducing wye a concentric reducer R to each branch) drawn twice,
 * as the double wall fittings: the inner liner at the inside diameter and the outer shell at the diameter + 2 x
 * insulation (1", 2" or 3"), the insulation between; both solid galvanized metal (Brent's rule). Exterior only, no
 * cutaway; solid liner only. Each end is the double wall fittings' end (buildEnd): a 2" outer collar, the inner collar
 * 2" past it. R "refer to reducer drawing": the concentric reducer table (reducerLength), as the single wall wye and the
 * double wall tees' reducers.
 * Connection (None / Slip Joint / Flange) on all three ends at once, as the single wall wye (the same DW steps).
 * Assumed (flagged * in the UI): sizes are inside (liner) diameters, stock sizes, branches up to A; outer = + 2 x
 * insulation; 2" straight past the body as the single wall wye; R past the 16" table in 4" steps; gauges by A.
 */

type PlayState = "idle" | "playing" | "paused" | "done";
type ScrewItem = NonNullable<BuiltConnection["screws"]>["items"][number];

export const DW_WYE: Record<DwWyeType, { code: string; name: string; short: string; red: boolean }> = {
  dy45: { code: "DY45", name: "DW Wye 45° (DY45)", short: "Wye", red: false },
  dry45: { code: "DRY45", name: "DW Reducing Wye 45° (DRY45)", short: "Reducing", red: true },
};
const CONN_LABEL: Record<DwElbowConn, string> = { none: "None", slip: "Slip Joint", flange: "Flange" };

const STEPS: Record<Exclude<DwElbowConn, "none">, { title: string; text: string }[]> = {
  slip: [
    { title: "Slip Joint · inner, then outer", text: "Shown apart on all three ends (reducing branches: the small end)*: each inner collar sticks out 2″ past its outer collar, both crimped. The ducts' outer shells* are pulled back. Press Play." },
    { title: "1 · Inner connects", text: "Each duct's inner liner slides over the wye's crimped inner collar, up to its bead." },
    { title: "2 · Screw the inner", text: "Screws go through the duct liners into the wye's inner collars." },
    { title: "3 · Outer closes", text: "Each duct's outer shell slides over the wye's crimped outer collar*, up to its bead." },
    { title: "4 · Screw the outer", text: "Screws go through the outer shells into the wye's outer collars." },
    { title: "Assembled", text: "Same as the other double wall slip joints: the inner connects first, then the outer. * assumed" },
  ],
  flange: [
    { title: "Flange · each end capped", text: "Shown apart on all three ends (reducing branches: the small end)*. Each wye end and duct end is capped by one flange ring (outer shell and liner run out to it*); gasket between. Press Play." },
    { title: "1 · Flanges together", text: "The ends meet flange face to face on the gasket." },
    { title: "2 · Screw the flanges", text: "Screws go through both flanges and the gasket." },
    { title: "Assembled", text: "Same as the other flanges: one flange per end, gasket, screws. * assumed" },
  ],
};

/** R of a branch reducer, by the concentric reducer table (past it, in 4" steps, assumed). */
const WYE_STRAIGHT = 2; // straight past the body before the reducer / end (single wall wye)
const T22 = Math.tan(Math.PI / 8);

type WyeMats = Parameters<typeof buildEnd>[4] & { insul: THREE.Material; insulBody: THREE.Material };

/** Wye leg (radius rr) on the side sd (+1 right, -1 left), from its mitre / centre plane out to tEnd (single wall wyeLeg). */
const wyeT0 = (rr: number, phi: number) => {
  const cp = Math.cos(phi);
  return Math.max((-rr * C45 * cp) / (1 + C45), rr * cp);
};
function wyeLeg(rr: number, tEnd: number, sd: 1 | -1, radial: number, back = false) {
  const rows = 10;
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  for (let i = 0; i <= rows; i++) {
    for (let j = 0; j <= radial; j++) {
      const phi = (j / radial) * Math.PI * 2;
      const t0 = wyeT0(rr, phi);
      const t = t0 + ((tEnd - t0) * i) / rows;
      const cp = Math.cos(phi);
      const sp = Math.sin(phi);
      const nx = -sd * C45 * cp;
      const ny = C45 * cp;
      pos.push(sd * C45 * t + rr * nx, C45 * t + rr * ny, rr * sp);
      nor.push(back ? -nx : nx, back ? -ny : ny, back ? -sp : sp);
      uv.push(j / radial, (11 + tEnd - t) / TEX_LENGTH);
    }
  }
  return gridGeo(pos, nor, uv, rows + 1, radial + 1);
}
/** Wye inlet (radius rr) along y, from yBot up to the two mitres (single wall wyeInlet). */
function wyeInlet(rr: number, yBot: number, radial: number, back = false) {
  const rows = 8;
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  for (let i = 0; i <= rows; i++) {
    for (let j = 0; j <= radial; j++) {
      const th = (j / radial) * Math.PI * 2;
      const x = rr * Math.cos(th);
      const z = rr * Math.sin(th);
      const yTop = -Math.abs(x) * T22;
      const y = yBot + ((yTop - yBot) * i) / rows;
      pos.push(x, y, z);
      nor.push(back ? -Math.cos(th) : Math.cos(th), 0, back ? -Math.sin(th) : Math.sin(th));
      uv.push(j / radial, (y + 40) / TEX_LENGTH);
    }
  }
  return gridGeo(pos, nor, uv, rows + 1, radial + 1);
}

/**
 * The wye: inlet at the bottom, branches up at 45 degrees. Liner (A), insulation and outer shell (A + 2t), each with the
 * same shape; seams on the outer shell. Returns the group and the end frames (+X out): [inlet A, left B, right C].
 */
function buildDwWye(red: boolean, a: number, b: number, c: number, t: number, conn: DwElbowConn, m: WyeMats, liner: THREE.Material) {
  if (!red) {
    b = a;
    c = a;
  }
  const group = new THREE.Group();
  const ri = a / 2;
  const ro = ri + t;
  const radial = Math.min(144, 64 + Math.round((a + 2 * t) * 4));
  const rib = Math.min(0.34, 0.04 + a * 0.012);
  const yBotL = -(ri * T22 + WYE_STRAIGHT);
  // insulation: the outer surface of the insulation, just inside the outer shell
  const rm = ro - drawWall(a + 2 * t) - 0.01;
  const yBotI = yBotL;
  group.add(new THREE.Mesh(wyeInlet(ro, yBotL, radial), m.outer.metal));
  group.add(new THREE.Mesh(wyeInlet(ri, yBotL, radial), liner));
  group.add(new THREE.Mesh(wyeInlet(ri + drawWall(a) + 0.01, yBotI, radial), m.insulBody));
  group.add(new THREE.Mesh(wyeInlet(rm, yBotI, radial, true), m.insulBody));
  const tEndL = ri + WYE_STRAIGHT;
  const kr = ro + rib * 0.35;
  const seamTube = (f: (u: number, v: THREE.Vector3) => THREE.Vector3) => new THREE.Mesh(new THREE.TubeGeometry(new FnCurve(f), radial, rib, 8, false), m.outer.seam);
  group.add(seamTube((u, v) => {
    const phi = -Math.PI / 2 + u * Math.PI;
    return v.set(0, Math.SQRT2 * kr * Math.cos(phi), kr * Math.sin(phi));
  }));
  const off = conn === "flange" ? COLLAR : COLLAR + STICK_OUT;
  const inlet = new THREE.Group();
  inlet.position.set(0, yBotL - off, 0);
  inlet.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, -1, 0));
  buildEnd(inlet, a, t, conn, m);
  group.add(inlet);
  const ends: THREE.Group[] = [inlet];
  const sizes = [a, b, c];
  ([
    [-1, b],
    [1, c],
  ] as const).forEach(([sd, d]) => {
    group.add(new THREE.Mesh(wyeLeg(ro, tEndL, sd, radial), m.outer.metal));
    group.add(new THREE.Mesh(wyeLeg(ri, tEndL, sd, radial), liner));
    group.add(new THREE.Mesh(wyeLeg(ri + drawWall(a) + 0.01, tEndL, sd, radial), m.insulBody));
    group.add(new THREE.Mesh(wyeLeg(rm, tEndL, sd, radial, true), m.insulBody));
    group.add(seamTube((u, v) => {
      const phi = Math.PI / 2 + u * Math.PI;
      const cp = Math.cos(phi);
      const tt = (-kr * C45 * cp) / (1 + C45);
      return v.set(sd * C45 * (tt - kr * cp), C45 * (tt + kr * cp), kr * Math.sin(phi));
    }));
    const axis = new THREE.Vector3(sd * C45, C45, 0);
    const R = reducerLength(a, d);
    const f = new THREE.Group();
    // reducer (outer and liner, each over the same R) from A down to d, then the end
    if (R > 0) {
      const coneAt = (r0: number, r1: number, mat: THREE.Material, back = false) => {
        const rows = 8;
        const pos: number[] = [];
        const nor: number[] = [];
        const uv: number[] = [];
        const dr = (r1 - r0) / R;
        for (let i = 0; i <= rows; i++) {
          const x = -off - R + (R * i) / rows;
          const rad = r0 + (r1 - r0) * (i / rows);
          for (let j = 0; j <= radial; j++) {
            const phi = (j / radial) * Math.PI * 2;
            const cy = Math.cos(phi);
            const sz = Math.sin(phi);
            pos.push(x, rad * cy, rad * sz);
            const n = new THREE.Vector3(-dr, cy, sz).normalize();
            nor.push(back ? -n.x : n.x, back ? -n.y : n.y, back ? -n.z : n.z);
            uv.push(j / radial, (x + 40) / TEX_LENGTH);
          }
        }
        return new THREE.Mesh(gridGeo(pos, nor, uv, rows + 1, radial + 1), mat);
      };
      f.add(coneAt(ro, d / 2 + t, m.outer.metal));
      f.add(coneAt(ri, d / 2, liner));
      const tor = new THREE.TorusGeometry(ro + rib * 0.2, rib * 0.8, 8, radial);
      tor.rotateY(Math.PI / 2);
      tor.translate(-off - R, 0, 0);
      f.add(new THREE.Mesh(tor, m.outer.seam));
    }
    buildEnd(f, d, t, conn, m);
    f.position.copy(axis).multiplyScalar(tEndL + R + off);
    f.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), axis);
    group.add(f);
    ends.push(f);
  });
  return { group, ends, sizes };
}

export default function DoubleWallWye3D({
  onClose,
  initialType = "dy45",
  initialIns = 1,
  initialConn = "slip",
}: {
  onClose: () => void;
  initialType?: DwWyeType;
  initialIns?: DwIns;
  initialConn?: DwElbowConn;
}) {
  const host = useRef<HTMLDivElement>(null);
  const caption = useRef<HTMLDivElement>(null);
  const api = useRef<{
    set: (a: number, b: number, c2: number, t: DwIns, kind: DwWyeType, c: DwElbowConn) => void;
    setTopInset: (px: number) => void;
    reset: () => void;
    play: () => void;
  } | null>(null);
  const [play, setPlay] = useState<PlayState>("idle");
  const [kind, setKind] = useState<DwWyeType>(initialType);
  const [A, setA] = useState(12);
  const [wantB, setWantB] = useState(10);
  const [wantC, setWantC] = useState(8);
  const [ins, setIns] = useState<DwIns>(initialIns);
  const [connection, setConnection] = useState<DwElbowConn>(initialConn);
  const [step, setStep] = useState(0);
  const [failed, setFailed] = useState(false);
  const [hint, setHint] = useState(true);
  const spec = DW_WYE[kind];

  // A: any stock size with a smaller one under it; B: the stock sizes under A.
  const stock: readonly number[] = STOCK_DIAMETERS;
  const majors = stock;
  const near = (list: number[], want: number) => (list.includes(want) ? want : list.reduce((best, d) => (Math.abs(d - want) < Math.abs(best - want) ? d : best), list[0]));
  // DRY45 branches: any stock size up to A.
  const bList = stock.filter((d) => d <= A);
  const B = spec.red ? near(bList, wantB) : A;
  const C = spec.red ? near(bList, wantC) : A;
  const RB = reducerLength(A, B);
  const RC = reducerLength(A, C);
  const past = A - Math.min(B, C) > CR_TABLE_MAX;
  const gauge = dwFittingGauge(A);

  useEffect(() => setKind(initialType), [initialType]);
  useEffect(() => setIns(initialIns), [initialIns]);
  useEffect(() => setConnection(initialConn), [initialConn]);
  useEffect(() => {
    if (location.hash.startsWith(DW_WYE_3D_HASH)) history.replaceState(history.state, "", location.pathname + location.search + dwWyeHash(kind, ins, connection));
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
    const mats: WyeMats = { outer: { metal: metalE, inside: insideE, seam: seamE }, collar: { metal: collarE, inside: insideE, seam: seamE }, insulCut, flange: couplingMat, insul, insulBody: insul };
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
    const view = new THREE.Vector3(0.12, 0.12, 1);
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

    let cur = { a: 12, b: 10, c2: 8, t: 1 as DwIns, kind: "dy45" as DwWyeType, c: "slip" as DwElbowConn };
    const build = () => {
      if (model) {
        scene.remove(model);
        disposeGroup(model);
      }
      const { a, b, c2, t, kind: k, c } = cur;
      spangleE.repeat.set(Math.max(2, Math.round((Math.PI * (a + 2 * t)) / 10)), TEX_LENGTH / 10);
      const r = buildDwWye(DW_WYE[k].red, a, b, c2, t, c, mats, linerE);
      steps = [];
      bases = new Map();
      allScrews = [];
      const pause: Step = { ms: STEP_PAUSE_MS, cap: -1 };
      const move = (obj: THREE.Object3D, delta: number) => {
        if (!bases.has(obj)) bases.set(obj, obj.position.x);
        return { obj, delta };
      };
      // The connection goes on all three ends at once (as the single wall wye), each at its own size.
      r.ends.forEach((f, i) => {
        const dc = r.sizes[i];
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
          allScrews.push(...innerS.items, ...outerS.items);
          if (i === 0)
            steps = [
              { ms: 2000, cap: 1, moves: [] },
              { ...pause, cap: 2 },
              { ms: 2200, cap: 2, screws: [] },
              { ...pause, cap: 3 },
              { ms: 1800, cap: 3, moves: [] },
              { ...pause, cap: 4 },
              { ms: 2200, cap: 4, screws: [] },
            ];
          steps[0].moves!.push(move(D, stopI - gap));
          steps[2].screws!.push(...innerS.items);
          steps[4].moves!.push(move(dO, -back));
          steps[6].screws!.push(...outerS.items);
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
          allScrews.push(...fS.items);
          if (i === 0)
            steps = [
              { ms: 1900, cap: 1, moves: [] },
              { ...pause, cap: 2 },
              { ms: 2400, cap: 2, screws: [] },
            ];
          steps[0].moves!.push(move(Bg, -S), move(gasket, -S / 2));
          steps[2].screws!.push(...fS.items);
        }
      });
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
        `3D double wall round ${DW_WYE[k].name.toLowerCase()}, solid liner, inlet ${a} inch inside, branches ${b} and ${c2} inch, ${t} inch insulation, ${c === "none" ? "no connection" : c === "slip" ? "slip joint" : "flanged"}. Drag to turn, pinch to zoom.`,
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
      set: (a, b, c2, t, k, c) => {
        if (model && a === cur.a && b === cur.b && c2 === cur.c2 && t === cur.t && k === cur.kind && c === cur.c) return;
        cur = { a, b, c2, t, kind: k, c };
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
    api.current?.set(A, B, C, ins, kind, connection);
  }, [A, B, C, ins, kind, connection]);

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

  const noneText = spec.red
    ? `Solid liner. Inlet A ${A}″ inside at the bottom, left branch B ${B}″ and right branch C ${C}″ at 45°. Outer shell ${A + 2 * ins}″* (+2 × ${ins}″ insulation). R = ${RB}″ (B) / ${RC}″ (C), by the reducer table${past ? ", past 16″ in 4″ steps*" : ""}. 2″ outer collars, the inner collar 2″ past each.`
    : `Solid liner. Inlet A ${A}″ inside at the bottom, two branches A at 45°. Outer shell ${A + 2 * ins}″* (+2 × ${ins}″ insulation). 2″ outer collars, the inner collar 2″ past each.`;
  const info = connection === "none" ? { title: spec.name, text: noneText } : STEPS[connection][step];
  const radio = "btn-raised btn-raised-sm h-10 rounded-[0.65rem] font-display text-lg leading-none short:h-8";
  const label = "text-[11px] font-medium tracking-wide text-muted uppercase";

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-gradient-to-b from-[#eef2f6] to-[#bcc7d3]" role="dialog" aria-modal="true" aria-label="3D model: double wall round wyes">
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
        <div className={`grid ${spec.red ? "grid-cols-4" : "grid-cols-2"} gap-1.5`} role="radiogroup" aria-label="Wye type">
          <span className={`${label} ${spec.red ? "col-span-4" : "col-span-2"} -mb-1`}>Wye · {spec.short}</span>
          {DW_WYE_TYPES.map((k) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={kind === k}
              aria-label={DW_WYE[k].name}
              onClick={() => setKind(k)}
              className="btn-raised btn-raised-sm col-span-1 flex h-12 min-w-0 flex-col items-center justify-center gap-0.5 rounded-[0.65rem] px-1 font-display text-lg leading-none short:h-9"
            >
              {DW_WYE[k].code}
              <span className="font-sans text-[10px] leading-none font-medium tracking-wider uppercase opacity-75">{DW_WYE[k].short}</span>
            </button>
          ))}
          {spec.red && (
            <>
              <label className="flex min-w-0 flex-col">
                <select value={B} onChange={(e) => setWantB(Number(e.target.value))} aria-label="Size B · left branch" className="btn-raised btn-raised-sm h-12 min-w-0 rounded-[0.65rem] px-1 font-display text-lg short:h-9">
                  {bList.map((d) => (
                    <option key={d} value={d}>
                      B {d}&Prime;
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex min-w-0 flex-col">
                <select value={C} onChange={(e) => setWantC(Number(e.target.value))} aria-label="Size C · right branch" className="btn-raised btn-raised-sm h-12 min-w-0 rounded-[0.65rem] px-1 font-display text-lg short:h-9">
                  {bList.map((d) => (
                    <option key={d} value={d}>
                      C {d}&Prime;
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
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
            <b className="font-semibold">{spec.red ? `A ${A}″ · B ${B}″ · C ${C}″ · R ${RB}″ / ${RC}″${past ? "*" : ""}` : `A ${A}″ · all ends A`}</b>
          </p>
          <p className="truncate">{spec.red ? `OD ${A + 2 * ins}″ → ${B + 2 * ins}″ / ${C + 2 * ins}″*` : `OD ${A + 2 * ins}″*`}</p>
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
