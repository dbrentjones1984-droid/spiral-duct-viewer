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
  ovalRectWs,
  ovalRectHs,
  ovalSq2rdL,
  szKey,
  szText,
  teeEndFrame,
  teeReducerGeo,
  TEX_LENGTH,
  type EndStyle,
  type Kit,
  type Mats,
  type OvalSz,
} from "@/components/oval-elbow-3d";
import { DW_INS, DW_OOS_3D_HASH, DW_OOS_TYPES, dwOosHash, type DwElbowConn, type DwIns, type DwOOsType } from "@/lib/route";
import { OVAL_MAJORS, ovalMinorsFor, ovalSize } from "@/lib/oval-sizes";
import { dwFittingGauge } from "@/lib/sheets";

/*
 * Interactive 3D model of the double wall oval offset and square to oval transition (Double Wall Fittings > Oval, Brent's
 * sheet "Double Wall Oval" printed page 13, banner with no subtitle): OS offset, oval A x a both ends, L = A x 2, with an
 * adjustable OFFSET, and SQ2RD square to oval transition, a rectangular W x H end to an oval A x a end with a 2" oval
 * collar. The codes are kept exactly as printed (no D prefix). One model with a type picker.
 * Built like the double wall oval fittings (double-wall-oval-wye-3d.tsx) with the single wall oval offset / SQ2RD shapes
 * (oval-elbow-3d.tsx, OS / SQ2RD) and the double wall round offset's ends (double-wall-offset-3d.tsx): OS is two straight
 * pieces and an angled middle on mitres, shifted along the minor; SQ2RD is the faceted fan from the rectangle to the oval,
 * its rectangular end a plain open 2" rectangular collar (liner H x W, shell (H + 2t) x (W + 2t)) with the insulation
 * showing between them at the face, no connection on it.
 * Drawn twice: the inner liner at the inside sizes and the outer shell at the sizes + 2 x insulation, both solid
 * galvanized metal (Brent's rule), with the insulation between (1", 2" or 3"), seen at the open ends. Exterior only, no
 * cutaway; solid liner only.
 * SQ2RD L from the sheet's table on "A - (largest length H or W minus round diameter)": 3-8" -> 12, 9-14 -> 18,
 * 15-26 -> 24, 27"+ -> 36; on this oval sheet the oval's major A stands for the "round diameter" (assumed, marked *).
 * Each oval end: a 2" outer collar, the inner collar 2" past it. Connection (None / Slip Joint / Flange): OS on both
 * ends, SQ2RD on the oval end only, each joined to a 12" piece of double wall oval duct.
 * Assumed (flagged * in the UI): sizes are inside (liner) sizes and outer = +2 x insulation on both axes; OFFSET 1" up to
 * A, across the minor; W from A and H from a in 2" steps; SQ2RD table "round diameter" read as A; gauges by the chart's
 * spiral diameter (SQ2RD by the larger of H and W); both collars crimped for the slip joint; at a flange the liner runs
 * flush to the flange.
 */

const STICK_OUT = 2; // inner collar past the outer collar (Brent)
const SLIDE_PAUSE = STEP_PAUSE_MS;
type PlayState = "idle" | "playing" | "paused" | "done";
type ScrewItem = NonNullable<BuiltConnection["screws"]>["items"][number];

export const DW_OOSS: Record<DwOOsType, { code: string; name: string; short: string; sq: boolean }> = {
  os: { code: "OS", name: "DW Offset (OS)", short: "Offset", sq: false },
  sq2rd: { code: "SQ2RD", name: "DW Square to Oval Transition (SQ2RD)", short: "Sq → oval", sq: true },
};


const CONN_LABEL: Record<DwElbowConn, string> = { none: "None", slip: "Slip Joint", flange: "Flange" };

/** Play captions (0 = shown apart, before Play; then one per step; the last when assembled). * = assumed. */
const STEPS: Record<Exclude<DwElbowConn, "none">, { title: string; text: string }[]> = {
  slip: [
    { title: "Slip Joint · inner, then outer", text: "Shown apart on the oval ends (OS: both; SQ2RD: the oval A × a end): the fitting's inner collar sticks out 2″ past its outer collar, both crimped. The duct's outer shell* is pulled back. Press Play." },
    { title: "1 · Inner connects", text: "The duct's inner liner slides over the fitting's crimped inner collar, up to its bead." },
    { title: "2 · Screw the inner", text: "Screws go through the duct liner into the fitting's inner collar." },
    { title: "3 · Outer closes", text: "The duct's outer shell slides over the fitting's crimped outer collar*, up to its bead." },
    { title: "4 · Screw the outer", text: "Screws go through the outer shell into the fitting's outer collar." },
    { title: "Assembled", text: "Same as the other double wall slip joints: the inner connects first, then the outer. * assumed" },
  ],
  flange: [
    { title: "Flange · each end capped", text: "Shown apart on the oval ends (OS: both; SQ2RD: the oval A × a end). The fitting end and the duct end are each capped by one flange ring (outer shell and liner run out to it*); gasket between. Press Play." },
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

class OsCurve extends THREE.Curve<THREE.Vector3> {
  constructor(private f: (u: number, v: THREE.Vector3) => THREE.Vector3) {
    super();
  }
  getPoint(u: number, target = new THREE.Vector3()) {
    return this.f(u, target);
  }
}

/** Offset surfaces of one wall (the single wall oval offset, buildOvalOffset): straight from x = 0, angled middle, straight to x = L, shifted `offset` along the minor (y). */
function offsetSurfaces(kit: Kit, rho: number, L: number, offset: number, S: number) {
  const s = kit.R0;
  const X = new THREE.Vector3(1, 0, 0);
  const p1 = new THREE.Vector3(s, 0, 0);
  const p2 = new THREE.Vector3(L - s, offset, 0);
  const lm = p1.distanceTo(p2);
  const m = p2.clone().sub(p1).normalize();
  const up = new THREE.Vector3(-m.y, m.x, 0);
  const n = m.clone().add(X).normalize();
  const cutX = (py: number) => (-n.y * py) / n.x;
  const cutT = (py: number) => (-py * n.dot(up)) / n.dot(m);
  const rows = 4;
  const straight = (side: 0 | 1) => {
    const pos: number[] = [];
    const nor: number[] = [];
    const uv: number[] = [];
    for (let i = 0; i <= rows; i++) {
      for (let j = 0; j <= S; j++) {
        const [py, pz, ny, nz] = kit.point(j / S, rho, kit.R0);
        const xa = side === 0 ? 0 : L - s + cutX(py);
        const xb = side === 0 ? s + cutX(py) : L;
        const x = xa + ((xb - xa) * i) / rows;
        pos.push(x, (side ? offset : 0) + py, pz);
        nor.push(0, ny, nz);
        uv.push(j / S, x / TEX_LENGTH);
      }
    }
    return orientedGrid(pos, nor, uv, rows + 1, S + 1);
  };
  const middle = () => {
    const pos: number[] = [];
    const nor: number[] = [];
    const uv: number[] = [];
    for (let i = 0; i <= rows; i++) {
      for (let j = 0; j <= S; j++) {
        const [py, pz, ny, nz] = kit.point(j / S, rho, kit.R0);
        const t = cutT(py) + (lm * i) / rows;
        const p = p1.clone().addScaledVector(m, t).addScaledVector(up, py);
        pos.push(p.x, p.y, pz);
        nor.push(up.x * ny, up.y * ny, nz);
        uv.push(j / S, p.x / TEX_LENGTH);
      }
    }
    return orientedGrid(pos, nor, uv, rows + 1, S + 1);
  };
  return { geos: [straight(0), middle(), straight(1)], p1, p2, cutX };
}

/** OS: liner and outer shell on the same offset path, mitre seams on the shell, a DW end each side. ends: [left, right]. */
function buildDwOvalOs(main: OvalSz, offset: number, t: number, conn: DwElbowConn, m: DwOvalMats) {
  const kmL = ovalKit(main.A, main.a);
  const kmO = ovalKit(main.A + 2 * t, main.a + 2 * t);
  const group = new THREE.Group();
  const L = 2 * main.A;
  const SO = segsOf(kmO);
  const SL = segsOf(kmL);
  const outer = offsetSurfaces(kmO, kmO.R0, L, offset, SO);
  for (const g of outer.geos) group.add(new THREE.Mesh(g, m.outer.metal));
  for (const g of offsetSurfaces(kmL, kmL.R0, L, offset, SL).geos) group.add(new THREE.Mesh(g, m.liner));
  const rib = ribOf(kmO);
  const kr = kmO.R0 + rib * 0.35;
  for (const c of [outer.p1, outer.p2]) {
    const curve = new OsCurve((u, v) => {
      const [py, pz] = kmO.point(u, kr);
      return v.set(c.x + outer.cutX(py), c.y + py, pz);
    });
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, SO, rib, 8, true), m.outer.seam));
  }
  const off = COLLAR + (conn === "flange" ? FLANGE_T : STICK_OUT);
  const ends: THREE.Group[] = [];
  ([
    [-1, new THREE.Vector3(-off, 0, 0)],
    [1, new THREE.Vector3(L + off, offset, 0)],
  ] as const).forEach(([sd, at]) => {
    const f = teeEndFrame(at, new THREE.Vector3(sd, 0, 0), new THREE.Vector3(0, 0, 1));
    buildEnd(f, kmL, kmO, conn, m);
    group.add(f);
    ends.push(f);
  });
  return { group, ends, kits: ends.map(() => ({ kL: kmL, kO: kmO })), kO: kmO };
}

const OSQ_FAN = 8;
/** Square-to-oval surface (the single wall sq2ovalGeo): rectangle W x H at x = 0 (H along y, W along z), the oval (end radius rho, flat F) at x = L; flat triangles. */
function sq2ovalGeo(W: number, H: number, F: number, rho: number, L: number) {
  const P = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const tris: THREE.Vector3[][] = [];
  for (const sy of [1, -1]) {
    for (const sz of [1, -1]) {
      const corner = P(0, (sy * H) / 2, (sz * W) / 2);
      const arc = (k: number) => {
        const th = (k / OSQ_FAN) * (Math.PI / 2);
        return P(L, sy * rho * Math.cos(th), sz * (F / 2 + rho * Math.sin(th)));
      };
      for (let k = 0; k < OSQ_FAN; k++) tris.push([corner, arc(k), arc(k + 1)]);
    }
    const a = P(0, (sy * H) / 2, -W / 2);
    const b = P(0, (sy * H) / 2, W / 2);
    const c = P(L, sy * rho, F / 2);
    const d = P(L, sy * rho, -F / 2);
    tris.push([a, b, c], [a, c, d]);
  }
  for (const sz of [1, -1]) tris.push([P(0, H / 2, (sz * W) / 2), P(0, -H / 2, (sz * W) / 2), P(L, 0, sz * (F / 2 + rho))]);
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  for (const tr of tris) {
    let [p0, p1, p2] = tr;
    const c = p0.clone().add(p1).add(p2).divideScalar(3);
    let nn = new THREE.Vector3().crossVectors(p1.clone().sub(p0), p2.clone().sub(p0));
    if (nn.lengthSq() < 1e-10) continue;
    nn.normalize();
    const out = new THREE.Vector3(0, c.y / Math.max(H / 2, 1e-6), (Math.sign(c.z) * Math.max(0, Math.abs(c.z) - F / 2)) / Math.max(W / 2, 1e-6));
    if (out.lengthSq() < 1e-8) out.set(0, Math.sign(c.y) || 1, 0);
    if (nn.dot(out) < 0) {
      [p1, p2] = [p2, p1];
      nn = nn.negate();
    }
    for (const p of [p0, p1, p2]) {
      pos.push(p.x, p.y, p.z);
      nor.push(nn.x, nn.y, nn.z);
      uv.push((p.y + p.z) / TEX_LENGTH + 0.5, p.x / TEX_LENGTH);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
/** A rectangular tube (W across z, H along y) from x = x0 to x1, four flat sides, normals out. */
function rectTubeGeo(W: number, H: number, x0: number, x1: number) {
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
  quad(c(H / 2, -W / 2), c(H / 2, W / 2), new THREE.Vector3(0, 1, 0));
  quad(c(-H / 2, -W / 2), c(-H / 2, W / 2), new THREE.Vector3(0, -1, 0));
  quad(c(-H / 2, W / 2), c(H / 2, W / 2), new THREE.Vector3(0, 0, 1));
  quad(c(-H / 2, -W / 2), c(H / 2, -W / 2), new THREE.Vector3(0, 0, -1));
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
/** Flat rectangular ring (outer ho x wo, hole hi x wi; ho along y, wo along z) in the YZ plane at x. */
function rectRing(ho: number, wo: number, hi: number, wi: number, x: number) {
  const sh = new THREE.Shape([new THREE.Vector2(-wo / 2, -ho / 2), new THREE.Vector2(wo / 2, -ho / 2), new THREE.Vector2(wo / 2, ho / 2), new THREE.Vector2(-wo / 2, ho / 2)]);
  sh.holes.push(new THREE.Path([new THREE.Vector2(-wi / 2, -hi / 2), new THREE.Vector2(-wi / 2, hi / 2), new THREE.Vector2(wi / 2, hi / 2), new THREE.Vector2(wi / 2, -hi / 2)]));
  const g = new THREE.ShapeGeometry(sh);
  g.rotateY(-Math.PI / 2);
  g.translate(x, 0, 0);
  return g;
}

/**
 * SQ2RD along x: the open rectangular end's plain 2" collar (liner H x W, shell (H + 2t) x (W + 2t), insulation face
 * between, as the DW round DSQ2RD) from x = -2 to 0, the faceted transition over L (shell and liner), then the oval
 * A x a DW end. ends: [oval].
 */
function buildDwOvalSq2rd(main: OvalSz, W: number, H: number, L: number, t: number, conn: DwElbowConn, m: DwOvalMats) {
  const kmL = ovalKit(main.A, main.a);
  const kmO = ovalKit(main.A + 2 * t, main.a + 2 * t);
  const group = new THREE.Group();
  const S = segsOf(kmO);
  const ho = H + 2 * t;
  const wo = W + 2 * t;
  const big = Math.max(ho, wo);
  const wall = Math.max(0.05, big * 0.006);
  const ribA = ribOf(kmO);
  const rib = Math.min(0.34, 0.04 + big * 0.012);
  group.add(new THREE.Mesh(sq2ovalGeo(wo, ho, kmO.F, kmO.R0, L), m.outer.metal));
  group.add(new THREE.Mesh(sq2ovalGeo(W, H, kmL.F, kmL.R0, L), m.liner));
  group.add(new THREE.Mesh(rectTubeGeo(wo, ho, -COLLAR, 0), m.outer.metal));
  group.add(new THREE.Mesh(rectTubeGeo(W, H, -COLLAR, 0), m.liner));
  // the open rectangular face: shell and liner cut edges (metal) and the insulation between them
  group.add(new THREE.Mesh(rectRing(ho, wo, ho - 2 * wall, wo - 2 * wall, -COLLAR - 0.002), m.outer.metal));
  group.add(new THREE.Mesh(rectRing(H + 2 * wall, W + 2 * wall, H, W, -COLLAR - 0.002), m.outer.metal));
  group.add(new THREE.Mesh(rectRing(ho - 2 * wall, wo - 2 * wall, H + 2 * wall, W + 2 * wall, -COLLAR + 0.03), m.insulCut));
  // seam where the transition meets the rectangular collar, a little proud of the shell
  const k = rib * 0.35;
  const hh = ho / 2 + k;
  const ww = wo / 2 + k;
  const per = 2 * (hh + ww);
  group.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(
        new OsCurve((u, v) => {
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
  group.add(new THREE.Mesh(new THREE.TubeGeometry(new kmO.Loop(kmO.R0 + ribA * 0.2, L), S, ribA * 0.8, 8, true), m.outer.seam));
  const off = COLLAR + (conn === "flange" ? FLANGE_T : STICK_OUT);
  const f = teeEndFrame(new THREE.Vector3(L + off, 0, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1));
  buildEnd(f, kmL, kmO, conn, m);
  group.add(f);
  return { group, ends: [f], kits: [{ kL: kmL, kO: kmO }], kO: kmO };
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

export default function DoubleWallOvalOffset3D({
  onClose,
  initialType = "os",
  initialIns = 1,
  initialConn = "slip",
}: {
  onClose: () => void;
  initialType?: DwOOsType;
  initialIns?: DwIns;
  initialConn?: DwElbowConn;
}) {
  const host = useRef<HTMLDivElement>(null);
  const caption = useRef<HTMLDivElement>(null);
  const api = useRef<{
    set: (sz: OvalSz, t: DwIns, kind: DwOOsType, c: DwElbowConn, off: number, W: number, H: number) => void;
    setTopInset: (px: number) => void;
    reset: () => void;
    play: () => void;
  } | null>(null);
  const [play, setPlay] = useState<PlayState>("idle");
  const [kind, setKind] = useState<DwOOsType>(initialType);
  const [wantOffset, setWantOffset] = useState(8);
  const [wantW, setWantW] = useState(36);
  const [wantH, setWantH] = useState(20);
  const [A, setA] = useState(DEFAULT_SZ.A);
  const [minor, setMinor] = useState(DEFAULT_SZ.a);
  const [ins, setIns] = useState<DwIns>(initialIns);
  const [connection, setConnection] = useState<DwElbowConn>(initialConn);
  const [step, setStep] = useState(0);
  const [failed, setFailed] = useState(false);
  const [hint, setHint] = useState(true);
  const spec = DW_OOSS[kind];

  const main: OvalSz = { A, a: minor };
  const majors = OVAL_MAJORS;
  const minors = ovalMinorsFor(A);
  const pickA = (d: number) => {
    setA(d);
    const ms = ovalMinorsFor(d);
    if (!ms.includes(minor)) setMinor(ms.reduce((b, m) => (Math.abs(m - minor) < Math.abs(b - minor) ? m : b), ms[0]));
  };
  const snapN = (want: number, list: number[]) => list.reduce((b, x) => (Math.abs(x - want) < Math.abs(b - want) ? x : b), list[0]);
  const offList = Array.from({ length: A }, (_, i) => i + 1);
  const OFF = Math.min(Math.max(1, wantOffset), A);
  const wList = ovalRectWs(A);
  const hList = ovalRectHs(minor);
  const rectW = snapN(wantW, wList);
  const rectH = snapN(wantH, hList);
  const L = spec.sq ? ovalSq2rdL(Math.max(rectW, rectH) - A).L : 2 * A;
  const diff = Math.max(rectW, rectH) - A;
  const sqAssumed = spec.sq && ovalSq2rdL(diff).assumed;
  const size = ovalSize(A, minor);
  const gauge = dwFittingGauge(spec.sq ? Math.max(rectW, rectH) : (size?.D ?? Math.round((2 * (A - minor) + Math.PI * minor) / Math.PI)));

  // Follow a deep link change (back / forward).
  useEffect(() => setKind(initialType), [initialType]);
  useEffect(() => setIns(initialIns), [initialIns]);
  useEffect(() => setConnection(initialConn), [initialConn]);
  // Keep the address on what is shown (replace, so the back button still closes the model).
  useEffect(() => {
    if (location.hash.startsWith(DW_OOS_3D_HASH)) history.replaceState(history.state, "", location.pathname + location.search + dwOosHash(kind, ins, connection));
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
    const view = new THREE.Vector3(0.35, 0.3, 1); // set per type in build()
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

    let cur = { inl: DEFAULT_SZ, t: 1 as DwIns, kind: "os" as DwOOsType, c: "slip" as DwElbowConn, off: 8, W: 36, H: 20 };
    const build = () => {
      if (model) {
        scene.remove(model);
        disposeGroup(model);
      }
      const { inl, t, kind: k, c, off: OFFS, W, H } = cur;
      const sq = DW_OOSS[k].sq;
      const r = sq ? buildDwOvalSq2rd(inl, W, H, ovalSq2rdL(Math.max(W, H) - inl.A).L, t, c, mats) : buildDwOvalOs(inl, OFFS, t, c, mats);
      const kO = r.kO;
      if (sq) view.set(0.85, 0.42, 0.75);
      else view.set(0.22, 0.3, 1);

      spangle.repeat.set(Math.max(2, Math.round(kO.perimeter(kO.R0) / 10)), TEX_LENGTH / 10);
      steps = [];
      bases = new Map();
      allScrews = [];
      const pause: Step = { ms: SLIDE_PAUSE, cap: -1 };
      const move = (obj: THREE.Object3D, delta: number) => {
        if (!bases.has(obj)) bases.set(obj, obj.position.x);
        return { obj, delta };
      };
      // The connection goes on the oval ends: OS both, SQ2RD the oval end only (as the DW round offset).
      const slipMoves: { obj: THREE.Object3D; delta: number }[][] = [[], [], []];
      const slipScrews: ScrewItem[][] = [[], []];
      const flMoves: { obj: THREE.Object3D; delta: number }[] = [];
      const flScrews: ScrewItem[] = [];
      r.ends.forEach((f, i) => {
        const { kL, kO } = r.kits[i];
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
          allScrews.push(...innerS.items, ...outerS.items);
          slipMoves[0].push(move(D, stopI - gap));
          slipScrews[0].push(...innerS.items);
          slipMoves[1].push(move(dO, -back));
          slipScrews[1].push(...outerS.items);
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
          allScrews.push(...fS.items);
          flMoves.push(move(B, -S), move(gasket, -S / 2));
          flScrews.push(...fS.items);
        }
      });
      if (c === "slip") {
        steps = [
          { ms: 2000, cap: 1, moves: slipMoves[0] },
          { ...pause, cap: 2 },
          { ms: 2200, cap: 2, screws: slipScrews[0] },
          { ...pause, cap: 3 },
          { ms: 1800, cap: 3, moves: slipMoves[1] },
          { ...pause, cap: 4 },
          { ms: 2200, cap: 4, screws: slipScrews[1] },
        ];
      } else if (c === "flange") {
        steps = [
          { ms: 1900, cap: 1, moves: flMoves },
          { ...pause, cap: 2 },
          { ms: 2400, cap: 2, screws: flScrews },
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
        `3D double wall oval ${DW_OOSS[k].name.toLowerCase()}, solid liner, ${inl.A} by ${inl.a} inches inside, ${t} inch insulation, ${c === "none" ? "no connection" : c === "slip" ? "slip joint" : "flanged"}. Drag to turn, pinch to zoom.`,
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
      set: (inl, t, k, c, offs, W, H) => {
        if (model && inl.A === cur.inl.A && inl.a === cur.inl.a && offs === cur.off && W === cur.W && H === cur.H && t === cur.t && k === cur.kind && c === cur.c) return;
        cur = { inl, t, kind: k, c, off: offs, W, H };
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
    api.current?.set(main, ins, kind, connection, OFF, rectW, rectH);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [A, minor, OFF, rectW, rectH, ins, kind, connection]);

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

  const noneText = spec.sq
    ? `Solid liner. SQ2RD (double wall): rectangular W × H (${rectW}×${rectH} inside, plain open 2″ end*, insulation showing between liner and shell) to oval A × a (${szText(main)}) with its 2″ end. Corners fan in flat triangles to the oval's rounded ends, flat panels to its flats. Table “A” = largest of H or W − A* (the print says round diameter; read as the oval's major A) = ${diff}″, so L = ${L}″${sqAssumed ? " (below 3″, assumed)*" : ""}. Outer shell +2 × ${ins}″ insulation*.`
    : `Solid liner. OS (double wall): oval A × a (${szText(main)}) inside both ends, 2″ ends. A straight angled middle, mitred at both ends, shifts the centreline ${OFF}″ across the minor a*. L = A × 2 = ${L}″ between the 2″ ends. Outer shell +2 × ${ins}″ insulation*. 2″ outer collars, the inner collar 2″ past each.`;
  const info = connection === "none" ? { title: spec.name, text: noneText } : STEPS[connection][step];
  const radio = "btn-raised btn-raised-sm h-10 rounded-[0.65rem] font-display text-lg leading-none short:h-8";
  const label = "text-[11px] font-medium tracking-wide text-muted uppercase";

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-gradient-to-b from-[#eef2f6] to-[#bcc7d3]" role="dialog" aria-modal="true" aria-label="3D model: double wall oval offset and square to oval transition">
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
        <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="Oval offset type">
          <span className={`${label} col-span-2 -mb-1`}>Type · {spec.short}</span>
          {DW_OOS_TYPES.map((k) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={kind === k}
              aria-label={DW_OOSS[k].name}
              onClick={() => setKind(k)}
              className="btn-raised btn-raised-sm flex h-12 min-w-0 flex-col items-center justify-center gap-0.5 rounded-[0.65rem] px-1 font-display text-lg leading-none short:h-9"
            >
              {DW_OOSS[k].code}
              <span className="font-sans text-[10px] leading-none font-medium tracking-wider uppercase opacity-75">{DW_OOSS[k].short}</span>
            </button>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1.5" data-testid="dw-oval-offset-sizes">
          {spec.sq ? (
            <>
            <label key="w" className="flex min-w-0 flex-col">
              <span className="truncate text-[11px] font-medium tracking-wide text-muted">W · width</span>
              <select
                value={rectW}
                onChange={(e) => setWantW(Number(e.target.value))}
                aria-label="W · width"
                className="btn-raised btn-raised-sm mt-1 h-10 min-w-0 rounded-[0.65rem] px-2 font-display text-lg short:h-9"
              >
                {wList.map((d) => (
                  <option key={d} value={d}>
                    {d}″
                  </option>
                ))}
              </select>
            </label>
            <label key="h" className="flex min-w-0 flex-col">
              <span className="truncate text-[11px] font-medium tracking-wide text-muted">H · height</span>
              <select
                value={rectH}
                onChange={(e) => setWantH(Number(e.target.value))}
                aria-label="H · height"
                className="btn-raised btn-raised-sm mt-1 h-10 min-w-0 rounded-[0.65rem] px-2 font-display text-lg short:h-9"
              >
                {hList.map((d) => (
                  <option key={d} value={d}>
                    {d}″
                  </option>
                ))}
              </select>
            </label>
            </>
          ) : (
            <label key="off" className="flex min-w-0 flex-col">
              <span className="truncate text-[11px] font-medium tracking-wide text-muted">OFFSET</span>
              <select
                value={OFF}
                onChange={(e) => setWantOffset(Number(e.target.value))}
                aria-label="OFFSET"
                className="btn-raised btn-raised-sm mt-1 h-10 min-w-0 rounded-[0.65rem] px-2 font-display text-lg short:h-9"
              >
                {offList.map((d) => (
                  <option key={d} value={d}>
                    {d}″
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
              {spec.sq ? `${rectW}×${rectH} → ${szText(main)} · L ${L}″*` : `${szText(main)} · L ${L}″ · offset ${OFF}″`}
            </b>
          </p>
          <p className="truncate">
            {spec.sq ? `OD ${rectW + 2 * ins}×${rectH + 2 * ins} → ${A + 2 * ins}×${minor + 2 * ins}*` : `OD ${A + 2 * ins}×${minor + 2 * ins}*`}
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
