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
  ovalKit,
  TEX_LENGTH,
  type Kit,
  type Mats,
  type OvalSz,
} from "@/components/oval-elbow-3d";
import { DW_INS, DW_OMITER_3D_HASH, OVAL_BENDS, dwOmiterHash, type DwElbowConn, type DwIns, type OvalBend } from "@/lib/route";
import { OVAL_MAJORS, ovalMinorsFor, ovalSize } from "@/lib/oval-sizes";
import { dwFittingGauge } from "@/lib/sheets";

/*
 * Interactive 3D model of the double wall oval mitered elbows (Double Wall Fittings > Oval, Brent's sheet "DOUBLE WALL
 * OVAL · Mitered Elbows", printed page 5): 02PV90 H (hard bend) and 02PV90 E (easy bend), 90° 2-piece mitered elbow
 * with vanes, flat oval, 2" ends, 4" throat tangent. One model with a Hard Bend / Easy Bend toggle.
 * The single wall oval mitered elbow's build (oval-elbow-3d.tsx, buildOvalMiter: two straight legs meeting on the sharp
 * 45° cut, the seam along it, turning vanes) drawn twice, as the double wall oval elbows: the inner liner at the inside
 * size A x a and the outer shell at (A + 2 x insulation) x (a + 2 x insulation), both solid galvanized metal (Brent's
 * rule), with the insulation between (1", 2" or 3"), seen at the open ends. Exterior only, no cutaway, no perforated
 * option; solid liner only.
 * Hard bend: A x a, A (major) in the plane of the bend. Easy bend: a x A, a (minor) in the plane of the bend.
 * The legs end where the outer collar starts, as the double wall round mitered elbows: the outer collar ends 4" past
 * the other leg's outer wall. Each end: a 2" outer collar, the inner collar 2" past it.
 * Connection (None / Slip Joint / Flange) on the bottom end, joined to a 12" piece of double wall oval duct, as the
 * double wall oval elbows.
 * Assumed (flagged * in the UI): A x a is the inside (liner) size and outer = +2 x insulation on both axes; the hard /
 * easy reading as the single wall oval mitered elbows; the 4" throat tangent measured on the outer shell (as the double
 * wall round mitered elbows) with the liner carried on to its inner collar; the turning vane count by the single wall
 * oval 02PV90 table (round MEV90 table + one vane under 8"), vane radius and spacing as the single wall oval mitered
 * elbow; default size 25 x 16; the sizes are the single wall oval chart's; gauges by the chart's spiral diameter from
 * the double wall fittings table (+2" W.G., liner and shell); both collars crimped for the slip joint; at a flange the
 * liner runs flush to the flange (no 2" stick-out).
 */

const STICK_OUT = 2; // inner collar past the outer collar (Brent)
const SLIDE_PAUSE = STEP_PAUSE_MS;
type PlayState = "idle" | "playing" | "paused" | "done";
type ScrewItem = NonNullable<BuiltConnection["screws"]>["items"][number];

const miterCode = (hard: boolean) => "02PV90 " + (hard ? "H" : "E");
const CONN_LABEL: Record<DwElbowConn, string> = { none: "None", slip: "Slip Joint", flange: "Flange" };

/** Play captions (0 = shown apart, before Play; then one per step; the last when assembled). * = assumed. */
const STEPS: Record<Exclude<DwElbowConn, "none">, { title: string; text: string }[]> = {
  slip: [
    { title: "Slip Joint · inner, then outer", text: "Shown apart on the bottom end: the elbow's inner collar sticks out 2″ past its outer collar, both crimped. The duct's outer shell* is pulled back. Press Play." },
    { title: "1 · Inner connects", text: "The duct's inner liner slides over the elbow's crimped inner collar, up to its bead." },
    { title: "2 · Screw the inner", text: "Screws go through the duct liner into the elbow's inner collar." },
    { title: "3 · Outer closes", text: "The duct's outer shell slides over the elbow's crimped outer collar*, up to its bead." },
    { title: "4 · Screw the outer", text: "Screws go through the outer shell into the elbow's outer collar." },
    { title: "Assembled", text: "Same as the other double wall slip joints: the inner connects first, then the outer. * assumed" },
  ],
  flange: [
    { title: "Flange · each end capped", text: "Shown apart on the bottom end. The elbow end and the duct end are each capped by one flange ring (outer shell and liner run out to it*); gasket between. Press Play." },
    { title: "1 · Flanges together", text: "The ends meet flange face to face on the gasket." },
    { title: "2 · Screw the flanges", text: "Screws go through both flanges and the gasket." },
    { title: "Assembled", text: "Same as the other flanges: one flange per end, gasket, screws. * assumed" },
  ],
};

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

const B = new THREE.Vector3(0, 0, 1);
/**
 * Profile point in the bend's frame: q = offset toward the outside of the bend (in the bend plane), w = along B.
 * Hard bend: the major axis lies in the bend plane (q = z, w = -y); easy bend: the minor axis does (q = y, w = z).
 */
function profile(kit: Kit, hard: boolean, u: number, rho: number) {
  const [y, z, ny, nz] = kit.point(u, rho, kit.R0);
  return hard ? { q: z, w: -y, nq: nz, nw: -ny } : { q: y, w: z, nq: ny, nw: nz };
}

// ---- Mitered elbow with vanes (02PV90 H / E, oval fittings sheet 2). ----
/** Each leg runs MITER_LEG past the other leg's wall (the throat corner), its 2" collar included (sheet's 4"). */
const MITER_LEG = 4;
/**
 * Turning vanes by the size in the bend plane (A for hard, α for easy): the round MEV90 table (sheet), plus one vane
 * under 8" (assumed: the oval sheet draws every 02PV90 with vanes, the round table starts at 8").
 */
const VANE_TABLE = [
  { from: 0, to: 7, n: 1 },
  { from: 8, to: 9, n: 2 },
  { from: 10, to: 14, n: 3 },
  { from: 15, to: 19, n: 4 },
  { from: 20, to: 999, n: 5 },
] as const;
function ovalVanes(p: number) {
  const row = VANE_TABLE.find((v) => p >= v.from && p <= v.to) ?? VANE_TABLE[VANE_TABLE.length - 1];
  return { n: row.n, range: row.from === 0 ? `under 8″` : row.to >= 999 ? `${row.from}″ and up` : `${row.from}″–${row.to}″` };
}

/** Half the in-plane size of the section (q runs -h..h) and the out-of-plane half height at q, for end radius rho. */
export function sectionHalf(kit: Kit, hard: boolean, rho: number) {
  const F2 = kit.F / 2;
  const h = hard ? F2 + rho : rho;
  const w = (q: number) => {
    const a = Math.abs(q);
    if (a >= h) return 0;
    return hard ? (a <= F2 ? rho : Math.sqrt(Math.max(0, rho * rho - (a - F2) * (a - F2)))) : F2 + Math.sqrt(Math.max(0, rho * rho - a * a));
  };
  return { h, w };
}

/** Grid (rows x cols, row-major) with the given normals; triangles wound to face along them. */
function orientedGrid(pos: number[], nor: number[], uv: number[], rows: number, cols: number) {
  const idx: number[] = [];
  for (let i = 0; i < rows - 1; i++) {
    for (let j = 0; j < cols - 1; j++) {
      const a = i * cols + j;
      const b = a + cols;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const v = (k: number) => new THREE.Vector3(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]);
  let dot = 0;
  for (let t = 0; t < idx.length; t += 3) {
    const p0 = v(idx[t]);
    const n = new THREE.Vector3().crossVectors(v(idx[t + 1]).sub(p0), v(idx[t + 2]).sub(p0));
    dot += n.x * nor[idx[t] * 3] + n.y * nor[idx[t] * 3 + 1] + n.z * nor[idx[t] * 3 + 2];
  }
  if (dot < 0) for (let t = 0; t < idx.length; t += 3) [idx[t + 1], idx[t + 2]] = [idx[t + 2], idx[t + 1]];
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/**
 * Miter frame (bend plane XY, B = Z): leg 0 comes up along +Y (centreline x = 0), leg 1 leaves along +X (centreline
 * y = 0). In-plane offset q: leg 0 at x = q, leg 1 at y = -q (q > 0 is the throat side). The cut is the line y = -x,
 * from the heel (-h, h) to the throat corner (h, -h). Points on the leg surface at section point u, along-leg s.
 */
function miterLegGeo(kit: Kit, hard: boolean, leg: 0 | 1, rho: number, end: number, S: number) {
  const rows = 3;
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j <= S; j++) {
      const { q, w, nq, nw } = profile(kit, hard, j / S, rho);
      // leg 0 runs from y = end (< 0) up to the cut y = -q; leg 1 from the cut x = q out to x = end (> 0)
      const s0 = leg === 0 ? end : q;
      const s1 = leg === 0 ? -q : end;
      const s = s0 + ((s1 - s0) * i) / (rows - 1);
      if (leg === 0) {
        pos.push(q, s, w);
        nor.push(nq, 0, nw);
        uv.push(j / S, s / TEX_LENGTH);
      } else {
        pos.push(s, -q, w);
        nor.push(0, -nq, nw);
        uv.push(j / S, (s + 37) / TEX_LENGTH);
      }
    }
  }
  return orientedGrid(pos, nor, uv, rows, S + 1);
}

/** The seam along the cut: the stretched oval where the two pieces meet. */
class MiterCut extends THREE.Curve<THREE.Vector3> {
  constructor(
    private kit: Kit,
    private hard: boolean,
    private rho: number,
  ) {
    super();
  }
  getPoint(u: number, target = new THREE.Vector3()) {
    const { q, w } = profile(this.kit, this.hard, u, this.rho);
    return target.set(q, -q, w);
  }
}

/**
 * Turning vanes along the cut, same style as the round MEV90's: n quarter-arc blades, each with its middle on the cut,
 * leading edge along the incoming flow (+Y) and trailing edge along the outgoing flow (+X), at even steps from heel to
 * throat; each spans the duct's full height out of the bend plane (out to the oval wall at that point).
 */
function buildMiterVanes(kit: Kit, hard: boolean, n: number, mat: THREE.Material, edge: THREE.Material) {
  const g = new THREE.Group();
  const rin = kit.R0 - kit.wall - 0.02;
  const { h, w } = sectionHalf(kit, hard, rin);
  const step = (2 * h) / (n + 1);
  const a = step * 1.05;
  const H = Math.SQRT1_2;
  // which leg a point is in (below the cut: leg 0, offset x; above: leg 1, offset -y)
  const half = (x: number, y: number) => w(y < -x ? x : -y);
  const us = 24;
  for (let k = 0; k < n; k++) {
    const m = -h + step * (k + 1);
    const cx = m + a * H;
    const cy = -m - a * H;
    const arc: [number, number][] = [];
    for (let i = 0; i <= us; i++) {
      const th = (i / us) * (Math.PI / 2);
      arc.push([cx - a * Math.cos(th), cy + a * Math.sin(th)]);
    }
    vaneBlade(g, arc, half, Math.max(0.05, kit.eqD * 0.007), mat, edge);
  }
  return g;
}

/** One vane blade (as the round MEV90's): the arc swept across the duct, out to the wall each side, edged in a dark tube. */
function vaneBlade(g: THREE.Group, arc: [number, number][], half: (x: number, y: number) => number, edgeR: number, mat: THREE.Material, edge: THREE.Material) {
  const us = arc.length - 1;
  const vs = 10;
  const pos: number[] = [];
  const idx: number[] = [];
  for (const [x, y] of arc) {
    const hh = half(x, y);
    for (let j = 0; j <= vs; j++) pos.push(x, y, -hh + (2 * hh * j) / vs);
  }
  for (let i = 0; i < us; i++) {
    for (let j = 0; j < vs; j++) {
      const p0 = i * (vs + 1) + j;
      const p1 = p0 + vs + 1;
      idx.push(p0, p1, p0 + 1, p1, p1 + 1, p0 + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo, mat));
  const ring: THREE.Vector3[] = [];
  const at = (i: number, j: number) => new THREE.Vector3(pos[(i * (vs + 1) + j) * 3], pos[(i * (vs + 1) + j) * 3 + 1], pos[(i * (vs + 1) + j) * 3 + 2]);
  for (let i = 0; i <= us; i++) ring.push(at(i, vs));
  for (let j = vs - 1; j >= 0; j--) ring.push(at(us, j));
  for (let i = us - 1; i >= 0; i--) ring.push(at(i, 0));
  for (let j = 1; j < vs; j++) ring.push(at(0, j));
  const path = new THREE.CatmullRomCurve3(ring, true, "centripetal");
  g.add(new THREE.Mesh(new THREE.TubeGeometry(path, ring.length * 2, edgeR, 5, true), edge));
}

/** End frame of a miter leg: origin at the open end's centre, +X out, local Z along the major axis (as endFrame). */
function miterEndFrame(leg: 0 | 1, h: number, hard: boolean) {
  const out = leg === 0 ? new THREE.Vector3(0, -1, 0) : new THREE.Vector3(1, 0, 0);
  const inPlane = leg === 0 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, -1, 0);
  const major = hard ? inPlane : B.clone();
  const y = new THREE.Vector3().crossVectors(major, out);
  const g = new THREE.Group();
  g.position.copy(out).multiplyScalar(h + MITER_LEG);
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(out, y, major));
  return g;
}

/** 02PV90: two straight oval legs meeting on a sharp 45° cut, the seam along it, 2" collars, and the turning vanes. */

/**
 * The mitered elbow: outer shell and (solid) liner, each two straight legs meeting on the sharp 45° cut, the raised
 * seam along the cut on the outer shell, and the turning vanes inside the liner. As the double wall round mitered
 * elbows, the legs end where the outer collar starts: each leg runs to its outer collar, which ends 4" past the other
 * leg's outer wall (throat corner). ends[0] is the bottom leg (the connection plays there), ends[1] the side leg.
 */
function buildDwOvalMiter(sz: OvalSz, hard: boolean, t: number, conn: DwElbowConn, m: DwOvalMats, vaneMat: THREE.Material, vaneEdge: THREE.Material) {
  const kL = ovalKit(sz.A, sz.a);
  const kO = ovalKit(sz.A + 2 * t, sz.a + 2 * t);
  const S = Math.max(segsOf(kO), segsOf(kL));
  const rib = ribOf(kO);
  const group = new THREE.Group();
  const hO = sectionHalf(kO, hard, kO.R0).h;
  const reach = hO + MITER_LEG - COLLAR; // body ends where the outer collar starts
  ([0, 1] as const).forEach((leg) => {
    const end = leg === 0 ? -reach : reach;
    group.add(new THREE.Mesh(miterLegGeo(kO, hard, leg, kO.R0, end, S), m.outer.metal));
    group.add(new THREE.Mesh(miterLegGeo(kL, hard, leg, kL.R0, end, S), m.liner));
  });
  group.add(new THREE.Mesh(new THREE.TubeGeometry(new MiterCut(kO, hard, kO.R0 + rib * 0.35), S, rib, 8, true), m.outer.seam));
  const vanes = ovalVanes(hard ? sz.A : sz.a).n;
  group.add(buildMiterVanes(kL, hard, vanes, vaneMat, vaneEdge));
  const extra = conn === "flange" ? FLANGE_T : STICK_OUT;
  const ends = ([0, 1] as const).map((leg) => {
    const f = miterEndFrame(leg, hO, hard);
    f.position.addScaledVector(new THREE.Vector3(1, 0, 0).applyQuaternion(f.quaternion), extra);
    buildEnd(f, kL, kO, conn, m);
    group.add(f);
    return f;
  });
  return { group, ends, vanes, kL, kO };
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

const DEFAULT_SZ: OvalSz = { A: 25, a: 16 };

export default function DoubleWallOvalMiter3D({
  onClose,
  initialBend = "hard",
  initialIns = 1,
  initialConn = "slip",
}: {
  onClose: () => void;
  initialBend?: OvalBend;
  initialIns?: DwIns;
  initialConn?: DwElbowConn;
}) {
  const host = useRef<HTMLDivElement>(null);
  const caption = useRef<HTMLDivElement>(null);
  const api = useRef<{
    set: (sz: OvalSz, _o: OvalSz, t: DwIns, c: DwElbowConn, hard: boolean) => void;
    setTopInset: (px: number) => void;
    reset: () => void;
    play: () => void;
  } | null>(null);
  const [play, setPlay] = useState<PlayState>("idle");
  const [bend, setBend] = useState<OvalBend>(initialBend);
  const [A, setA] = useState(DEFAULT_SZ.A);
  const [minor, setMinor] = useState(DEFAULT_SZ.a);
  const [ins, setIns] = useState<DwIns>(initialIns);
  const [connection, setConnection] = useState<DwElbowConn>(initialConn);
  const [step, setStep] = useState(0);
  const [failed, setFailed] = useState(false);
  const [hint, setHint] = useState(true);
  const hard = bend === "hard";

  const main: OvalSz = { A, a: minor };
  const majors = OVAL_MAJORS;
  const minors = ovalMinorsFor(A);
  const pickA = (d: number) => {
    setA(d);
    const ms = ovalMinorsFor(d);
    if (!ms.includes(minor)) setMinor(ms.reduce((b, m) => (Math.abs(m - minor) < Math.abs(b - minor) ? m : b), ms[0]));
  };
  const vanes = ovalVanes(hard ? A : minor);
  const code = miterCode(hard);
  const size = ovalSize(A, minor);
  const gauge = dwFittingGauge(size?.D ?? Math.round((2 * (A - minor) + Math.PI * minor) / Math.PI));

  // Follow a deep link change (back / forward).
  useEffect(() => setIns(initialIns), [initialIns]);
  useEffect(() => setBend(initialBend), [initialBend]);
  useEffect(() => setConnection(initialConn), [initialConn]);
  // Keep the address on what is shown (replace, so the back button still closes the model).
  useEffect(() => {
    if (location.hash.startsWith(DW_OMITER_3D_HASH)) history.replaceState(history.state, "", location.pathname + location.search + dwOmiterHash(bend, ins, connection));
  }, [bend, ins, connection]);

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
    // Turning vanes, as the single wall oval mitered elbow.
    const vaneMat = new THREE.MeshStandardMaterial({ color: 0xf4f7fa, map: spangle, metalness: 0.5, roughness: 0.42, envMapIntensity: 1, side: THREE.DoubleSide });
    const vaneEdge = new THREE.MeshStandardMaterial({ color: 0x5f6b77, metalness: 0.6, roughness: 0.45, envMapIntensity: 0.8 });
    const mats: DwOvalMats = {
      outer: { metal, inside, seam },
      liner: linerMat,
      collar: { metal: collarMat, inside, seam },
      insul,
      insulCut,
      flange: flangeMat,
    };
    const allMats = [metal, seam, inside, collarMat, linerMat, insul, insulCut, flangeMat, screwMat, gasketMat, vaneMat, vaneEdge];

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
    // Facing the bend plane, a little from the side and above.
    const view = new THREE.Vector3(1, 0.3, 0.55);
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
      const halfH = (size.y / 2) * 1.24;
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

    let cur = { inl: DEFAULT_SZ, out: DEFAULT_SZ, t: 1 as DwIns, c: "slip" as DwElbowConn, hard: true };
    const build = () => {
      if (model) {
        scene.remove(model);
        disposeGroup(model);
      }
      const { inl, t, c, hard: hd } = cur;
      const r = buildDwOvalMiter(inl, hd, t, c, mats, vaneMat, vaneEdge);
      const kL = r.kL;
      const kO = r.kO;

      spangle.repeat.set(Math.max(2, Math.round(kO.perimeter(kO.R0) / 10)), TEX_LENGTH / 10);
      steps = [];
      bases = new Map();
      allScrews = [];
      const pause: Step = { ms: SLIDE_PAUSE, cap: -1 };
      const move = (obj: THREE.Object3D, delta: number) => {
        if (!bases.has(obj)) bases.set(obj, obj.position.x);
        return { obj, delta };
      };
      // The connection goes on the bottom end, as the single wall oval elbows.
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
        `3D double wall oval mitered elbow ${miterCode(hd)}, ${hd ? "hard" : "easy"} bend, with turning vanes, solid liner, ${inl.A} by ${inl.a} inches inside, ${t} inch insulation, ${c === "none" ? "no connection" : c === "slip" ? "slip joint" : "flanged"}. Drag to turn, pinch to zoom.`,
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
      set: (inl, _o, t, c, hd) => {
        if (model && inl.A === cur.inl.A && inl.a === cur.inl.a && hd === cur.hard && t === cur.t && c === cur.c) return;
        cur = { inl, out: inl, t, c, hard: hd };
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
    api.current?.set(main, main, ins, connection, hard);
  }, [A, minor, ins, connection, hard]);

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

  const sect = hard ? `${A}×${minor} (A × a)` : `${minor}×${A} (a × A)`;
  const name = `DW 90° 2-Piece Mitered Elbow w/ Vanes (${code})`;
  const noneText =
    `Solid liner. ${code} ${hard ? "hard" : "easy"} bend: turns ${hard ? "the wide way, A in the bend" : "the flat way, a in the bend"}, section ${sect} inside both ends; outer shell ${A + 2 * ins}×${minor + 2 * ins}* (+2 × ${ins}″ insulation). 90° 2-piece mitered elbow, 2″ outer collars, the inner collar 2″ past each, 4″ throat tangent*, ${vanes.n} turning vane${vanes.n === 1 ? "" : "s"}* along the 45° cut. Default size 25 × 16*.`;
    const info = connection === "none" ? { title: name, text: noneText } : STEPS[connection][step];
  const radio = "btn-raised btn-raised-sm h-10 rounded-[0.65rem] font-display text-lg leading-none short:h-8";
  const label = "text-[11px] font-medium tracking-wide text-muted uppercase";

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-gradient-to-b from-[#eef2f6] to-[#bcc7d3]" role="dialog" aria-modal="true" aria-label="3D model: double wall oval mitered elbows">
      <header className="flex items-center gap-2 bg-accent px-3 py-2 text-accent-ink" style={{ paddingTop: "max(0.5rem, env(safe-area-inset-top))" }}>
        <div className="min-w-0 flex-1">
          <p className="font-display text-xl leading-none tracking-wide">3D MODEL</p>
          <ModelSubtitle family="Double Wall Oval" name={name} />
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
        <div className="grid grid-cols-3 items-center gap-1.5" role="radiogroup" aria-label="Bend">
          <span className={`${label} leading-tight`}>
            Bend
            <span className="block tracking-normal normal-case">{hard ? "A × a" : "a × A"}</span>
          </span>
          {OVAL_BENDS.map((b) => (
            <button
              key={b}
              type="button"
              role="radio"
              aria-checked={bend === b}
              aria-label={b === "hard" ? "Hard bend 02PV90 H (A × a)" : "Easy bend 02PV90 E (a × A)"}
              onClick={() => setBend(b)}
              className={`${radio} px-0`}
            >
              {b === "hard" ? "Hard Bend" : "Easy Bend"}
            </button>
          ))}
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
              {code} · {hard ? `${A}×${minor}` : `${minor}×${A}`}* · 4″ throat*
            </b>
          </p>
          <p className="truncate">
            OD {A + 2 * ins}×{minor + 2 * ins}* · {vanes.n} vanes*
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
