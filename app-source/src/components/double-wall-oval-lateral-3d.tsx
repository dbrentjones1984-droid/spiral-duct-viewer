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
  ovalReducerLength,
  sizesWithin,
  szKey,
  szText,
  teeEndFrame,
  teeMainGeo,
  teeReducerGeo,
  TEX_LENGTH,
  type EndStyle,
  type Kit,
  type Mats,
  type OvalSz,
} from "@/components/oval-elbow-3d";
import { DW_INS, DW_OLAT_3D_HASH, DW_OLAT_TYPES, dwOlatHash, type DwElbowConn, type DwIns, type DwOLatType } from "@/lib/route";
import { OVAL_MAJORS, ovalMinorsFor, ovalSize } from "@/lib/oval-sizes";
import { dwFittingGauge } from "@/lib/sheets";

/*
 * Interactive 3D model of the double wall oval laterals (Double Wall Fittings > Oval, Brent's sheet "Double Wall Oval ·
 * Laterals", printed page 10): DOL45 lateral 45°, DORL45 reducing lateral 45°, DOLC45 lateral cross 45° and DORLC45
 * reducing lateral cross 45°, main A x a, 2" collars on every end. One model with a type picker. Built like the double
 * wall oval tees / conical tees (double-wall-oval-tee-3d.tsx, double-wall-oval-conical-3d.tsx) with the single wall oval
 * lateral's 45° branches (oval-elbow-3d.tsx, OL45 ...): each oval branch leans 45° toward the outlet (+X), its major
 * along the main (tilted) and its minor across, out of the main's rounded edge in a saddle; its axis runs through the
 * crown at x = 0, and it runs OLAT_STRAIGHT (2", the sheet's inner 2") of straight past the main on its short
 * (downstream) side, then the 2" collar.
 * Drawn twice: the inner liner at the inside sizes and the outer shell at the sizes + 2 x insulation, both solid
 * galvanized metal (Brent's rule), with the insulation between (1", 2" or 3"), seen at the open ends. Exterior only, no
 * cutaway; solid liner only.
 * L from the DW sheet, to the nearest 1/2" (as the single wall oval laterals): DOL45 L = B x 1.414 + 3" (the print says
 * C x 1.414 + 3" but its branch is B*), DORL45 L = C x 1.414 + 3", DOLC45 L = B x 1.414 + 3" (B > C), DORLC45
 * L = C x 1.414 + 3" (C > D). R "refer to reducer drawing": the concentric oval reducer table.
 * Each end: a 2" outer collar, the inner collar 2" past it. Connection (None / Slip Joint / Flange) on the left (inlet A)
 * end, as the single wall oval laterals, joined to a 12" piece of double wall oval duct.
 * Assumed (flagged * in the UI): sizes are inside (liner) sizes and outer = +2 x insulation on both axes; DOL45 L from
 * B; 2" straight branch past the main; the sizes are the single wall oval chart's (outlet smaller than the main, branches
 * up to the main, bottom branch up to the top branch); gauges by the chart's spiral diameter from the double wall
 * fittings table; both collars crimped for the slip joint; at a flange the liner runs flush to the flange.
 */

const STICK_OUT = 2; // inner collar past the outer collar (Brent)
const SLIDE_PAUSE = STEP_PAUSE_MS;
type PlayState = "idle" | "playing" | "paused" | "done";
type ScrewItem = NonNullable<BuiltConnection["screws"]>["items"][number];

export const DW_OLATS: Record<DwOLatType, { code: string; name: string; short: string; reducing: boolean; cross: boolean; labels: { out?: string; top: string; bottom?: string }; defaults: { out?: OvalSz; top: OvalSz; bottom?: OvalSz } }> = {
  dol45: { code: "DOL45", name: "DW Lateral 45° (DOL45)", short: "Lateral", reducing: false, cross: false, labels: { top: "B×b · branch" }, defaults: { top: { A: 18, a: 10 } } },
  dorl45: { code: "DORL45", name: "DW Reducing Lateral 45° (DORL45)", short: "Red. lateral", reducing: true, cross: false, labels: { out: "B×b · outlet", top: "C×c · branch" }, defaults: { out: { A: 19, a: 10 }, top: { A: 14, a: 8 } } },
  dolc45: { code: "DOLC45", name: "DW Lateral Cross 45° (DOLC45)", short: "Lat. cross", reducing: false, cross: true, labels: { top: "B×b · top branch", bottom: "C×c · bottom branch" }, defaults: { top: { A: 18, a: 10 }, bottom: { A: 14, a: 8 } } },
  dorlc45: { code: "DORLC45", name: "DW Reducing Lateral Cross 45° (DORLC45)", short: "Red. lat. cross", reducing: true, cross: true, labels: { out: "B×b · outlet", top: "C×c · top branch", bottom: "D×d · bottom branch" }, defaults: { out: { A: 19, a: 10 }, top: { A: 14, a: 8 }, bottom: { A: 12, a: 6 } } },
};

/** Body length L by the DW sheet, to the nearest 1/2": top branch x 1.414 + 3" (DOL45 / DOLC45 the top branch B, DORL45 / DORLC45 the top branch C). */
const OLAT_FACTOR = 1.414;
const OLAT_EXTRA = 3;
const OLAT_STRAIGHT = 2; // straight branch past the main on its short side (the sheet's inner 2")
const C45 = Math.SQRT1_2;
export const dwOlatLx = (top: OvalSz) => top.A * OLAT_FACTOR + OLAT_EXTRA;
export function dwOlatL(top: OvalSz) {
  return Math.round(dwOlatLx(top) * 2) / 2;
}

const CONN_LABEL: Record<DwElbowConn, string> = { none: "None", slip: "Slip Joint", flange: "Flange" };

/** Play captions (0 = shown apart, before Play; then one per step; the last when assembled). * = assumed. */
const STEPS: Record<Exclude<DwElbowConn, "none">, { title: string; text: string }[]> = {
  slip: [
    { title: "Slip Joint · inner, then outer", text: "Shown apart on the left (inlet A) end: the lateral's inner collar sticks out 2″ past its outer collar, both crimped. The duct's outer shell* is pulled back. Press Play." },
    { title: "1 · Inner connects", text: "The duct's inner liner slides over the lateral's crimped inner collar, up to its bead." },
    { title: "2 · Screw the inner", text: "Screws go through the duct liner into the lateral's inner collar." },
    { title: "3 · Outer closes", text: "The duct's outer shell slides over the lateral's crimped outer collar*, up to its bead." },
    { title: "4 · Screw the outer", text: "Screws go through the outer shell into the lateral's outer collar." },
    { title: "Assembled", text: "Same as the other double wall slip joints: the inner connects first, then the outer. * assumed" },
  ],
  flange: [
    { title: "Flange · each end capped", text: "Shown apart on the left (inlet A) end. The lateral end and the duct end are each capped by one flange ring (outer shell and liner run out to it*); gasket between. Press Play." },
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

/**
 * The tee / cross: outer shell and (solid) liner of the main (with the branches' holes), the reducer R on the R types,
 * and the branches, each twice; the saddle seams on the outer shell; DW ends on the left (inlet, where the connection plays), right (outlet), top and
 * (crosses) bottom ends. ends[0] is the left end (the connection plays there).
 */
function buildDwOvalLat(type: DwOLatType, main: OvalSz, out: OvalSz, top: OvalSz, bottom: OvalSz | null, t: number, conn: DwElbowConn, m: DwOvalMats) {
  const spec = DW_OLATS[type];
  const outSz = spec.reducing ? out : main;
  const kmL = ovalKit(main.A, main.a);
  const kmO = ovalKit(main.A + 2 * t, main.a + 2 * t);
  const koL = ovalKit(outSz.A, outSz.a);
  const koO = ovalKit(outSz.A + 2 * t, outSz.a + 2 * t);
  const L = dwOlatL(top);
  const R = spec.reducing ? ovalReducerLength(main.A, outSz.A) : 0;
  const outer = new THREE.Group();
  const group = new THREE.Group();
  group.rotation.x = -Math.PI / 2; // branches (built along ±Z) up and down, A vertical
  outer.add(group);
  const S = Math.max(segsOf(kmO), segsOf(kmL));
  const taps = ([
    [1, top],
    [-1, spec.cross ? bottom : null],
  ] as const).filter((b): b is readonly [1 | -1, OvalSz] => !!b[1]);
  const brL = taps.map(([dir, sz]) => ({ dir, kb: ovalKit(sz.A, sz.a), kbo: ovalKit(sz.A + 2 * t, sz.a + 2 * t) }));
  const latXc = (km: Kit) => -(km.F / 2 + km.R0); // branch axis through the crown at x = 0
  const latFor = (km: Kit) => latShape(latXc(km));
  for (const [km, holes] of [
    [kmO, brL.map(({ dir, kbo }) => ({ dir, F: kbo.F, r: kbo.R0, shape: latFor(kmO) }))],
    [kmL, brL.map(({ dir, kb }) => ({ dir, F: kb.F, r: kb.R0, shape: latFor(kmL) }))],
  ] as const) {
    for (const g of teeMainGeo(km, km.R0, L, [...holes], S)) group.add(new THREE.Mesh(g, km === kmO ? m.outer.metal : m.liner));
  }
  const xr = L / 2 + R;
  if (R > 0) {
    group.add(new THREE.Mesh(teeReducerGeo(kmO, kmO.R0, koO, koO.R0, L / 2, xr, S), m.outer.metal));
    group.add(new THREE.Mesh(teeReducerGeo(kmL, kmL.R0, koL, koL.R0, L / 2, xr, S), m.liner));
    const rib = ribOf(kmO);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(new kmO.Loop(kmO.R0 + rib * 0.2, L / 2), segsOf(kmO), rib * 0.8, 8, true), m.outer.seam));
  }
  const extra = conn === "flange" ? FLANGE_T : STICK_OUT;
  const X = new THREE.Vector3(1, 0, 0);
  const Z = new THREE.Vector3(0, 0, 1);
  const fr = teeEndFrame(new THREE.Vector3(xr + COLLAR + extra, 0, 0), X.clone(), Z.clone());
  buildEnd(fr, koL, koO, conn, m);
  const fl = teeEndFrame(new THREE.Vector3(-(L / 2 + COLLAR + extra), 0, 0), X.clone().negate(), Z.clone());
  buildEnd(fl, kmL, kmO, conn, m);
  group.add(fr, fl);
  const ends: THREE.Group[] = [fl, fr]; // the connection plays on the left (inlet A) end, as the single wall oval laterals
  for (const { dir, kb, kbo } of brL) {
    const Sb = Math.max(segsOf(kbo), segsOf(kb));
    // straight to OLAT_STRAIGHT past the main on its short (downstream) side, where the 2" outer collar starts
    const sToO = (kmO.F / 2 + kmO.R0) * Math.SQRT2 + kbo.A / 2 + OLAT_STRAIGHT;
    const sToL = (kmL.F / 2 + kmL.R0) * Math.SQRT2 + kb.A / 2 + OLAT_STRAIGHT;
    group.add(new THREE.Mesh(latBranchGeo(kmO, kmO.R0, kbo, kbo.R0, dir, latXc(kmO), sToO, Sb), m.outer.metal));
    group.add(new THREE.Mesh(latBranchGeo(kmL, kmL.R0, kb, kb.R0, dir, latXc(kmL), sToL, Sb), m.liner));
    const rib = ribOf(kbo);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(new LatSaddleLoop(kmO, kbo, rib * 0.35, dir, latXc(kmO)), Sb * 2, rib, 8, true), m.outer.seam));
    const axis = new THREE.Vector3(C45, 0, dir * C45);
    const f = teeEndFrame(new THREE.Vector3(latXc(kmL), 0, 0).addScaledVector(axis, sToL + COLLAR + extra), axis, new THREE.Vector3(-C45, 0, dir * C45));
    buildEnd(f, kb, kbo, conn, m);
    group.add(f);
    ends.push(f);
  }
  return { group: outer, ends, L, R, kL: kmL, kO: kmO };
}

/** Index-grid geometry, faces oriented to the given normals (the single wall orientedGrid, not exported). */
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
const mainEdge = (kit: Kit, rho: number, y: number) => kit.F / 2 + Math.sqrt(Math.max(0, rho * rho - y * y));
/** A lateral branch's hole on the main (single wall latShape): at s out (|z|), x runs xc + s - sqrt2 (F/2 + sq) .. xc + s + sqrt2 (F/2 + sq). */
const latShape = (xc: number) => ({
  pt: (kb: Kit, rb: number, u: number) => {
    const [ym, zm, ny, nz] = kb.point(u, rb, kb.R0);
    return [zm, ym, ny, nz] as [number, number, number, number];
  },
  lo: (F: number, sq: number, s: number) => Math.SQRT2 * (F / 2 + sq) - xc - s,
  hi: (F: number, sq: number, s: number) => xc + s + Math.SQRT2 * (F / 2 + sq),
  xc,
  smooth: false,
});
/** Distance along a 45° branch's axis where its outline point (ym across, q along its major, + = upstream/heel) meets the main. */
const latS0 = (km: Kit, rho: number, ym: number, q: number) => mainEdge(km, rho, ym) * Math.SQRT2 - q;
/** A 45° oval branch (kit kb, end radius rb) out of the main's rounded edge (end radius rhoMain) on the dir side: saddle to s = sTo. */
function latBranchGeo(km: Kit, rhoMain: number, kb: Kit, rb: number, dir: 1 | -1, xc: number, sTo: number, S: number) {
  const rows = 10;
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  for (let i = 0; i <= rows; i++) {
    for (let j = 0; j <= S; j++) {
      const [ym, q, ny, nq] = kb.point(j / S, rb, kb.R0);
      const s0 = latS0(km, rhoMain, ym, q);
      const s = s0 + ((sTo - s0) * i) / rows;
      pos.push(xc + (s - q) * C45, ym, dir * (s + q) * C45);
      nor.push(-nq * C45, ny, dir * nq * C45);
      uv.push(j / S, (11 + sTo - s) / TEX_LENGTH);
    }
  }
  return orientedGrid(pos, nor, uv, rows + 1, S + 1);
}
/** The saddle seam where a 45° branch meets the main, pushed out by k so it sits on both surfaces. */
class LatSaddleLoop extends THREE.Curve<THREE.Vector3> {
  constructor(
    private km: Kit,
    private kb: Kit,
    private k: number,
    private dir: 1 | -1,
    private xc: number,
  ) {
    super();
  }
  getPoint(u: number, target = new THREE.Vector3()) {
    const [ym, q] = this.kb.point(u, this.kb.R0 + this.k, this.kb.R0);
    const s = latS0(this.km, this.km.R0 + this.k, ym, q);
    return target.set(this.xc + (s - q) * C45, ym, this.dir * (s + q) * C45);
  }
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

export default function DoubleWallOvalLateral3D({
  onClose,
  initialType = "dol45",
  initialIns = 1,
  initialConn = "slip",
}: {
  onClose: () => void;
  initialType?: DwOLatType;
  initialIns?: DwIns;
  initialConn?: DwElbowConn;
}) {
  const host = useRef<HTMLDivElement>(null);
  const caption = useRef<HTMLDivElement>(null);
  const api = useRef<{
    set: (sz: OvalSz, _o: OvalSz, t: DwIns, kind: DwOLatType, c: DwElbowConn, top: OvalSz, bottom: OvalSz) => void;
    setTopInset: (px: number) => void;
    reset: () => void;
    play: () => void;
  } | null>(null);
  const [play, setPlay] = useState<PlayState>("idle");
  const [kind, setKind] = useState<DwOLatType>(initialType);
  const [wantOut, setWantOut] = useState<OvalSz>({ A: 19, a: 10 });
  const [wantTop, setWantTop] = useState<OvalSz>(DW_OLATS[initialType].defaults.top);
  const [wantBottom, setWantBottom] = useState<OvalSz>(DW_OLATS[initialType].defaults.bottom ?? { A: 14, a: 8 });
  const [A, setA] = useState(DEFAULT_SZ.A);
  const [minor, setMinor] = useState(DEFAULT_SZ.a);
  const [ins, setIns] = useState<DwIns>(initialIns);
  const [connection, setConnection] = useState<DwElbowConn>(initialConn);
  const [step, setStep] = useState(0);
  const [failed, setFailed] = useState(false);
  const [hint, setHint] = useState(true);
  const spec = DW_OLATS[kind];

  const main: OvalSz = { A, a: minor };
  const majors = OVAL_MAJORS;
  const minors = ovalMinorsFor(A);
  const pickA = (d: number) => {
    setA(d);
    const ms = ovalMinorsFor(d);
    if (!ms.includes(minor)) setMinor(ms.reduce((b, m) => (Math.abs(m - minor) < Math.abs(b - minor) ? m : b), ms[0]));
  };
  const snap = (want: OvalSz, list: OvalSz[]) => list.find((x) => x.A === want.A && x.a === want.a) ?? list.reduce((b, x) => (Math.abs(x.A - want.A) + Math.abs(x.a - want.a) < Math.abs(b.A - want.A) + Math.abs(b.a - want.a) ? x : b), list[0]);
  const outList = sizesWithin(main, true);
  const out = spec.reducing && outList.length ? snap(wantOut, outList) : main;
  const topList = sizesWithin(main);
  const top = snap(wantTop, topList);
  const bottomList = sizesWithin(top);
  const bottom = spec.cross ? snap(wantBottom, bottomList) : null;
  const L = dwOlatL(top);
  const R = spec.reducing ? ovalReducerLength(A, out.A) : 0;
  const size = ovalSize(A, minor);
  const gauge = dwFittingGauge(size?.D ?? Math.round((2 * (A - minor) + Math.PI * minor) / Math.PI));

  // Follow a deep link change (back / forward).
  useEffect(() => setKind(initialType), [initialType]);
  useEffect(() => setIns(initialIns), [initialIns]);
  useEffect(() => setConnection(initialConn), [initialConn]);
  // Keep the address on what is shown (replace, so the back button still closes the model).
  useEffect(() => {
    if (location.hash.startsWith(DW_OLAT_3D_HASH)) history.replaceState(history.state, "", location.pathname + location.search + dwOlatHash(kind, ins, connection));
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
    // From the front, a little from the right and above, as drawn on the sheet.
    const view = new THREE.Vector3(0.35, 0.3, 1);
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

    let cur = { inl: DEFAULT_SZ, out: DEFAULT_SZ, t: 1 as DwIns, kind: "dol45" as DwOLatType, c: "slip" as DwElbowConn, top: { A: 18, a: 10 } as OvalSz, bottom: { A: 14, a: 8 } as OvalSz };
    const build = () => {
      if (model) {
        scene.remove(model);
        disposeGroup(model);
      }
      const { inl, out: outSz, t, kind: k, c, top: tp, bottom: bt } = cur;
      const r = buildDwOvalLat(k, inl, outSz, tp, DW_OLATS[k].cross ? bt : null, t, c, mats);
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
      // The connection goes on the left (inlet A) end, as the single wall oval laterals.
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
        `3D double wall oval ${DW_OLATS[k].name.toLowerCase()}, solid liner, ${inl.A} by ${inl.a} inches inside, ${t} inch insulation, ${c === "none" ? "no connection" : c === "slip" ? "slip joint" : "flanged"}. Drag to turn, pinch to zoom.`,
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
      set: (inl, o, t, k, c, tp, bt) => {
        if (model && inl.A === cur.inl.A && inl.a === cur.inl.a && o.A === cur.out.A && o.a === cur.out.a && tp.A === cur.top.A && tp.a === cur.top.a && bt.A === cur.bottom.A && bt.a === cur.bottom.a && t === cur.t && k === cur.kind && c === cur.c) return;
        cur = { inl, out: o, t, kind: k, c, top: tp, bottom: bt };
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
    api.current?.set(main, out, ins, kind, connection, top, bottom ?? top);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [A, minor, szKey(out), szKey(top), bottom ? szKey(bottom) : "", ins, kind, connection]);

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

  const noneText =
    `Solid liner. ${spec.code}: main A × a (${szText(main)}) inside${spec.reducing ? `, outlet B × b (${szText(out)}) through the reducer R = ${R}″ (reducer table)` : " both ends"}; ` +
    `${spec.cross ? "top and bottom 45° branches" : "45° branch"} oval ${szText(top)}${bottom ? ` / ${szText(bottom)}` : ""}, leaning to the outlet, 2″ straight past the main on the short side*. L = ${L}″ (${kind === "dol45" ? "B × 1.414 + 3″*; print says C" : kind === "dolc45" ? "B × 1.414 + 3″; top > bottom" : "C × 1.414 + 3″" + (spec.cross ? "; top > bottom" : "")}, top branch, nearest ½″). Outer shell +2 × ${ins}″ insulation*. 2″ outer collars, the inner collar 2″ past each.`;
  const info = connection === "none" ? { title: spec.name, text: noneText } : STEPS[connection][step];
  const radio = "btn-raised btn-raised-sm h-10 rounded-[0.65rem] font-display text-lg leading-none short:h-8";
  const label = "text-[11px] font-medium tracking-wide text-muted uppercase";

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-gradient-to-b from-[#eef2f6] to-[#bcc7d3]" role="dialog" aria-modal="true" aria-label="3D model: double wall oval laterals">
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
        <div className="grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="Oval lateral type">
          <span className={`${label} col-span-4 -mb-1`}>Type · {spec.short}</span>
          {DW_OLAT_TYPES.map((k) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={kind === k}
              aria-label={DW_OLATS[k].name}
              onClick={() => setKind(k)}
              className="btn-raised btn-raised-sm flex h-12 min-w-0 flex-col items-center justify-center gap-0.5 rounded-[0.65rem] px-1 font-display text-lg leading-none short:h-9"
            >
              {DW_OLATS[k].code}
              <span className="font-sans text-[10px] leading-none font-medium tracking-wider uppercase opacity-75">{DW_OLATS[k].short}</span>
            </button>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1.5" data-testid="dw-oval-lateral-sizes">
          {(
            [
              ["out", spec.labels.out, out, outList, setWantOut],
              ["top", spec.labels.top, top, topList, setWantTop],
              ["bottom", spec.labels.bottom, bottom, bottomList, setWantBottom],
            ] as const
          ).map(([id, lab, cur, list, set]) =>
            lab && cur ? (
              <label key={id} className="flex min-w-0 flex-col">
                <span className="truncate text-[11px] font-medium tracking-wide text-muted">{lab}</span>
                <select
                  value={szKey(cur)}
                  onChange={(e) => {
                    const [a1, a2] = e.target.value.split("x").map(Number);
                    set({ A: a1, a: a2 });
                  }}
                  aria-label={`Size ${lab}`}
                  className="btn-raised btn-raised-sm mt-1 h-10 min-w-0 rounded-[0.65rem] px-2 font-display text-lg short:h-9"
                >
                  {list.map((d) => (
                    <option key={szKey(d)} value={szKey(d)}>
                      {szText(d)}
                    </option>
                  ))}
                </select>
              </label>
            ) : null,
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
              {szText(main)} · L {L}″{kind === "dol45" ? "*" : ""}{spec.reducing ? ` · R ${R}″` : ""}
            </b>
          </p>
          <p className="truncate">
            OD {A + 2 * ins}×{minor + 2 * ins}*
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
