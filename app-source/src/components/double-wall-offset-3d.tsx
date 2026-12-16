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
import { COLLAR, CRIMP_TAPER, CRIMP_X, crimpScrews, FnCurve, gridGeo, TEX_LENGTH } from "@/components/gored-elbow-3d";
import { DW_INS, DW_OS_3D_HASH, DW_OS_TYPES, dwOsHash, type DwElbowConn, type DwIns, type DwOsType } from "@/lib/route";
import { dwFittingGauge, STOCK_DIAMETERS } from "@/lib/sheets";

/*
 * Interactive 3D model of the double wall round offset and square to round transition (Double Wall Fittings > Round,
 * Brent's sheet printed page 16): DOS offset and DSQ2RD square to round. One model with a type picker. The single wall
 * round builds (gored-elbow-3d.tsx: buildOffset, two straight pieces and an angled middle on mitres, L = A x 2; buildSq2rd,
 * the faceted fan from the rectangle to the round end) drawn twice, as the double wall fittings: the inner liner at the
 * inside sizes and the outer shell at the sizes + 2 x insulation (1", 2" or 3"), both solid galvanized metal (Brent's
 * rule), the insulation between (seen at the open ends). Exterior only, no cutaway; solid liner only. Round ends are the
 * double wall fittings' end (buildEnd): a 2" outer collar, the inner collar 2" past it.
 * DSQ2RD: L from the single wall sheet's table on (the larger of H or W) - A (the DW sheet prints the table header with
 * no rows): 3-8" -> 12, 9-14 -> 18, 15-26 -> 24, 27+ -> 36 (under 3", 12, assumed). The rectangular end (assumed): the
 * liner H x W and the outer shell (H + 2t) x (W + 2t) both run out as a plain straight 2" rectangular collar, open, the
 * insulation showing between them at the face, as the single wall SQ2RD's plain rectangular collar; no connection on it.
 * Connection (None / Slip Joint / Flange): DOS on both ends, DSQ2RD on the round end only (as the single wall model).
 * Assumed (flagged * in the UI): sizes are inside (liner) sizes; outer = + 2 x insulation; OFFSET 1" up to A; DSQ2RD
 * A up to the smaller of H and W; gauges by A (DOS) and by the larger of H and W (DSQ2RD), as the single wall model.
 */

type PlayState = "idle" | "playing" | "paused" | "done";
type ScrewItem = NonNullable<BuiltConnection["screws"]>["items"][number];

export const DW_OS: Record<DwOsType, { code: string; name: string; short: string; sq: boolean }> = {
  dos: { code: "DOS", name: "DW Offset (DOS)", short: "Offset", sq: false },
  dsq2rd: { code: "DSQ2RD", name: "DW Square to Round (DSQ2RD)", short: "Sq → round", sq: true },
};
const CONN_LABEL: Record<DwElbowConn, string> = { none: "None", slip: "Slip Joint", flange: "Flange" };

const STEPS: Record<Exclude<DwElbowConn, "none">, { title: string; text: string }[]> = {
  slip: [
    { title: "Slip Joint · inner, then outer", text: "Shown apart on the round ends (DOS: both; DSQ2RD: the round A end): each inner collar sticks out 2″ past its outer collar, both crimped. The ducts' outer shells* are pulled back. Press Play." },
    { title: "1 · Inner connects", text: "Each duct's inner liner slides over the fitting's crimped inner collar, up to its bead." },
    { title: "2 · Screw the inner", text: "Screws go through the duct liners into the fitting's inner collars." },
    { title: "3 · Outer closes", text: "Each duct's outer shell slides over the fitting's crimped outer collar*, up to its bead." },
    { title: "4 · Screw the outer", text: "Screws go through the outer shells into the fitting's outer collars." },
    { title: "Assembled", text: "Same as the other double wall slip joints: the inner connects first, then the outer. * assumed" },
  ],
  flange: [
    { title: "Flange · each end capped", text: "Shown apart on the round ends (DOS: both; DSQ2RD: the round A end). Each fitting end and duct end is capped by one flange ring (outer shell and liner run out to it*); gasket between. Press Play." },
    { title: "1 · Flanges together", text: "The ends meet flange face to face on the gasket." },
    { title: "2 · Screw the flanges", text: "Screws go through both flanges and the gasket." },
    { title: "Assembled", text: "Same as the other flanges: one flange per end, gasket, screws. * assumed" },
  ],
};

/** Rectangular end sizes for DSQ2RD (as the single wall SQ2RD: 4" to 48" in 2" steps). */
const RECT_SIZES = Array.from({ length: 23 }, (_, i) => 4 + i * 2);
/** DSQ2RD length by the single wall sheet's table on (the larger of H or W) - A; under 3" (not on it) 12, assumed. */
export function sq2rdL(diff: number) {
  return { L: diff <= 8 ? 12 : diff <= 14 ? 18 : diff <= 26 ? 24 : 36, assumed: diff < 3 };
}

type OsMats = Parameters<typeof buildEnd>[4] & { insul: THREE.Material };

/** Offset tube (single wall buildOffset's surfaces) at radius rr: straight from x = 0, angled middle, straight to x = L. */
function offsetSurfaces(rr: number, a: number, offset: number, radial: number) {
  const L = 2 * a;
  const s = a / 2;
  const X = new THREE.Vector3(1, 0, 0);
  const p1 = new THREE.Vector3(s, 0, 0);
  const p2 = new THREE.Vector3(L - s, offset, 0);
  const lm = p1.distanceTo(p2);
  const m = p2.clone().sub(p1).normalize();
  const u = new THREE.Vector3(-m.y, m.x, 0);
  const n = m.clone().add(X).normalize();
  const cutX = (r: number, cp: number) => (-n.y * r * cp) / n.x;
  const cutT = (r: number, cp: number) => (-r * cp * n.dot(u)) / n.dot(m);
  const rows = 6;
  const straight = (side: 0 | 1) => {
    const pos: number[] = [];
    const nor: number[] = [];
    const uv: number[] = [];
    for (let i = 0; i <= rows; i++) {
      for (let j = 0; j <= radial; j++) {
        const phi = (j / radial) * Math.PI * 2;
        const cp = Math.cos(phi);
        const sp = Math.sin(phi);
        const xa = side === 0 ? 0 : L - s + cutX(rr, cp);
        const xb = side === 0 ? s + cutX(rr, cp) : L;
        const x = xa + ((xb - xa) * i) / rows;
        pos.push(x, (side ? offset : 0) + rr * cp, rr * sp);
        nor.push(0, cp, sp);
        uv.push(j / radial, x / TEX_LENGTH);
      }
    }
    return gridGeo(pos, nor, uv, rows + 1, radial + 1);
  };
  const middle = () => {
    const pos: number[] = [];
    const nor: number[] = [];
    const uv: number[] = [];
    for (let i = 0; i <= rows; i++) {
      for (let j = 0; j <= radial; j++) {
        const phi = (j / radial) * Math.PI * 2;
        const cp = Math.cos(phi);
        const sp = Math.sin(phi);
        const t0 = cutT(rr, cp);
        const t = t0 + (lm * i) / rows;
        const nx = u.x * cp;
        const ny = u.y * cp;
        const p = p1.clone().addScaledVector(m, t);
        pos.push(p.x + rr * nx, p.y + rr * ny, rr * sp);
        nor.push(nx, ny, sp);
        uv.push(j / radial, p.x / TEX_LENGTH);
      }
    }
    return gridGeo(pos, nor, uv, rows + 1, radial + 1);
  };
  return { geos: [straight(0), middle(), straight(1)], p1, p2, cutX };
}

/** DOS: outer shell and liner on the same offset path, mitre seams on the shell, a DW end on each side. ends: [left, right]. */
function buildDwOffset(a: number, offset: number, t: number, conn: DwElbowConn, m: OsMats, liner: THREE.Material) {
  const group = new THREE.Group();
  const ri = a / 2;
  const ro = ri + t;
  const OD = a + 2 * t;
  const radial = Math.min(144, 64 + Math.round(OD * 4));
  const rib = Math.min(0.34, 0.04 + OD * 0.012);
  const L = 2 * a;
  const outer = offsetSurfaces(ro, a, offset, radial);
  for (const g of outer.geos) group.add(new THREE.Mesh(g, m.outer.metal));
  for (const g of offsetSurfaces(ri, a, offset, radial).geos) group.add(new THREE.Mesh(g, liner));
  const kr = ro + rib * 0.35;
  for (const c of [outer.p1, outer.p2]) {
    group.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(
          new FnCurve((u, v) => {
            const phi = u * Math.PI * 2;
            const cp = Math.cos(phi);
            return v.set(c.x + outer.cutX(kr, cp), c.y + kr * cp, kr * Math.sin(phi));
          }),
          radial,
          rib,
          8,
          true,
        ),
        m.outer.seam,
      ),
    );
  }
  const off = conn === "flange" ? COLLAR : COLLAR + STICK_OUT;
  const ends: THREE.Group[] = [];
  ([
    [-1, new THREE.Vector3(-off, 0, 0)],
    [1, new THREE.Vector3(L + off, offset, 0)],
  ] as const).forEach(([sd, at]) => {
    const f = new THREE.Group();
    f.position.copy(at);
    f.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(sd, 0, 0));
    buildEnd(f, a, t, conn, m);
    group.add(f);
    ends.push(f);
  });
  return { group, ends, sizes: [a, a] };
}

/** Square-to-round fan (single wall sq2rdGeo): rectangle h x w at x = 0, circle rr at x = L, flat triangles. */
const SQ_FAN = 8;
function sq2rdGeo(h: number, w: number, rr: number, L: number) {
  const N = SQ_FAN * 4;
  const ring = (k: number) => {
    const al = (k / N) * Math.PI * 2;
    return new THREE.Vector3(L, rr * Math.cos(al), rr * Math.sin(al));
  };
  const corners = [new THREE.Vector3(0, h / 2, w / 2), new THREE.Vector3(0, -h / 2, w / 2), new THREE.Vector3(0, -h / 2, -w / 2), new THREE.Vector3(0, h / 2, -w / 2)];
  const tris: THREE.Vector3[][] = [];
  for (let q = 0; q < 4; q++) {
    for (let k = 0; k < SQ_FAN; k++) tris.push([corners[q], ring(q * SQ_FAN + k), ring(q * SQ_FAN + k + 1)]);
    tris.push([corners[q], corners[(q + 1) % 4], ring(((q + 1) * SQ_FAN) % N)]);
  }
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  for (const tr of tris) {
    let [p0, p1, p2] = tr;
    const c = p0.clone().add(p1).add(p2).divideScalar(3);
    let nn = new THREE.Vector3().crossVectors(p1.clone().sub(p0), p2.clone().sub(p0)).normalize();
    if (nn.dot(new THREE.Vector3(0, c.y, c.z)) < 0) {
      [p1, p2] = [p2, p1];
      nn = nn.negate();
    }
    for (const p of [p0, p1, p2]) {
      pos.push(p.x, p.y, p.z);
      nor.push(nn.x, nn.y, nn.z);
      uv.push((Math.atan2(p.z, p.y) / (Math.PI * 2) + 1) % 1, p.x / TEX_LENGTH);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
/** Rectangular tube h x w from x0 to x1, four flat sides, normals out (single wall rectTube). */
function rectTube(h: number, w: number, x0: number, x1: number) {
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const quad = (a: THREE.Vector3, b: THREE.Vector3, nn: THREE.Vector3) => {
    const pts = [a.clone().setX(x0), b.clone().setX(x0), b.clone().setX(x1), a.clone().setX(x0), b.clone().setX(x1), a.clone().setX(x1)];
    const cr = new THREE.Vector3().crossVectors(pts[1].clone().sub(pts[0]), pts[2].clone().sub(pts[0]));
    if (cr.dot(nn) < 0) {
      [pts[1], pts[2]] = [pts[2], pts[1]];
      [pts[4], pts[5]] = [pts[5], pts[4]];
    }
    for (const p of pts) {
      pos.push(p.x, p.y, p.z);
      nor.push(nn.x, nn.y, nn.z);
      uv.push((p.y + p.z) / TEX_LENGTH + 0.5, p.x / TEX_LENGTH);
    }
  };
  const c = (y: number, z: number) => new THREE.Vector3(0, y, z);
  quad(c(h / 2, -w / 2), c(h / 2, w / 2), new THREE.Vector3(0, 1, 0));
  quad(c(-h / 2, -w / 2), c(-h / 2, w / 2), new THREE.Vector3(0, -1, 0));
  quad(c(-h / 2, w / 2), c(h / 2, w / 2), new THREE.Vector3(0, 0, 1));
  quad(c(-h / 2, -w / 2), c(h / 2, -w / 2), new THREE.Vector3(0, 0, -1));
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
/** Flat rectangular ring (outer ho x wo, hole hi x wi) in the YZ plane at x, facing -x. */
function rectRing(ho: number, wo: number, hi: number, wi: number, x: number) {
  const sh = new THREE.Shape([new THREE.Vector2(-wo / 2, -ho / 2), new THREE.Vector2(wo / 2, -ho / 2), new THREE.Vector2(wo / 2, ho / 2), new THREE.Vector2(-wo / 2, ho / 2)]);
  sh.holes.push(new THREE.Path([new THREE.Vector2(-wi / 2, -hi / 2), new THREE.Vector2(-wi / 2, hi / 2), new THREE.Vector2(wi / 2, hi / 2), new THREE.Vector2(wi / 2, -hi / 2)]));
  const g = new THREE.ShapeGeometry(sh);
  g.rotateY(-Math.PI / 2);
  g.translate(x, 0, 0);
  return g;
}

/**
 * DSQ2RD along x: the open rectangular end's plain 2" collar (liner h x w, shell (h + 2t) x (w + 2t), insulation face
 * between) from x = -2 to 0, the faceted transition over L (shell and liner), then the round A's DW end. ends: [round].
 */
function buildDwSq2rd(h: number, w: number, a: number, L: number, t: number, conn: DwElbowConn, m: OsMats, liner: THREE.Material) {
  const group = new THREE.Group();
  const ri = a / 2;
  const ro = ri + t;
  const OD = a + 2 * t;
  const radial = Math.min(144, 64 + Math.round(OD * 4));
  const ho = h + 2 * t;
  const wo = w + 2 * t;
  const big = Math.max(ho, wo);
  const wall = drawWall(big);
  const ribA = Math.min(0.34, 0.04 + OD * 0.012);
  const rib = Math.min(0.34, 0.04 + big * 0.012);
  group.add(new THREE.Mesh(sq2rdGeo(ho, wo, ro, L), m.outer.metal));
  group.add(new THREE.Mesh(sq2rdGeo(h, w, ri, L), liner));
  group.add(new THREE.Mesh(rectTube(ho, wo, -COLLAR, 0), m.outer.metal));
  group.add(new THREE.Mesh(rectTube(h, w, -COLLAR, 0), liner));
  // the open rectangular face: shell and liner cut edges (metal) and the insulation between them
  group.add(new THREE.Mesh(rectRing(ho, wo, ho - 2 * wall, wo - 2 * wall, -COLLAR - 0.002), m.outer.metal));
  group.add(new THREE.Mesh(rectRing(h + 2 * wall, w + 2 * wall, h, w, -COLLAR - 0.002), m.outer.metal));
  group.add(new THREE.Mesh(rectRing(ho - 2 * wall, wo - 2 * wall, h + 2 * wall, w + 2 * wall, -COLLAR + 0.03), m.insulCut));
  // seam where the transition meets the rectangular collar, a little proud of the shell
  const k = rib * 0.35;
  const hh = ho / 2 + k;
  const ww = wo / 2 + k;
  const per = 2 * (hh + ww);
  group.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(
        new FnCurve((u, v) => {
          let d = (u % 1) * per * 2;
          if (d < 2 * ww) return v.set(0, hh, -ww + d);
          d -= 2 * ww;
          if (d < 2 * hh) return v.set(0, hh - d, ww);
          d -= 2 * hh;
          if (d < 2 * ww) return v.set(0, -hh, ww - d);
          d -= 2 * ww;
          return v.set(0, -hh + d, -ww);
        }),
        256,
        rib * 0.8,
        6,
        true,
      ),
      m.outer.seam,
    ),
  );
  const tor = new THREE.TorusGeometry(ro + ribA * 0.2, ribA * 0.8, 8, radial);
  tor.rotateY(Math.PI / 2);
  tor.translate(L, 0, 0);
  group.add(new THREE.Mesh(tor, m.outer.seam));
  const off = conn === "flange" ? COLLAR : COLLAR + STICK_OUT;
  const f = new THREE.Group();
  f.position.set(L + off, 0, 0);
  buildEnd(f, a, t, conn, m);
  group.add(f);
  return { group, ends: [f], sizes: [a] };
}

export default function DoubleWallOffset3D({
  onClose,
  initialType = "dos",
  initialIns = 1,
  initialConn = "slip",
}: {
  onClose: () => void;
  initialType?: DwOsType;
  initialIns?: DwIns;
  initialConn?: DwElbowConn;
}) {
  const host = useRef<HTMLDivElement>(null);
  const caption = useRef<HTMLDivElement>(null);
  const api = useRef<{
    set: (a: number, b: number, c2: number, t: DwIns, kind: DwOsType, c: DwElbowConn) => void;
    setTopInset: (px: number) => void;
    reset: () => void;
    play: () => void;
  } | null>(null);
  const [play, setPlay] = useState<PlayState>("idle");
  const [kind, setKind] = useState<DwOsType>(initialType);
  const [A, setA] = useState(12);
  const [wantOff, setWantOff] = useState(6);
  const [H, setH] = useState(12);
  const [Wd, setW] = useState(20);
  const [ins, setIns] = useState<DwIns>(initialIns);
  const [connection, setConnection] = useState<DwElbowConn>(initialConn);
  const [step, setStep] = useState(0);
  const [failed, setFailed] = useState(false);
  const [hint, setHint] = useState(true);
  const spec = DW_OS[kind];

  const stock: readonly number[] = STOCK_DIAMETERS;
  const near = (list: readonly number[], want: number) => (list.includes(want) ? want : list.reduce((best, d) => (Math.abs(d - want) < Math.abs(best - want) ? d : best), list[0]));
  // DOS: A any stock size, the offset 1" up to A. DSQ2RD: the round A up to the smaller of H and W.
  const aList = spec.sq ? stock.filter((d) => d <= Math.min(H, Wd)) : stock;
  const Aeff = near(aList.length ? aList : [stock[0]], A);
  const offList = Array.from({ length: Aeff }, (_, i) => i + 1);
  const OFF = near(offList, wantOff);
  const diff = Math.max(H, Wd) - Aeff;
  const sq = sq2rdL(diff);
  const L = spec.sq ? sq.L : 2 * Aeff;
  const gauge = dwFittingGauge(spec.sq ? Math.max(H, Wd) : Aeff);

  useEffect(() => setKind(initialType), [initialType]);
  useEffect(() => setIns(initialIns), [initialIns]);
  useEffect(() => setConnection(initialConn), [initialConn]);
  useEffect(() => {
    if (location.hash.startsWith(DW_OS_3D_HASH)) history.replaceState(history.state, "", location.pathname + location.search + dwOsHash(kind, ins, connection));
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
    const mats: OsMats = { outer: { metal: metalE, inside: insideE, seam: seamE }, collar: { metal: collarE, inside: insideE, seam: seamE }, insulCut, flange: couplingMat, insul };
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
    const view = new THREE.Vector3(-0.32, 0.26, 1); // a little from the left: the DSQ2RD rectangular end face shows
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

    let cur = { a: 12, b: 6, c2: 0, t: 1 as DwIns, kind: "dos" as DwOsType, c: "slip" as DwElbowConn };
    const build = () => {
      if (model) {
        scene.remove(model);
        disposeGroup(model);
      }
      const { a, b, c2, t, kind: k, c } = cur;
      spangleE.repeat.set(Math.max(2, Math.round((Math.PI * (a + 2 * t)) / 10)), TEX_LENGTH / 10);
      const r = DW_OS[k].sq ? buildDwSq2rd(b, c2, a, sq2rdL(Math.max(b, c2) - a).L, t, c, mats, linerE) : buildDwOffset(a, b, t, c, mats, linerE);
      steps = [];
      bases = new Map();
      allScrews = [];
      const pause: Step = { ms: STEP_PAUSE_MS, cap: -1 };
      const move = (obj: THREE.Object3D, delta: number) => {
        if (!bases.has(obj)) bases.set(obj, obj.position.x);
        return { obj, delta };
      };
      // The connection goes on every round end at once (DOS both, DSQ2RD the round A), as the single wall model.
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
        `3D double wall round ${DW_OS[k].name.toLowerCase()}, solid liner, ${DW_OS[k].sq ? `rectangular ${b} by ${c2} inch to round ${a} inch` : `${a} inch inside, offset ${b} inch`}, ${t} inch insulation, ${c === "none" ? "no connection" : c === "slip" ? "slip joint" : "flanged"}. Drag to turn, pinch to zoom.`,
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
    api.current?.set(Aeff, spec.sq ? H : OFF, spec.sq ? Wd : 0, ins, kind, connection);
  }, [Aeff, OFF, H, Wd, spec.sq, ins, kind, connection]);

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

  const noneText = spec.sq
    ? `Solid liner. Rectangular ${H}″ × ${Wd}″ inside (open 2″ end*, insulation showing between liner and shell) to round A ${Aeff}″ with its 2″ end. L = ${L}″ (largest of H or W − A = ${diff}″${sq.assumed ? ", under the table*" : ""}; single wall table*). Outer shell + 2 × ${ins}″ insulation*.`
    : `Solid liner. Round A ${Aeff}″ inside both ends, offset ${OFF}″. L = A × 2 = ${L}″ between the 2″ ends. Outer shell ${Aeff + 2 * ins}″* (+2 × ${ins}″ insulation). 2″ outer collars, the inner collar 2″ past each.`;
  const info = connection === "none" ? { title: spec.name, text: noneText } : STEPS[connection][step];
  const radio = "btn-raised btn-raised-sm h-10 rounded-[0.65rem] font-display text-lg leading-none short:h-8";
  const label = "text-[11px] font-medium tracking-wide text-muted uppercase";

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-gradient-to-b from-[#eef2f6] to-[#bcc7d3]" role="dialog" aria-modal="true" aria-label="3D model: double wall round offset and square to round">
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
        <div className={`grid ${spec.sq ? "grid-cols-4" : "grid-cols-3"} gap-1.5`} role="radiogroup" aria-label="Offset or transition type">
          <span className={`${label} ${spec.sq ? "col-span-4" : "col-span-3"} -mb-1`}>Type · {spec.short}</span>
          {DW_OS_TYPES.map((k) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={kind === k}
              aria-label={DW_OS[k].name}
              onClick={() => setKind(k)}
              className="btn-raised btn-raised-sm col-span-1 flex h-12 min-w-0 flex-col items-center justify-center gap-0.5 rounded-[0.65rem] px-1 font-display text-lg leading-none short:h-9"
            >
              {DW_OS[k].code}
              <span className="font-sans text-[10px] leading-none font-medium tracking-wider uppercase opacity-75">{DW_OS[k].short}</span>
            </button>
          ))}
          {spec.sq ? (
            <>
              <label className="flex min-w-0 flex-col">
                <select value={H} onChange={(e) => setH(Number(e.target.value))} aria-label="Size H · rectangular end height (inside)" className="btn-raised btn-raised-sm h-12 min-w-0 rounded-[0.65rem] px-1 font-display text-lg short:h-9">
                  {RECT_SIZES.map((d) => (
                    <option key={d} value={d}>
                      H {d}&Prime;
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex min-w-0 flex-col">
                <select value={Wd} onChange={(e) => setW(Number(e.target.value))} aria-label="Size W · rectangular end width (inside)" className="btn-raised btn-raised-sm h-12 min-w-0 rounded-[0.65rem] px-1 font-display text-lg short:h-9">
                  {RECT_SIZES.map((d) => (
                    <option key={d} value={d}>
                      W {d}&Prime;
                    </option>
                  ))}
                </select>
              </label>
            </>
          ) : (
            <label className="flex min-w-0 flex-col">
              <select value={OFF} onChange={(e) => setWantOff(Number(e.target.value))} aria-label="Offset" className="btn-raised btn-raised-sm h-12 min-w-0 rounded-[0.65rem] px-1 font-display text-lg short:h-9">
                {offList.map((d) => (
                  <option key={d} value={d}>
                    Off {d}&Prime;
                  </option>
                ))}
              </select>
            </label>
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
          <select value={Aeff} onChange={(e) => setA(Number(e.target.value))} aria-label="Size A · large end (inside diameter)" className="btn-raised btn-raised-sm mt-1 h-10 rounded-[0.65rem] px-2 font-display text-lg">
            {aList.map((d) => (
              <option key={d} value={d}>
                {d}&Prime; ID
              </option>
            ))}
          </select>
        </label>
        <div className="min-w-0 flex-1 text-[11px] leading-snug whitespace-nowrap text-ink" data-testid="dw-readout">
          <p className="truncate">
            <b className="font-semibold">{spec.sq ? `${H}×${Wd}″ → A ${Aeff}″ · L ${L}″${sq.assumed ? "*" : ""}` : `A ${Aeff}″ · offset ${OFF}″ · L ${L}″`}</b>
          </p>
          <p className="truncate">{spec.sq ? `OD ${H + 2 * ins}×${Wd + 2 * ins}″ → ${Aeff + 2 * ins}″*` : `OD ${Aeff + 2 * ins}″*`}</p>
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
