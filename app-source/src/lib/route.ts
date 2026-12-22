import { useEffect, useState } from "react";

/**
 * Tiny hash router (works on GitHub Pages with no server config; the phone's back button walks the history).
 *   ""                         homepage (the Spiral Systems website front page, src/home/home-page.tsx)
 *   "#/catalog"                catalog home (the four tabs + Submittal Sheets); was "" before the homepage
 *   "#/single-wall/round"      Single Wall Duct · Round catalog sheets
 *   "#/single-wall/round/3d"   same, with the 3D model open on top
 *   "#/single-wall/oval"       Single Wall Duct · Oval gauge charts
 *   "#/single-wall/oval/3d"    same, with the oval 3D model open on top
 *   "#/single-wall-fittings/round"            Single Wall Fittings · Round sheets (View 3D Model -> the model list)
 *   "#/single-wall-fittings/round/3d"         list of fitting 3D models
 *   "#/single-wall-fittings/round/3d/e90"     same, with the gored 90° elbow (E90) 3D model open on top
 *   "#/single-wall-fittings/round/3d/ds90"    same, with the die-stamped 90° elbow 3D model open on top
 *   "#/single-wall-fittings/round/3d/me90"    same, with the mitered 90° elbow (ME90 / MEV90) 3D model open on top
 *   "#/single-wall-fittings/round/3d/bt90"    same, with the 90° bullhead tee (BT90 / BTV90) 3D model open on top
 *   "#/single-wall-fittings/round/3d/tee"     same, with the tees & crosses 3D model open on top (T90 shown);
 *   "#/single-wall-fittings/round/3d/tee?type=rt90"   ... opened on that type (t90, rt90, c180 or rc180)
 *   "#/single-wall-fittings/round/3d/ctee"    same, with the conical tees & crosses 3D model open on top (CT90 shown);
 *   "#/single-wall-fittings/round/3d/ctee?type=rct90" ... opened on that type (ct90, rct90, cc180 or rcc180)
 *   "#/single-wall-fittings/round/3d/lat"     same, with the laterals 3D model open on top (L45 shown);
 *   "#/single-wall-fittings/round/3d/lat?type=rl45"   ... opened on that type (l45, rl45, lc45 or rlc45)
 *   "#/single-wall-fittings/round/3d/tap"     same, with the straight & conical taps 3D model open on top (SST90 shown);
 *   "#/single-wall-fittings/round/3d/tap?type=st90"   ... opened on that type (sst90, ct90s, st90 or ct90)
 *   "#/single-wall-fittings/round/3d/ltap"    same, with the lateral taps 3D model open on top (LST45 shown);
 *   "#/single-wall-fittings/round/3d/ltap?type=lt45"  ... opened on that type (lst45 or lt45)
 *   "#/single-wall-fittings/round/3d/red"     same, with the reducers 3D model open on top (CR shown);
 *   "#/single-wall-fittings/round/3d/red?type=er"     ... opened on that type (cr or er)
 *   "#/single-wall-fittings/round/3d/cap"     same, with the couplings, caps & collars 3D model open on top (PC shown);
 *   "#/single-wall-fittings/round/3d/cap?type=bm"     ... opened on that type (pc, fc, ec, sc or bm)
 *   "#/single-wall-fittings/round/3d/wye"     same, with the wye & reducing wye 3D model open on top (Y45 shown);
 *   "#/single-wall-fittings/round/3d/wye?type=ry45"   ... opened on that type (y45 or ry45)
 *   "#/single-wall-fittings/round/3d/os"      same, with the offset & square to round 3D model open on top (OS shown);
 *   "#/single-wall-fittings/round/3d/os?type=sq2rd"   ... opened on that type (os or sq2rd)
 *   "#/single-wall-fittings/round/3d/hanger"  same, with the clam shell hangers 3D model open on top (Whole shown);
 *   "#/single-wall-fittings/round/3d/hanger?type=half"   ... opened on that type (whole or half)
 *   "#/single-wall-fittings/round/3d/grille"  same, with the grille taps 3D model open on top (GT shown);
 *   "#/single-wall-fittings/round/3d/grille?type=gts"   ... opened on that type (gt, gts or gti)
 *   "#/single-wall-fittings/oval"             Single Wall Fittings · Oval sheets (View 3D Model -> the oval model list)
 *   "#/single-wall-fittings/oval/3d"          list of oval fitting 3D models
 *   "#/single-wall-fittings/oval/3d/elbow"    same, with the oval elbows 3D model open on top (90HB5, hard bend shown);
 *   "#/single-wall-fittings/oval/3d/elbow?type=60hb3&bend=easy"   ... opened on that type (90hb5, 60hb3, 45hb3 or 30hb2)
 *   "#/single-wall-fittings/oval/3d/miter"    same, with the oval mitered elbow (02PV90 H) open; "?bend=easy" for 02PV90 E
 *   "#/single-wall-fittings/oval/3d/tee"      same, with the oval tees & crosses 3D model open on top (0T90 shown);
 *   "#/single-wall-fittings/oval/3d/tee?type=0rt90"   ... opened on that type (0t90, 0rt90, 0c180 or 0rc180)
 *   "#/single-wall-fittings/oval/3d/conical-tee"   same, with the oval conical tees & crosses open on top (OCT90 shown);
 *   "#/single-wall-fittings/oval/3d/conical-tee?type=orct90"   ... opened on that type (oct90, orct90, occ180 or orcc180)
 *   "#/single-wall-fittings/oval/3d/low-loss-tee"   same, with the oval low-loss tees & crosses open on top (OT90-L shown);
 *   "#/single-wall-fittings/oval/3d/low-loss-tee?type=ort90-l"   ... opened on that type (ot90-l, ort90-l, oc180-l or orc180-l)
 *   "#/single-wall-fittings/oval/3d/lateral"   same, with the oval laterals open on top (OL45 shown);
 *   "#/single-wall-fittings/oval/3d/lateral?type=orl45"   ... opened on that type (ol45, orl45, olc45 or orlc45)
 *   "#/single-wall-fittings/oval/3d/reducer"   same, with the oval reducers open on top (CR shown);
 *   "#/single-wall-fittings/oval/3d/reducer?type=er"   ... opened on that type (cr or er)
 *   "#/single-wall-fittings/oval/3d/wye"   same, with the oval wyes open on top (Y45 shown);
 *   "#/single-wall-fittings/oval/3d/wye?type=ry45"   ... opened on that type (y45 or ry45)
 *   "#/single-wall-fittings/oval/3d/coupling"   same, with the oval couplings & ends open on top (PC shown);
 *   "#/single-wall-fittings/oval/3d/coupling?type=bm"   ... opened on that type (pc, fc, oec, of or bm)
 *   "#/single-wall-fittings/oval/3d/offset"   same, with the oval offset & square-to-oval open on top (OS shown);
 *   "#/single-wall-fittings/oval/3d/offset?type=sq2rd"   ... opened on that type (os or sq2rd)
 *                                             and bend (hard or easy)
 *   "#/double-wall/round"      Double Wall Duct · Round catalog sheets (sheet 1, Stock Pipe and Fittings construction; sheets 2-3, gauge tables)
 *   "#/double-wall/oval"        Double Wall Duct · Oval catalog sheets (sheets 1-2, gauge charts; sheet 3, spiral / long-seam pipe)
 *   "#/double-wall/oval/3d"     same, with the double wall oval duct 3D model open on top; ?type=, ins=, conn= as the round model, pipe=longseam
 *   "#/double-wall/round/3d"   same, with the double wall spiral pipe 3D model open on top (Solid / Solid, 1" insulation);
 *   "#/double-wall/round/3d?type=sp&ins=2&conn=flange"   ... opened on that type (ss = Solid / Solid, sp = Solid / Perforated),
 *                                             insulation thickness (1, 2 or 3 inch) and connection (coupling = default,
 *                                             flange or none)
 *   "#/double-wall-fittings/round"   Double Wall Fittings · Round sheets (sheet 1, Gored Elbows; sheet 2, Mitered
 *                                             Elbows; View 3D Model -> the model list)
 *   "#/double-wall-fittings/round/3d"         list of double wall fitting 3D models
 *   "#/double-wall-fittings/round/3d/elbow"   same, with the double wall gored elbow 3D model open on top (DE90,
 *                                             1" insulation, slip joint; fittings always have a solid liner);
 *   "#/double-wall-fittings/round/3d/elbow?type=de45&ins=2&conn=flange"   ... opened on that elbow (de90, de60, de45
 *                                             or de30), insulation (1, 2 or 3 inch) and connection (slip = default,
 *                                             flange or none; coupling also means slip). An old shells= is ignored.
 *   "#/double-wall-fittings/round/3d/miter"   same, with the double wall mitered elbow 3D model open on top (DMEV90,
 *                                             1" insulation, slip joint; solid liner);
 *   "#/double-wall-fittings/round/3d/miter?type=d3p90h&ins=2&conn=flange"   ... opened on that elbow (dmev90, dme90,
 *                                             d3p90 or d3p90h), insulation and connection as the gored elbows
 *   "#/double-wall-fittings/round/3d/bullhead"   same, with the double wall bullhead tee 3D model open on top (DBT90,
 *                                             1" insulation, slip joint; solid liner);
 *   "#/double-wall-fittings/round/3d/bullhead?type=dbtv90&ins=2&conn=flange"   ... opened on that tee (dbt90 or
 *                                             dbtv90), insulation and connection as the gored elbows
 *   "#/double-wall-fittings/round/3d/tee"   same, with the double wall tees & crosses 3D model open on top (DT90,
 *                                             1" insulation, slip joint; solid liner);
 *   "#/double-wall-fittings/round/3d/tee?type=drc180&ins=2&conn=flange"   ... opened on that tee or cross (dt90,
 *                                             drt90, dc180 or drc180), insulation and connection as the gored elbows
 *   "#/double-wall-fittings/round/3d/conical"   same, with the double wall conical tees & crosses 3D model open on top
 *                                             (DCT90, 1" insulation, slip joint; solid liner);
 *   "#/double-wall-fittings/round/3d/conical?type=drcc180&ins=3&conn=flange"   ... opened on that tee or cross (dct90,
 *                                             drct90, dcc180 or drcc180), insulation and connection as the gored elbows
 *   "#/double-wall-fittings/round/3d/lateral"   same, with the double wall laterals 3D model open on top (DL45, 1"
 *                                             insulation, slip joint; solid liner);
 *   "#/double-wall-fittings/round/3d/lateral?type=drlc45&ins=3&conn=flange"   ... opened on that lateral (dl45, drl45,
 *                                             dlc45 or drlc45), insulation and connection as the gored elbows
 *   "#/double-wall-fittings/round/3d/tap"   same, with the double wall straight & conical taps 3D model open on top
 *                                             (DSST90, 1" insulation, slip joint; solid liner);
 *   "#/double-wall-fittings/round/3d/tap?type=dcnt90&ins=3&conn=flange"   ... opened on that tap (dsst90, dsct90,
 *                                             dst90 or dcnt90), insulation and connection as the gored elbows
 *   "#/double-wall-fittings/round/3d/lateral-tap"   same, with the double wall lateral taps 3D model open on top
 *                                             (DLST45, 1" insulation, slip joint; solid liner);
 *   "#/double-wall-fittings/round/3d/lateral-tap?type=dlt45&ins=3&conn=flange"   ... opened on that tap (dlst45 or
 *                                             dlt45; lt45 = dlt45), insulation and connection as the gored elbows
 *   "#/double-wall-fittings/round/3d/reducer"   same, with the double wall reducers 3D model open on top (DCR, 1"
 *                                             insulation, slip joint)
 *   "#/double-wall-fittings/round/3d/reducer?type=der&ins=2&conn=flange"   ... opened on that reducer (dcr or der)
 *   "#/double-wall-fittings/oval"            Double Wall Fittings · Oval sheets (sheet 1, Concentric and Eccentric Reducer;
 *                                             View 3D Model -> the double wall oval model list)
 *   "#/double-wall-fittings/oval/3d"         list of double wall oval fitting 3D models
 *   "#/double-wall-fittings/oval/3d/reducer" same, with the double wall oval reducers 3D model open on top (DCR, 1"
 *                                             insulation, slip joint)
 *   "#/double-wall-fittings/oval/3d/reducer?type=der&ins=2&conn=flange"   ... opened on that reducer (dcr or der),
 *                                             insulation and connection as the round double wall fittings
 *   "#/double-wall-fittings/oval/3d/miter"   same, with the double wall oval mitered elbow 3D model open on top
 *                                             (02PV90 H, hard bend, 1" insulation, slip joint); "?bend=easy" or
 *                                             "?type=e" for 02PV90 E ("?type=h" for 02PV90 H)
 *   "#/double-wall/round/3d/elbow(?...)"   old link (first published on the duct page): replaced by the fittings link
 *                                             above, same query
 */
export type Route =
  | { page: "home" }
  | { page: "site"; site: SitePage }
  | { page: "catalog" }
  | { page: "sw-round"; model3d: boolean }
  | { page: "sw-oval"; model3d: boolean }
  | { page: "dw-round"; model3d: boolean; dwType: DwType; dwIns: DwIns; dwConn: DwConn }
  | { page: "dw-oval"; model3d: boolean; dwType: DwType; dwIns: DwIns; dwConn: DwConn; dwPipe: DwOvalPipe }
  | { page: "dwf-round" }
  | { page: "dwf-models"; model3d: "elbow" | "miter" | "bullhead" | "tee" | "conical" | "lateral" | "tap" | "ltap" | "lowloss" | "reducer" | "couplings" | "wye" | "offset" | null; dwOs: { type: DwOsType; ins: DwIns; conn: DwElbowConn }; dwWye: { type: DwWyeType; ins: DwIns; conn: DwElbowConn }; dwCap: { type: DwCapType; ins: DwIns }; dwRed: { type: DwRedType; ins: DwIns; conn: DwElbowConn }; dwElbow: { type: DwElbowType; ins: DwIns; conn: DwElbowConn }; dwMiter: { type: DwMiterType; ins: DwIns; conn: DwElbowConn }; dwBull: { type: DwBullType; ins: DwIns; conn: DwElbowConn }; dwTee: { type: DwTeeType; ins: DwIns; conn: DwElbowConn }; dwCone: { type: DwConeType; ins: DwIns; conn: DwElbowConn }; dwLat: { type: DwLatType; ins: DwIns; conn: DwElbowConn }; dwTap: { type: DwTapType; ins: DwIns; conn: DwElbowConn }; dwLtap: { type: DwLtapType; ins: DwIns; conn: DwElbowConn }; dwLl: { type: DwLlType; ins: DwIns; conn: DwElbowConn } }
  | { page: "dwf-oval" }
  | { page: "dwfo-models"; model3d: "red" | "elbow" | "miter" | "tee" | "con" | "ll" | "lat" | "wye" | "os" | "couplings" | null; dwRed: { type: DwRedType; ins: DwIns; conn: DwElbowConn }; dwOelbow: { type: DwOElbowType; bend: OvalBend; ins: DwIns; conn: DwElbowConn }; dwOtee: { type: DwOTeeType; ins: DwIns; conn: DwElbowConn }; dwOcon: { type: DwOConType; ins: DwIns; conn: DwElbowConn }; dwOlat: { type: DwOLatType; ins: DwIns; conn: DwElbowConn }; dwOwye: { type: DwOWyeType; ins: DwIns; conn: DwElbowConn }; dwOos: { type: DwOOsType; ins: DwIns; conn: DwElbowConn }; dwOcap: { type: DwOCapType; ins: DwIns }; dwOmiter: { bend: OvalBend; ins: DwIns; conn: DwElbowConn }; dwOll: { type: DwLlType; ins: DwIns; conn: DwElbowConn } }
  | { page: "swf-round" }
  | { page: "swf-oval" }
  | { page: "swfo-models"; model3d: "elbow" | "miter" | "tee" | "ctee" | "lltee" | "lat" | "red" | "wye" | "cap" | "offset" | null; ovalElbowType?: OvalElbowType; bend?: OvalBend; ovalTeeType?: OvalTeeType; ovalCteeType?: OvalCteeType; ovalLlteeType?: OvalLlteeType; ovalLatType?: OvalLatType; ovalRedType?: OvalRedType; ovalWyeType?: OvalWyeType; ovalCapType?: OvalCapType; ovalOsType?: OvalOsType }
  | { page: "swf-models"; model3d: "e90" | "ds90" | "me90" | "bt90" | "tee" | "ctee" | "lat" | "tap" | "ltap" | "red" | "cap" | "wye" | "os" | "hanger" | "grille" | null; teeType?: TeeType; cteeType?: CteeType; latType?: LatType; tapType?: TapType; ltapType?: LtapType; redType?: RedType; capType?: CapType; wyeType?: WyeType; osType?: OsType; hangerType?: HangerType; grilleType?: GrilleType };

/** Double wall spiral pipe construction (sheet 1): Solid / Solid or Solid / Perforated (outer shell / inner liner). */
export const DW_TYPES = ["ss", "sp"] as const;
export type DwType = (typeof DW_TYPES)[number];
/** Double wall insulation thickness, inches (sheet 1: 1", 2" and 3", 1-1/2 lb density; 1" standard). */
export const DW_INS = [1, 2, 3] as const;
export type DwIns = (typeof DW_INS)[number];
/** Double wall pipe joint shown on the model: inner + outer couplings (standard slip joint; default), flanged, or none (layers only). */
export const DW_CONNS = ["coupling", "flange", "none"] as const;
export type DwConn = (typeof DW_CONNS)[number];
/** Double wall gored elbows (Double Wall Fittings sheet 1): DE90 5-piece, DE60 / DE45 3-piece, DE30 2-piece (one model, picked in the viewer). */
export const DW_ELBOW_TYPES = ["de90", "de60", "de45", "de30"] as const;
export type DwElbowType = (typeof DW_ELBOW_TYPES)[number];
/** Double wall mitered elbows (Double Wall Fittings sheet 2): DMEV90 2-piece with vanes, DME90 2-piece, D3P90 3-piece, D3P90H 3-piece with the B collar on top (one model, picked in the viewer). */
export const DW_MITER_TYPES = ["dmev90", "dme90", "d3p90", "d3p90h"] as const;
export type DwMiterType = (typeof DW_MITER_TYPES)[number];
/** Double wall bullhead tees (Double Wall Fittings sheet 3): DBT90, and DBTV90 with splitter vanes (one model, picked in the viewer). */
export const DW_BULL_TYPES = ["dbt90", "dbtv90"] as const;
export type DwBullType = (typeof DW_BULL_TYPES)[number];
/** Double wall tees & crosses (Double Wall Fittings sheet 4): DT90, DRT90 reducing, DC180 cross, DRC180 reducing cross (one model, picked in the viewer). */
export const DW_TEE_TYPES = ["dt90", "drt90", "dc180", "drc180"] as const;
export type DwTeeType = (typeof DW_TEE_TYPES)[number];
/** Double wall conical tees & crosses (Double Wall Fittings sheet 5): DCT90, DRCT90 reducing, DCC180 cross, DRCC180 reducing cross (one model, picked in the viewer). */
export const DW_CONE_TYPES = ["dct90", "drct90", "dcc180", "drcc180"] as const;
export type DwConeType = (typeof DW_CONE_TYPES)[number];
/** Double wall laterals (Double Wall Fittings sheet 6): DL45, DRL45 reducing, DLC45 lateral cross, DRLC45 reducing lateral cross (one model, picked in the viewer). */
export const DW_LL_TYPES = ["dot90l", "dort90l", "dot90-l", "dort90-l"] as const;
export type DwLlType = (typeof DW_LL_TYPES)[number];
export const DW_LAT_TYPES = ["dl45", "drl45", "dlc45", "drlc45"] as const;
export type DwLatType = (typeof DW_LAT_TYPES)[number];
/**
 * Double wall straight & conical taps (Double Wall Fittings sheet 7): DSST90 straight saddle tap, DSCT90 conical saddle
 * tap, DST90 straight tap and DCNT90 conical tap (no saddle). The sheet prints "DCT90" for both conical taps (and DCT90
 * is the conical tee on sheet 5), so the conical ones get their own ids here; the viewer shows the printed codes.
 */
export const DW_TAP_TYPES = ["dsst90", "dsct90", "dst90", "dcnt90"] as const;
export type DwTapType = (typeof DW_TAP_TYPES)[number];
/**
 * Double wall lateral taps (Double Wall Fittings sheet 8): DLST45 lateral saddle tap 45° and DLT45 lateral tap 45°,
 * saddle not included (the sheet prints "LT45"; shown as DLT45 per Brent, and ?type=lt45 still opens it).
 */
export const DW_LTAP_TYPES = ["dlst45", "dlt45"] as const;
export type DwLtapType = (typeof DW_LTAP_TYPES)[number];
/** Double wall reducers, round (Double Wall Fittings · Round sheet 9) and oval (Double Wall Fittings · Oval sheet 1): DCR concentric and DER eccentric (one model, picked in the viewer). */
/** Double wall round couplings and end cap (Double Wall Fittings · Round sheet 10): DPC pipe coupling, DFC fitting coupling, DEC end cap. */
/** Double wall round wyes (Double Wall Fittings · Round sheet 11): DY45 wye 45 and DRY45 reducing wye 45. */
export const DW_WYE_TYPES = ["dy45", "dry45"] as const;
export type DwWyeType = (typeof DW_WYE_TYPES)[number];
export const DW_OS_TYPES = ["dos", "dsq2rd"] as const;
export type DwOsType = (typeof DW_OS_TYPES)[number];
export const DW_CAP_TYPES = ["dpc", "dfc", "dec"] as const;
export type DwCapType = (typeof DW_CAP_TYPES)[number];
export const DW_RED_TYPES = ["dcr", "der"] as const;
export type DwRedType = (typeof DW_RED_TYPES)[number];
/** Double wall elbow end: slip joint (inner first, then outer; default), flange, or none (the elbow alone). */
export const DW_ELBOW_CONNS = ["slip", "flange", "none"] as const;
export type DwElbowConn = (typeof DW_ELBOW_CONNS)[number];

/** Tees & Crosses sheet types (one model, picked in the viewer). */
export const TEE_TYPES = ["t90", "rt90", "c180", "rc180"] as const;
export type TeeType = (typeof TEE_TYPES)[number];
/** Conical Tees and Conical Crosses sheet types (one model, picked in the viewer). */
export const CTEE_TYPES = ["ct90", "rct90", "cc180", "rcc180"] as const;
export type CteeType = (typeof CTEE_TYPES)[number];
/** Laterals sheet types (one model, picked in the viewer). */
export const LAT_TYPES = ["l45", "rl45", "lc45", "rlc45"] as const;
export type LatType = (typeof LAT_TYPES)[number];
/**
 * Straight and Conical Taps sheet types (one model, picked in the viewer). The sheet calls both conical ones "CT90", so
 * the conical saddle tap gets the id ct90s here; ct90 is the conical tap without a saddle.
 */
export const TAP_TYPES = ["sst90", "ct90s", "st90", "ct90"] as const;
export type TapType = (typeof TAP_TYPES)[number];
/** Lateral Taps sheet types (one model, picked in the viewer). */
export const LTAP_TYPES = ["lst45", "lt45"] as const;
export type LtapType = (typeof LTAP_TYPES)[number];
/** Concentric and Eccentric Reducer sheet types (one model, picked in the viewer). */
export const RED_TYPES = ["cr", "er"] as const;
export type RedType = (typeof RED_TYPES)[number];
/** Sheet 10 parts: pipe coupling, fitting coupling, end cap, start collar, bellmouth (one model, picked in the viewer). */
export const CAP_TYPES = ["pc", "fc", "ec", "sc", "bm"] as const;
export type CapType = (typeof CAP_TYPES)[number];
/** Sheet 11 types: wye 45° and reducing wye 45° (one model, picked in the viewer). */
export const WYE_TYPES = ["y45", "ry45"] as const;
export type WyeType = (typeof WYE_TYPES)[number];
/** Sheet 12 types: offset and square to round transition (one model, picked in the viewer). */
export const OS_TYPES = ["os", "sq2rd"] as const;
export type OsType = (typeof OS_TYPES)[number];
/** Sheet 13 types: whole and half clam shell hanger (one model, picked in the viewer). */
export const HANGER_TYPES = ["whole", "half"] as const;
export type HangerType = (typeof HANGER_TYPES)[number];
/** Sheet 15 types: grille tap, grille tap with saddle, grille tap installed (one model, picked in the viewer). */
export const GRILLE_TYPES = ["gt", "gts", "gti"] as const;
export type GrilleType = (typeof GRILLE_TYPES)[number];

/** Single Wall Oval Elbows sheet types (one model, picked in the viewer). */
export const OVAL_ELBOW_TYPES = ["90hb5", "60hb3", "45hb3", "30hb2"] as const;
export type OvalElbowType = (typeof OVAL_ELBOW_TYPES)[number];
export const DW_OELBOW_TYPES = ["d90hb5", "d60hb3", "d45hb3", "d30hb2"] as const;
export type DwOElbowType = (typeof DW_OELBOW_TYPES)[number];
export const DW_OTEE_TYPES = ["dt90", "drt90", "dc180", "drc180"] as const;
export type DwOTeeType = (typeof DW_OTEE_TYPES)[number];
/** Hard bend: R = 1.5 x A (turns across the major axis); easy bend: R = 1.5 x α (turns across the minor axis). */
/** Single Wall Oval Tees and Crosses sheet types (one model, picked in the viewer). */
export const OVAL_TEE_TYPES = ["0t90", "0rt90", "0c180", "0rc180"] as const;
export type OvalTeeType = (typeof OVAL_TEE_TYPES)[number];
/** Single Wall Oval Conical Tees and Conical Crosses sheet types (one model, picked in the viewer). */
export const OVAL_CTEE_TYPES = ["oct90", "orct90", "occ180", "orcc180"] as const;
export type OvalCteeType = (typeof OVAL_CTEE_TYPES)[number];
/** Single Wall Oval Low-Loss Tees and Crosses sheet types (the sheet labels its crosses OT90-L / ORT90-L too; OC180-L / ORC180-L used). */
export const OVAL_LLTEE_TYPES = ["ot90-l", "ort90-l", "oc180-l", "orc180-l"] as const;
export type OvalLlteeType = (typeof OVAL_LLTEE_TYPES)[number];
/** Single Wall Oval Laterals sheet types (one model, picked in the viewer). */
export const OVAL_LAT_TYPES = ["ol45", "orl45", "olc45", "orlc45"] as const;
export type OvalLatType = (typeof OVAL_LAT_TYPES)[number];
/** Single Wall Oval Concentric and Eccentric Reducer sheet types (one model, picked in the viewer). */
export const OVAL_RED_TYPES = ["cr", "er"] as const;
export type OvalRedType = (typeof OVAL_RED_TYPES)[number];
/** Single Wall Oval Wye and Reducing Wye sheet types (one model, picked in the viewer). */
export const OVAL_WYE_TYPES = ["y45", "ry45"] as const;
export type OvalWyeType = (typeof OVAL_WYE_TYPES)[number];
/** Single Wall Oval couplings & ends sheet types (pipe / fitting coupling, end cap, flange, bell mouth; one model). */
export const OVAL_CAP_TYPES = ["pc", "fc", "oec", "of", "bm"] as const;
export type OvalCapType = (typeof OVAL_CAP_TYPES)[number];
/** Single Wall Oval Offset and Square-to-Round Transition sheet types (one model, picked in the viewer). */
export const OVAL_OS_TYPES = ["os", "sq2rd"] as const;
export type OvalOsType = (typeof OVAL_OS_TYPES)[number];
export const OVAL_BENDS = ["hard", "easy"] as const;
export type OvalBend = (typeof OVAL_BENDS)[number];

/** Catalog home (the four tabs). The app's start page ("" / no hash) is the homepage. */
export const CATALOG_HASH = "#/catalog";
/** Spiral Systems website pages (mockup: the one-page homepage split into five pages). Home is "" / "#/" as before. */
export type SitePage = "home" | "products" | "about" | "submittals" | "contact";
export const SITE_HOME_HASH = "#/";
export const SITE_PRODUCTS_HASH = "#/products";
export const SITE_ABOUT_HASH = "#/about";
export const SITE_SUBMITTALS_HASH = "#/submittals";
export const SITE_CONTACT_HASH = "#/contact";
export const SW_ROUND_HASH = "#/single-wall/round";
export const SW_ROUND_3D_HASH = "#/single-wall/round/3d";
export const SW_OVAL_HASH = "#/single-wall/oval";
export const SW_OVAL_3D_HASH = "#/single-wall/oval/3d";
export const DW_ROUND_HASH = "#/double-wall/round";
export const DW_ROUND_3D_HASH = "#/double-wall/round/3d";
/** Deep link to the double wall pipe model (Solid / Solid, 1" insulation, coupling is the default, so it gets the plain link). */
export const dwRoundHash = (t: DwType = "ss", ins: DwIns = 1, conn: DwConn = "coupling") => {
  const q = [t !== "ss" ? `type=${t}` : "", ins !== 1 ? `ins=${ins}` : "", conn !== "coupling" ? `conn=${conn}` : ""].filter(Boolean).join("&");
  return q ? `${DW_ROUND_3D_HASH}?${q}` : DW_ROUND_3D_HASH;
};
export const DW_OVAL_HASH = "#/double-wall/oval";
export const DW_OVAL_3D_HASH = "#/double-wall/oval/3d";
export const DW_OVAL_PIPES = ["spiral", "longseam"] as const;
export type DwOvalPipe = (typeof DW_OVAL_PIPES)[number];
/** Deep link to the double wall oval duct model (defaults left out: spiral pipe, Solid / Solid, 1" insulation, coupling). */
export const dwOvalHash = (t: DwType = "ss", ins: DwIns = 1, conn: DwConn = "coupling", pipe: DwOvalPipe = "spiral") => {
  const q = [t !== "ss" ? `type=${t}` : "", ins !== 1 ? `ins=${ins}` : "", conn !== "coupling" ? `conn=${conn}` : "", pipe !== "spiral" ? `pipe=${pipe}` : ""].filter(Boolean).join("&");
  return q ? `${DW_OVAL_3D_HASH}?${q}` : DW_OVAL_3D_HASH;
};
export const DWF_ROUND_HASH = "#/double-wall-fittings/round";
export const DWF_ROUND_3D_HASH = "#/double-wall-fittings/round/3d";
export const DW_ELBOW_3D_HASH = "#/double-wall-fittings/round/3d/elbow";
export const DW_MITER_3D_HASH = "#/double-wall-fittings/round/3d/miter";
export const DW_BULL_3D_HASH = "#/double-wall-fittings/round/3d/bullhead";
export const DW_TEE_3D_HASH = "#/double-wall-fittings/round/3d/tee";
export const DW_CONE_3D_HASH = "#/double-wall-fittings/round/3d/conical";
export const DW_LAT_3D_HASH = "#/double-wall-fittings/round/3d/lateral";
export const DW_TAP_3D_HASH = "#/double-wall-fittings/round/3d/tap";
export const DW_LTAP_3D_HASH = "#/double-wall-fittings/round/3d/lateral-tap";
export const DW_LL_3D_HASH = "#/double-wall-fittings/round/3d/low-loss-tee";
export const DW_WYE_3D_HASH = "#/double-wall-fittings/round/3d/wye";
/** Deep link to the double wall wye model (defaults left out: DY45, 1" insulation, slip joint). */
export const dwWyeHash = (t: DwWyeType = "dy45", ins: DwIns = 1, conn: DwElbowConn = "slip") => {
  const q = [t !== "dy45" ? `type=${t}` : "", ins !== 1 ? `ins=${ins}` : "", conn !== "slip" ? `conn=${conn}` : ""].filter(Boolean).join("&");
  return q ? `${DW_WYE_3D_HASH}?${q}` : DW_WYE_3D_HASH;
};
export const DW_OS_3D_HASH = "#/double-wall-fittings/round/3d/offset";
/** Deep link to the double wall offset / square to round model (defaults left out: DOS, 1" insulation, slip joint). */
export const dwOsHash = (t: DwOsType = "dos", ins: DwIns = 1, conn: DwElbowConn = "slip") => {
  const q = [t !== "dos" ? `type=${t}` : "", ins !== 1 ? `ins=${ins}` : "", conn !== "slip" ? `conn=${conn}` : ""].filter(Boolean).join("&");
  return q ? `${DW_OS_3D_HASH}?${q}` : DW_OS_3D_HASH;
};
export const DW_CAP_3D_HASH = "#/double-wall-fittings/round/3d/couplings";
/** Deep link to the double wall couplings / end cap model (defaults left out: DPC, 1" insulation). */
export const dwCapHash = (t: DwCapType = "dpc", ins: DwIns = 1) => {
  const q = [t !== "dpc" ? `type=${t}` : "", ins !== 1 ? `ins=${ins}` : ""].filter(Boolean).join("&");
  return q ? `${DW_CAP_3D_HASH}?${q}` : DW_CAP_3D_HASH;
};
export const DW_RED_3D_HASH = "#/double-wall-fittings/round/3d/reducer";
/** Deep link to the double wall round reducer model (defaults left out: DCR, 1" insulation, slip joint). */
export const dwRedHash = (t: DwRedType = "dcr", ins: DwIns = 1, conn: DwElbowConn = "slip") => {
  const q = [t !== "dcr" ? `type=${t}` : "", ins !== 1 ? `ins=${ins}` : "", conn !== "slip" ? `conn=${conn}` : ""].filter(Boolean).join("&");
  return q ? `${DW_RED_3D_HASH}?${q}` : DW_RED_3D_HASH;
};
export const DWF_OVAL_HASH = "#/double-wall-fittings/oval";
export const DWF_OVAL_3D_HASH = "#/double-wall-fittings/oval/3d";
export const DW_OCON_TYPES = ["doct90", "dorct90", "docc180", "dorcc180"] as const;
export type DwOConType = (typeof DW_OCON_TYPES)[number];
export const DW_OLAT_TYPES = ["dol45", "dorl45", "dolc45", "dorlc45"] as const;
export type DwOLatType = (typeof DW_OLAT_TYPES)[number];
export const DW_OWYE_TYPES = ["dy45", "dry45"] as const;
export type DwOWyeType = (typeof DW_OWYE_TYPES)[number];
export const DW_OOS_TYPES = ["os", "sq2rd"] as const;
export type DwOOsType = (typeof DW_OOS_TYPES)[number];
export const DW_OTEE_3D_HASH = "#/double-wall-fittings/oval/3d/tee";
/** Deep link to the double wall oval tee / cross model (defaults left out: DT90, 1" insulation, slip joint). */
export const dwOteeHash = (t: DwOTeeType = "dt90", ins: DwIns = 1, conn: DwElbowConn = "slip") => {
  const q = [t !== "dt90" ? `type=${t}` : "", ins !== 1 ? `ins=${ins}` : "", conn !== "slip" ? `conn=${conn}` : ""].filter(Boolean).join("&");
  return q ? `${DW_OTEE_3D_HASH}?${q}` : DW_OTEE_3D_HASH;
};
export const DW_OCON_3D_HASH = "#/double-wall-fittings/oval/3d/conical-tee";
/** Deep link to the double wall oval conical tee / conical cross model (defaults left out: DOCT90, 1" insulation, slip joint). */
export const dwOconHash = (t: DwOConType = "doct90", ins: DwIns = 1, conn: DwElbowConn = "slip") => {
  const q = [t !== "doct90" ? `type=${t}` : "", ins !== 1 ? `ins=${ins}` : "", conn !== "slip" ? `conn=${conn}` : ""].filter(Boolean).join("&");
  return q ? `${DW_OCON_3D_HASH}?${q}` : DW_OCON_3D_HASH;
};
export const DW_OLL_3D_HASH = "#/double-wall-fittings/oval/3d/low-loss";
/** Deep link to the double wall oval low-loss tees & crosses model (defaults left out: DOT90L, 1" insulation, slip joint). */
export const dwOllHash = (t: DwLlType = "dot90l", ins: DwIns = 1, conn: DwElbowConn = "slip") => {
  const q = [t !== "dot90l" ? `type=${t}` : "", ins !== 1 ? `ins=${ins}` : "", conn !== "slip" ? `conn=${conn}` : ""].filter(Boolean).join("&");
  return q ? `${DW_OLL_3D_HASH}?${q}` : DW_OLL_3D_HASH;
};
export const DW_OLAT_3D_HASH = "#/double-wall-fittings/oval/3d/lateral";
/** Deep link to the double wall oval laterals model (defaults left out: DOL45, 1" insulation, slip joint). */
export const dwOlatHash = (t: DwOLatType = "dol45", ins: DwIns = 1, conn: DwElbowConn = "slip") => {
  const q = [t !== "dol45" ? `type=${t}` : "", ins !== 1 ? `ins=${ins}` : "", conn !== "slip" ? `conn=${conn}` : ""].filter(Boolean).join("&");
  return q ? `${DW_OLAT_3D_HASH}?${q}` : DW_OLAT_3D_HASH;
};
export const DW_OWYE_3D_HASH = "#/double-wall-fittings/oval/3d/wye";
/** Deep link to the double wall oval wye / reducing wye model (defaults left out: DY45, 1" insulation, slip joint). */
export const dwOwyeHash = (t: DwOWyeType = "dy45", ins: DwIns = 1, conn: DwElbowConn = "slip") => {
  const q = [t !== "dy45" ? `type=${t}` : "", ins !== 1 ? `ins=${ins}` : "", conn !== "slip" ? `conn=${conn}` : ""].filter(Boolean).join("&");
  return q ? `${DW_OWYE_3D_HASH}?${q}` : DW_OWYE_3D_HASH;
};
export const DW_OCAP_TYPES = ["pc", "fc", "oec", "of", "bm"] as const;
export type DwOCapType = (typeof DW_OCAP_TYPES)[number];
export const DW_OCAP_3D_HASH = "#/double-wall-fittings/oval/3d/couplings";
/** Deep link to the double wall oval couplings / end cap / flange / bell mouth model (defaults left out: PC, 1" insulation). */
export const dwOcapHash = (t: DwOCapType = "pc", ins: DwIns = 1) => {
  const q = [t !== "pc" ? `type=${t}` : "", ins !== 1 ? `ins=${ins}` : ""].filter(Boolean).join("&");
  return q ? `${DW_OCAP_3D_HASH}?${q}` : DW_OCAP_3D_HASH;
};
export const DW_OOS_3D_HASH = "#/double-wall-fittings/oval/3d/offset";
/** Deep link to the double wall oval offset / square to oval model (defaults left out: OS, 1" insulation, slip joint). */
export const dwOosHash = (t: DwOOsType = "os", ins: DwIns = 1, conn: DwElbowConn = "slip") => {
  const q = [t !== "os" ? `type=${t}` : "", ins !== 1 ? `ins=${ins}` : "", conn !== "slip" ? `conn=${conn}` : ""].filter(Boolean).join("&");
  return q ? `${DW_OOS_3D_HASH}?${q}` : DW_OOS_3D_HASH;
};
export const DW_OELBOW_3D_HASH = "#/double-wall-fittings/oval/3d/elbow";
/** Deep link to the double wall oval elbow model (defaults left out: D90HB5, hard bend, 1" insulation, slip joint). */
export const dwOelbowHash = (t: DwOElbowType = "d90hb5", bend: OvalBend = "hard", ins: DwIns = 1, conn: DwElbowConn = "slip") => {
  const q = [t !== "d90hb5" ? `type=${t}` : "", bend !== "hard" ? `bend=${bend}` : "", ins !== 1 ? `ins=${ins}` : "", conn !== "slip" ? `conn=${conn}` : ""].filter(Boolean).join("&");
  return q ? `${DW_OELBOW_3D_HASH}?${q}` : DW_OELBOW_3D_HASH;
};
export const DW_OMITER_3D_HASH = "#/double-wall-fittings/oval/3d/miter";
/** Deep link to the double wall oval mitered elbow model (defaults left out: 02PV90 H hard bend, 1" insulation, slip joint). */
export const dwOmiterHash = (bend: OvalBend = "hard", ins: DwIns = 1, conn: DwElbowConn = "slip") => {
  const q = [bend !== "hard" ? `bend=${bend}` : "", ins !== 1 ? `ins=${ins}` : "", conn !== "slip" ? `conn=${conn}` : ""].filter(Boolean).join("&");
  return q ? `${DW_OMITER_3D_HASH}?${q}` : DW_OMITER_3D_HASH;
};
export const DW_ORED_3D_HASH = "#/double-wall-fittings/oval/3d/reducer";
/** Deep link to the double wall oval reducer model (defaults left out: DCR, 1" insulation, slip joint). */
export const dwOredHash = (t: DwRedType = "dcr", ins: DwIns = 1, conn: DwElbowConn = "slip") => {
  const q = [t !== "dcr" ? `type=${t}` : "", ins !== 1 ? `ins=${ins}` : "", conn !== "slip" ? `conn=${conn}` : ""].filter(Boolean).join("&");
  return q ? `${DW_ORED_3D_HASH}?${q}` : DW_ORED_3D_HASH;
};
/** Where the elbow model was first published (on the duct page); old links are sent on to DW_ELBOW_3D_HASH. */
const OLD_DW_ELBOW_3D_HASH = "#/double-wall/round/3d/elbow";
/** Deep link to the double wall gored elbow model (defaults left out: DE90, 1" insulation, slip joint). */
export const dwElbowHash = (t: DwElbowType = "de90", ins: DwIns = 1, conn: DwElbowConn = "slip") => {
  const q = [t !== "de90" ? `type=${t}` : "", ins !== 1 ? `ins=${ins}` : "", conn !== "slip" ? `conn=${conn}` : ""].filter(Boolean).join("&");
  return q ? `${DW_ELBOW_3D_HASH}?${q}` : DW_ELBOW_3D_HASH;
};
/** Deep link to the double wall mitered elbow model (defaults left out: DMEV90, 1" insulation, slip joint). */
export const dwMiterHash = (t: DwMiterType = "dmev90", ins: DwIns = 1, conn: DwElbowConn = "slip") => {
  const q = [t !== "dmev90" ? `type=${t}` : "", ins !== 1 ? `ins=${ins}` : "", conn !== "slip" ? `conn=${conn}` : ""].filter(Boolean).join("&");
  return q ? `${DW_MITER_3D_HASH}?${q}` : DW_MITER_3D_HASH;
};
/** Deep link to the double wall bullhead tee model (defaults left out: DBT90, 1" insulation, slip joint). */
export const dwBullHash = (t: DwBullType = "dbt90", ins: DwIns = 1, conn: DwElbowConn = "slip") => {
  const q = [t !== "dbt90" ? `type=${t}` : "", ins !== 1 ? `ins=${ins}` : "", conn !== "slip" ? `conn=${conn}` : ""].filter(Boolean).join("&");
  return q ? `${DW_BULL_3D_HASH}?${q}` : DW_BULL_3D_HASH;
};
/** Deep link to the double wall tees & crosses model (defaults left out: DT90, 1" insulation, slip joint). */
export const dwTeeHash = (t: DwTeeType = "dt90", ins: DwIns = 1, conn: DwElbowConn = "slip") => {
  const q = [t !== "dt90" ? `type=${t}` : "", ins !== 1 ? `ins=${ins}` : "", conn !== "slip" ? `conn=${conn}` : ""].filter(Boolean).join("&");
  return q ? `${DW_TEE_3D_HASH}?${q}` : DW_TEE_3D_HASH;
};
/** Deep link to the double wall conical tees & crosses model (defaults left out: DCT90, 1" insulation, slip joint). */
export const dwConeHash = (t: DwConeType = "dct90", ins: DwIns = 1, conn: DwElbowConn = "slip") => {
  const q = [t !== "dct90" ? `type=${t}` : "", ins !== 1 ? `ins=${ins}` : "", conn !== "slip" ? `conn=${conn}` : ""].filter(Boolean).join("&");
  return q ? `${DW_CONE_3D_HASH}?${q}` : DW_CONE_3D_HASH;
};
/** Deep link to the double wall low-loss tees & crosses model (defaults left out: DOT90L, 1" insulation, slip joint). */
export const dwLlHash = (t: DwLlType = "dot90l", ins: DwIns = 1, conn: DwElbowConn = "slip") => {
  const q = [t !== "dot90l" ? `type=${t}` : "", ins !== 1 ? `ins=${ins}` : "", conn !== "slip" ? `conn=${conn}` : ""].filter(Boolean).join("&");
  return q ? `${DW_LL_3D_HASH}?${q}` : DW_LL_3D_HASH;
};
/** Deep link to the double wall laterals model (defaults left out: DL45, 1" insulation, slip joint). */
export const dwLatHash = (t: DwLatType = "dl45", ins: DwIns = 1, conn: DwElbowConn = "slip") => {
  const q = [t !== "dl45" ? `type=${t}` : "", ins !== 1 ? `ins=${ins}` : "", conn !== "slip" ? `conn=${conn}` : ""].filter(Boolean).join("&");
  return q ? `${DW_LAT_3D_HASH}?${q}` : DW_LAT_3D_HASH;
};
/** Deep link to the double wall taps model (defaults left out: DSST90, 1" insulation, slip joint). */
export const dwTapHash = (t: DwTapType = "dsst90", ins: DwIns = 1, conn: DwElbowConn = "slip") => {
  const q = [t !== "dsst90" ? `type=${t}` : "", ins !== 1 ? `ins=${ins}` : "", conn !== "slip" ? `conn=${conn}` : ""].filter(Boolean).join("&");
  return q ? `${DW_TAP_3D_HASH}?${q}` : DW_TAP_3D_HASH;
};
/** Deep link to the double wall lateral taps model (defaults left out: DLST45, 1" insulation, slip joint). */
export const dwLtapHash = (t: DwLtapType = "dlst45", ins: DwIns = 1, conn: DwElbowConn = "slip") => {
  const q = [t !== "dlst45" ? `type=${t}` : "", ins !== 1 ? `ins=${ins}` : "", conn !== "slip" ? `conn=${conn}` : ""].filter(Boolean).join("&");
  return q ? `${DW_LTAP_3D_HASH}?${q}` : DW_LTAP_3D_HASH;
};
export const SWF_ROUND_HASH = "#/single-wall-fittings/round";
export const SWF_MODELS_HASH = "#/single-wall-fittings/round/3d";
export const SWF_E90_3D_HASH = "#/single-wall-fittings/round/3d/e90";
export const SWF_DS90_3D_HASH = "#/single-wall-fittings/round/3d/ds90";
export const SWF_ME90_3D_HASH = "#/single-wall-fittings/round/3d/me90";
export const SWF_BT90_3D_HASH = "#/single-wall-fittings/round/3d/bt90";
export const SWF_TEE_3D_HASH = "#/single-wall-fittings/round/3d/tee";
/** Deep link to one tee/cross type (T90 is the default, so it gets the plain link). */
export const teeHash = (t: TeeType) => (t === "t90" ? SWF_TEE_3D_HASH : `${SWF_TEE_3D_HASH}?type=${t}`);
export const SWF_CTEE_3D_HASH = "#/single-wall-fittings/round/3d/ctee";
/** Deep link to one conical tee/cross type (CT90 is the default, so it gets the plain link). */
export const cteeHash = (t: CteeType) => (t === "ct90" ? SWF_CTEE_3D_HASH : `${SWF_CTEE_3D_HASH}?type=${t}`);
export const SWF_LAT_3D_HASH = "#/single-wall-fittings/round/3d/lat";
/** Deep link to one lateral type (L45 is the default, so it gets the plain link). */
export const latHash = (t: LatType) => (t === "l45" ? SWF_LAT_3D_HASH : `${SWF_LAT_3D_HASH}?type=${t}`);
export const SWF_TAP_3D_HASH = "#/single-wall-fittings/round/3d/tap";
/** Deep link to one tap type (SST90 is the default, so it gets the plain link). */
export const tapHash = (t: TapType) => (t === "sst90" ? SWF_TAP_3D_HASH : `${SWF_TAP_3D_HASH}?type=${t}`);
export const SWF_LTAP_3D_HASH = "#/single-wall-fittings/round/3d/ltap";
/** Deep link to one lateral tap type (LST45 is the default, so it gets the plain link). */
export const ltapHash = (t: LtapType) => (t === "lst45" ? SWF_LTAP_3D_HASH : `${SWF_LTAP_3D_HASH}?type=${t}`);
export const SWF_RED_3D_HASH = "#/single-wall-fittings/round/3d/red";
/** Deep link to one reducer type (CR is the default, so it gets the plain link). */
export const redHash = (t: RedType) => (t === "cr" ? SWF_RED_3D_HASH : `${SWF_RED_3D_HASH}?type=${t}`);
export const SWF_CAP_3D_HASH = "#/single-wall-fittings/round/3d/cap";
/** Deep link to one sheet 10 part (PC is the default, so it gets the plain link). */
export const capHash = (t: CapType) => (t === "pc" ? SWF_CAP_3D_HASH : `${SWF_CAP_3D_HASH}?type=${t}`);
export const SWF_WYE_3D_HASH = "#/single-wall-fittings/round/3d/wye";
/** Deep link to one wye type (Y45 is the default, so it gets the plain link; ?type=y45 opens it too). */
export const wyeHash = (t: WyeType) => (t === "y45" ? SWF_WYE_3D_HASH : `${SWF_WYE_3D_HASH}?type=${t}`);
export const SWF_OS_3D_HASH = "#/single-wall-fittings/round/3d/os";
/** Deep link to one sheet 12 type (OS is the default, so it gets the plain link; ?type=os opens it too). */
export const osHash = (t: OsType) => (t === "os" ? SWF_OS_3D_HASH : `${SWF_OS_3D_HASH}?type=${t}`);
export const SWF_HANGER_3D_HASH = "#/single-wall-fittings/round/3d/hanger";
/** Deep link to one sheet 13 type (Whole is the default, so it gets the plain link; ?type=whole opens it too). */
export const hangerHash = (t: HangerType) => (t === "whole" ? SWF_HANGER_3D_HASH : `${SWF_HANGER_3D_HASH}?type=${t}`);
export const SWF_GRILLE_3D_HASH = "#/single-wall-fittings/round/3d/grille";
/** Deep link to one sheet 15 type (GT is the default, so it gets the plain link; ?type=gt opens it too). */
export const grilleHash = (t: GrilleType) => (t === "gt" ? SWF_GRILLE_3D_HASH : `${SWF_GRILLE_3D_HASH}?type=${t}`);

export const SWF_OVAL_HASH = "#/single-wall-fittings/oval";
export const SWFO_MODELS_HASH = "#/single-wall-fittings/oval/3d";
export const SWFO_ELBOW_3D_HASH = "#/single-wall-fittings/oval/3d/elbow";
/** Deep link to one oval elbow type and bend (90HB5 hard is the default, so it gets the plain link). */
export const ovalElbowHash = (t: OvalElbowType, bend: OvalBend = "hard") => {
  const q = [t !== "90hb5" ? `type=${t}` : "", bend !== "hard" ? `bend=${bend}` : ""].filter(Boolean).join("&");
  return q ? `${SWFO_ELBOW_3D_HASH}?${q}` : SWFO_ELBOW_3D_HASH;
};
export const SWFO_MITER_3D_HASH = "#/single-wall-fittings/oval/3d/miter";
/** Deep link to the oval mitered elbow (02PV90 H is the default; "?bend=easy" for 02PV90 E). */
export const ovalMiterHash = (bend: OvalBend = "hard") => (bend !== "hard" ? `${SWFO_MITER_3D_HASH}?bend=${bend}` : SWFO_MITER_3D_HASH);
export const SWFO_TEE_3D_HASH = "#/single-wall-fittings/oval/3d/tee";
/** Deep link to one oval tee/cross type (0T90 is the default, so it gets the plain link). */
export const ovalTeeHash = (t: OvalTeeType = "0t90") => (t !== "0t90" ? `${SWFO_TEE_3D_HASH}?type=${t}` : SWFO_TEE_3D_HASH);
export const SWFO_CTEE_3D_HASH = "#/single-wall-fittings/oval/3d/conical-tee";
/** Deep link to one oval conical tee/cross type (OCT90 is the default, so it gets the plain link). */
export const ovalCteeHash = (t: OvalCteeType = "oct90") => (t !== "oct90" ? `${SWFO_CTEE_3D_HASH}?type=${t}` : SWFO_CTEE_3D_HASH);
export const SWFO_LLTEE_3D_HASH = "#/single-wall-fittings/oval/3d/low-loss-tee";
/** Deep link to one oval low-loss tee/cross type (OT90-L is the default, so it gets the plain link). */
export const ovalLlteeHash = (t: OvalLlteeType = "ot90-l") => (t !== "ot90-l" ? `${SWFO_LLTEE_3D_HASH}?type=${t}` : SWFO_LLTEE_3D_HASH);
export const SWFO_LAT_3D_HASH = "#/single-wall-fittings/oval/3d/lateral";
/** Deep link to one oval lateral type (OL45 is the default, so it gets the plain link). */
export const ovalLatHash = (t: OvalLatType = "ol45") => (t !== "ol45" ? `${SWFO_LAT_3D_HASH}?type=${t}` : SWFO_LAT_3D_HASH);
export const SWFO_RED_3D_HASH = "#/single-wall-fittings/oval/3d/reducer";
/** Deep link to one oval reducer type (CR is the default, so it gets the plain link). */
export const ovalRedHash = (t: OvalRedType = "cr") => (t !== "cr" ? `${SWFO_RED_3D_HASH}?type=${t}` : SWFO_RED_3D_HASH);
export const SWFO_WYE_3D_HASH = "#/single-wall-fittings/oval/3d/wye";
/** Deep link to one oval wye type (Y45 is the default, so it gets the plain link). */
export const ovalWyeHash = (t: OvalWyeType = "y45") => (t !== "y45" ? `${SWFO_WYE_3D_HASH}?type=${t}` : SWFO_WYE_3D_HASH);
export const SWFO_CAP_3D_HASH = "#/single-wall-fittings/oval/3d/coupling";
/** Deep link to one oval coupling / end type (PC is the default, so it gets the plain link). */
export const ovalCapHash = (t: OvalCapType = "pc") => (t !== "pc" ? `${SWFO_CAP_3D_HASH}?type=${t}` : SWFO_CAP_3D_HASH);
export const SWFO_OS_3D_HASH = "#/single-wall-fittings/oval/3d/offset";
/** Deep link to one oval offset / square-to-oval type (OS is the default, so it gets the plain link). */
export const ovalOsHash = (t: OvalOsType = "os") => (t !== "os" ? `${SWFO_OS_3D_HASH}?type=${t}` : SWFO_OS_3D_HASH);

function parse(hash: string): Route {
  const h = hash.replace(/\/+$/, "");
  if (h === CATALOG_HASH) return { page: "catalog" };
  if (h === SITE_PRODUCTS_HASH) return { page: "site", site: "products" };
  if (h === SITE_ABOUT_HASH) return { page: "site", site: "about" };
  if (h === SITE_SUBMITTALS_HASH) return { page: "site", site: "submittals" };
  if (h === SITE_CONTACT_HASH) return { page: "site", site: "contact" };
  if (h === "" || h === "#") return { page: "home" };
  if (h === SW_ROUND_3D_HASH) return { page: "sw-round", model3d: true };
  if (h === SW_ROUND_HASH) return { page: "sw-round", model3d: false };
  if (h === SW_OVAL_3D_HASH) return { page: "sw-oval", model3d: true };
  if (h === SW_OVAL_HASH) return { page: "sw-oval", model3d: false };
  if (h === DW_ROUND_HASH) return { page: "dw-round", model3d: false, dwType: "ss", dwIns: 1, dwConn: "coupling" };
  if (h === DW_OVAL_HASH) return { page: "dw-oval", model3d: false, dwType: "ss", dwIns: 1, dwConn: "coupling", dwPipe: "spiral" };
  {
    // Double wall fittings models: the gored elbows, the mitered elbows, the bullhead tees, the tees & crosses or
    // the conical tees & crosses or the laterals, type / insulation / connection from the query.
    const is = (base: string) => h === base || h.startsWith(`${base}?`);
    const fam = is(DW_ELBOW_3D_HASH) ? "elbow" : is(DW_MITER_3D_HASH) ? "miter" : is(DW_BULL_3D_HASH) ? "bullhead" : is(DW_TEE_3D_HASH) ? "tee" : is(DW_CONE_3D_HASH) ? "conical" : is(DW_LAT_3D_HASH) ? "lateral" : is(DW_TAP_3D_HASH) ? "tap" : is(DW_LTAP_3D_HASH) ? "ltap" : is(DW_LL_3D_HASH) ? "lowloss" : is(DW_RED_3D_HASH) ? "reducer" : is(DW_CAP_3D_HASH) ? "couplings" : is(DW_WYE_3D_HASH) ? "wye" : is(DW_OS_3D_HASH) ? "offset" : null;
    if (fam) {
      const q = new URLSearchParams(h.slice((fam === "elbow" ? DW_ELBOW_3D_HASH : fam === "miter" ? DW_MITER_3D_HASH : fam === "bullhead" ? DW_BULL_3D_HASH : fam === "tee" ? DW_TEE_3D_HASH : fam === "conical" ? DW_CONE_3D_HASH : fam === "lateral" ? DW_LAT_3D_HASH : fam === "tap" ? DW_TAP_3D_HASH : fam === "reducer" ? DW_RED_3D_HASH : fam === "couplings" ? DW_CAP_3D_HASH : fam === "wye" ? DW_WYE_3D_HASH : fam === "offset" ? DW_OS_3D_HASH : fam === "lowloss" ? DW_LL_3D_HASH : DW_LTAP_3D_HASH).length + 1));
      const t = q.get("type")?.toLowerCase();
      const ins = DW_INS.find((x) => x === Number(q.get("ins")?.replace(/[^0-9]/g, ""))) ?? 1;
      const c = q.get("conn")?.toLowerCase();
      const conn = DW_ELBOW_CONNS.find((x) => x === (c === "coupling" ? "slip" : c)) ?? "slip";
      return {
        page: "dwf-models",
        model3d: fam,
        dwOs: { type: (fam === "offset" && DW_OS_TYPES.find((x) => x === t)) || "dos", ins, conn },
        dwWye: { type: (fam === "wye" && DW_WYE_TYPES.find((x) => x === t)) || "dy45", ins, conn },
        dwCap: { type: (fam === "couplings" && DW_CAP_TYPES.find((x) => x === t)) || "dpc", ins },
        dwRed: { type: (fam === "reducer" && DW_RED_TYPES.find((x) => x === t)) || "dcr", ins, conn },
        dwElbow: { type: (fam === "elbow" && DW_ELBOW_TYPES.find((x) => x === t)) || "de90", ins, conn },
        dwMiter: { type: (fam === "miter" && DW_MITER_TYPES.find((x) => x === t)) || "dmev90", ins, conn },
        dwBull: { type: (fam === "bullhead" && DW_BULL_TYPES.find((x) => x === t)) || "dbt90", ins, conn },
        dwTee: { type: (fam === "tee" && DW_TEE_TYPES.find((x) => x === t)) || "dt90", ins, conn },
        dwCone: { type: (fam === "conical" && DW_CONE_TYPES.find((x) => x === t)) || "dct90", ins, conn },
        dwLat: { type: (fam === "lateral" && DW_LAT_TYPES.find((x) => x === t)) || "dl45", ins, conn },
        dwTap: { type: (fam === "tap" && DW_TAP_TYPES.find((x) => x === t)) || "dsst90", ins, conn },
        dwLtap: { type: (fam === "ltap" && DW_LTAP_TYPES.find((x) => x === (t === "lt45" ? "dlt45" : t))) || "dlst45", ins, conn },
        dwLl: { type: (fam === "lowloss" && DW_LL_TYPES.find((x) => x === t)) || "dot90l", ins, conn },
      };
    }
  }
  if (h === DWF_OVAL_HASH) return { page: "dwf-oval" };
  if (h === DWF_OVAL_3D_HASH) return { page: "dwfo-models", model3d: null, dwRed: { type: "dcr", ins: 1, conn: "slip" }, dwOelbow: { type: "d90hb5", bend: "hard", ins: 1, conn: "slip" }, dwOtee: { type: "dt90", ins: 1, conn: "slip" }, dwOcon: { type: "doct90", ins: 1, conn: "slip" }, dwOlat: { type: "dol45", ins: 1, conn: "slip" }, dwOwye: { type: "dy45", ins: 1, conn: "slip" }, dwOos: { type: "os", ins: 1, conn: "slip" }, dwOcap: { type: "pc", ins: 1 }, dwOmiter: { bend: "hard", ins: 1, conn: "slip" }, dwOll: { type: "dot90l", ins: 1, conn: "slip" } };
  if (h === DW_ORED_3D_HASH || h.startsWith(`${DW_ORED_3D_HASH}?`)) {
    const q = new URLSearchParams(h.slice(DW_ORED_3D_HASH.length + 1));
    const t = q.get("type")?.toLowerCase();
    const ins = DW_INS.find((x) => x === Number(q.get("ins")?.replace(/[^0-9]/g, ""))) ?? 1;
    const c = q.get("conn")?.toLowerCase();
    const conn = DW_ELBOW_CONNS.find((x) => x === (c === "coupling" ? "slip" : c)) ?? "slip";
    return { page: "dwfo-models", model3d: "red", dwRed: { type: DW_RED_TYPES.find((x) => x === t) ?? "dcr", ins, conn }, dwOelbow: { type: "d90hb5", bend: "hard", ins: 1, conn: "slip" }, dwOtee: { type: "dt90", ins: 1, conn: "slip" }, dwOcon: { type: "doct90", ins: 1, conn: "slip" }, dwOlat: { type: "dol45", ins: 1, conn: "slip" }, dwOwye: { type: "dy45", ins: 1, conn: "slip" }, dwOos: { type: "os", ins: 1, conn: "slip" }, dwOcap: { type: "pc", ins: 1 }, dwOmiter: { bend: "hard", ins: 1, conn: "slip" }, dwOll: { type: "dot90l", ins: 1, conn: "slip" } };
  }
  if (h === DW_OELBOW_3D_HASH || h.startsWith(`${DW_OELBOW_3D_HASH}?`)) {
    const q = new URLSearchParams(h.slice(DW_OELBOW_3D_HASH.length + 1));
    const t = q.get("type")?.toLowerCase();
    const ins = DW_INS.find((x) => x === Number(q.get("ins")?.replace(/[^0-9]/g, ""))) ?? 1;
    const c = q.get("conn")?.toLowerCase();
    const conn = DW_ELBOW_CONNS.find((x) => x === (c === "coupling" ? "slip" : c)) ?? "slip";
    const bend = OVAL_BENDS.find((x) => x === q.get("bend")?.toLowerCase()) ?? "hard";
    return { page: "dwfo-models", model3d: "elbow", dwRed: { type: "dcr", ins: 1, conn: "slip" }, dwOelbow: { type: DW_OELBOW_TYPES.find((x) => x === t) ?? "d90hb5", bend, ins, conn }, dwOtee: { type: "dt90", ins: 1, conn: "slip" }, dwOcon: { type: "doct90", ins: 1, conn: "slip" }, dwOlat: { type: "dol45", ins: 1, conn: "slip" }, dwOwye: { type: "dy45", ins: 1, conn: "slip" }, dwOos: { type: "os", ins: 1, conn: "slip" }, dwOcap: { type: "pc", ins: 1 }, dwOmiter: { bend: "hard", ins: 1, conn: "slip" }, dwOll: { type: "dot90l", ins: 1, conn: "slip" } };
  }
  if (h === DW_OMITER_3D_HASH || h.startsWith(`${DW_OMITER_3D_HASH}?`)) {
    const q = new URLSearchParams(h.slice(DW_OMITER_3D_HASH.length + 1));
    const ins = DW_INS.find((x) => x === Number(q.get("ins")?.replace(/[^0-9]/g, ""))) ?? 1;
    const c = q.get("conn")?.toLowerCase();
    const conn = DW_ELBOW_CONNS.find((x) => x === (c === "coupling" ? "slip" : c)) ?? "slip";
    const tq = q.get("type")?.toLowerCase();
    const bq = q.get("bend")?.toLowerCase() ?? (tq === "e" || tq === "easy" ? "easy" : tq === "h" || tq === "hard" ? "hard" : undefined);
    const bend = OVAL_BENDS.find((x) => x === bq) ?? "hard";
    return { page: "dwfo-models", model3d: "miter", dwRed: { type: "dcr", ins: 1, conn: "slip" }, dwOelbow: { type: "d90hb5", bend: "hard", ins: 1, conn: "slip" }, dwOtee: { type: "dt90", ins: 1, conn: "slip" }, dwOcon: { type: "doct90", ins: 1, conn: "slip" }, dwOlat: { type: "dol45", ins: 1, conn: "slip" }, dwOwye: { type: "dy45", ins: 1, conn: "slip" }, dwOos: { type: "os", ins: 1, conn: "slip" }, dwOcap: { type: "pc", ins: 1 }, dwOmiter: { bend, ins, conn }, dwOll: { type: "dot90l", ins: 1, conn: "slip" } };
  }
  if (h === DW_OTEE_3D_HASH || h.startsWith(`${DW_OTEE_3D_HASH}?`)) {
    const q = new URLSearchParams(h.slice(DW_OTEE_3D_HASH.length + 1));
    const t = q.get("type")?.toLowerCase();
    const ins = DW_INS.find((x) => x === Number(q.get("ins")?.replace(/[^0-9]/g, ""))) ?? 1;
    const c = q.get("conn")?.toLowerCase();
    const conn = DW_ELBOW_CONNS.find((x) => x === (c === "coupling" ? "slip" : c)) ?? "slip";
    return { page: "dwfo-models", model3d: "tee", dwRed: { type: "dcr", ins: 1, conn: "slip" }, dwOelbow: { type: "d90hb5", bend: "hard", ins: 1, conn: "slip" }, dwOtee: { type: DW_OTEE_TYPES.find((x) => x === t) ?? "dt90", ins, conn }, dwOcon: { type: "doct90", ins: 1, conn: "slip" }, dwOlat: { type: "dol45", ins: 1, conn: "slip" }, dwOwye: { type: "dy45", ins: 1, conn: "slip" }, dwOos: { type: "os", ins: 1, conn: "slip" }, dwOcap: { type: "pc", ins: 1 }, dwOmiter: { bend: "hard", ins: 1, conn: "slip" }, dwOll: { type: "dot90l", ins: 1, conn: "slip" } };
  }
  if (h === DW_OLL_3D_HASH || h.startsWith(`${DW_OLL_3D_HASH}?`)) {
    const q = new URLSearchParams(h.slice(DW_OLL_3D_HASH.length + 1));
    const t = q.get("type")?.toLowerCase();
    const ins = DW_INS.find((x) => x === Number(q.get("ins")?.replace(/[^0-9]/g, ""))) ?? 1;
    const c = q.get("conn")?.toLowerCase();
    const conn = DW_ELBOW_CONNS.find((x) => x === (c === "coupling" ? "slip" : c)) ?? "slip";
    return { page: "dwfo-models", model3d: "ll", dwRed: { type: "dcr", ins: 1, conn: "slip" }, dwOelbow: { type: "d90hb5", bend: "hard", ins: 1, conn: "slip" }, dwOtee: { type: "dt90", ins: 1, conn: "slip" }, dwOcon: { type: "doct90", ins: 1, conn: "slip" }, dwOlat: { type: "dol45", ins: 1, conn: "slip" }, dwOwye: { type: "dy45", ins: 1, conn: "slip" }, dwOos: { type: "os", ins: 1, conn: "slip" }, dwOcap: { type: "pc", ins: 1 }, dwOmiter: { bend: "hard", ins: 1, conn: "slip" }, dwOll: { type: DW_LL_TYPES.find((x) => x === t) ?? "dot90l", ins, conn } };
  }
  if (h === DW_OCON_3D_HASH || h.startsWith(`${DW_OCON_3D_HASH}?`)) {
    const q = new URLSearchParams(h.slice(DW_OCON_3D_HASH.length + 1));
    const t = q.get("type")?.toLowerCase();
    const ins = DW_INS.find((x) => x === Number(q.get("ins")?.replace(/[^0-9]/g, ""))) ?? 1;
    const c = q.get("conn")?.toLowerCase();
    const conn = DW_ELBOW_CONNS.find((x) => x === (c === "coupling" ? "slip" : c)) ?? "slip";
    return { page: "dwfo-models", model3d: "con", dwRed: { type: "dcr", ins: 1, conn: "slip" }, dwOelbow: { type: "d90hb5", bend: "hard", ins: 1, conn: "slip" }, dwOtee: { type: "dt90", ins: 1, conn: "slip" }, dwOcon: { type: DW_OCON_TYPES.find((x) => x === t) ?? "doct90", ins, conn }, dwOlat: { type: "dol45", ins: 1, conn: "slip" }, dwOwye: { type: "dy45", ins: 1, conn: "slip" }, dwOos: { type: "os", ins: 1, conn: "slip" }, dwOcap: { type: "pc", ins: 1 }, dwOmiter: { bend: "hard", ins: 1, conn: "slip" }, dwOll: { type: "dot90l", ins: 1, conn: "slip" } };
  }
  if (h === DW_OLAT_3D_HASH || h.startsWith(`${DW_OLAT_3D_HASH}?`)) {
    const q = new URLSearchParams(h.slice(DW_OLAT_3D_HASH.length + 1));
    const t = q.get("type")?.toLowerCase();
    const ins = DW_INS.find((x) => x === Number(q.get("ins")?.replace(/[^0-9]/g, ""))) ?? 1;
    const c = q.get("conn")?.toLowerCase();
    const conn = DW_ELBOW_CONNS.find((x) => x === (c === "coupling" ? "slip" : c)) ?? "slip";
    return { page: "dwfo-models", model3d: "lat", dwRed: { type: "dcr", ins: 1, conn: "slip" }, dwOelbow: { type: "d90hb5", bend: "hard", ins: 1, conn: "slip" }, dwOtee: { type: "dt90", ins: 1, conn: "slip" }, dwOcon: { type: "doct90", ins: 1, conn: "slip" }, dwOlat: { type: DW_OLAT_TYPES.find((x) => x === t) ?? "dol45", ins, conn }, dwOwye: { type: "dy45", ins: 1, conn: "slip" }, dwOos: { type: "os", ins: 1, conn: "slip" }, dwOcap: { type: "pc", ins: 1 }, dwOmiter: { bend: "hard", ins: 1, conn: "slip" }, dwOll: { type: "dot90l", ins: 1, conn: "slip" } };
  }
  if (h === DW_OWYE_3D_HASH || h.startsWith(`${DW_OWYE_3D_HASH}?`)) {
    const q = new URLSearchParams(h.slice(DW_OWYE_3D_HASH.length + 1));
    const t = q.get("type")?.toLowerCase();
    const ins = DW_INS.find((x) => x === Number(q.get("ins")?.replace(/[^0-9]/g, ""))) ?? 1;
    const c = q.get("conn")?.toLowerCase();
    const conn = DW_ELBOW_CONNS.find((x) => x === (c === "coupling" ? "slip" : c)) ?? "slip";
    return { page: "dwfo-models", model3d: "wye", dwRed: { type: "dcr", ins: 1, conn: "slip" }, dwOelbow: { type: "d90hb5", bend: "hard", ins: 1, conn: "slip" }, dwOtee: { type: "dt90", ins: 1, conn: "slip" }, dwOcon: { type: "doct90", ins: 1, conn: "slip" }, dwOlat: { type: "dol45", ins: 1, conn: "slip" }, dwOwye: { type: DW_OWYE_TYPES.find((x) => x === t) ?? "dy45", ins, conn }, dwOos: { type: "os", ins: 1, conn: "slip" }, dwOcap: { type: "pc", ins: 1 }, dwOmiter: { bend: "hard", ins: 1, conn: "slip" }, dwOll: { type: "dot90l", ins: 1, conn: "slip" } };
  }  if (h === DW_OOS_3D_HASH || h.startsWith(`${DW_OOS_3D_HASH}?`)) {
    const q = new URLSearchParams(h.slice(DW_OOS_3D_HASH.length + 1));
    const t = q.get("type")?.toLowerCase();
    const ins = DW_INS.find((x) => x === Number(q.get("ins")?.replace(/[^0-9]/g, ""))) ?? 1;
    const c = q.get("conn")?.toLowerCase();
    const conn = DW_ELBOW_CONNS.find((x) => x === (c === "coupling" ? "slip" : c)) ?? "slip";
    return { page: "dwfo-models", model3d: "os", dwRed: { type: "dcr", ins: 1, conn: "slip" }, dwOelbow: { type: "d90hb5", bend: "hard", ins: 1, conn: "slip" }, dwOtee: { type: "dt90", ins: 1, conn: "slip" }, dwOcon: { type: "doct90", ins: 1, conn: "slip" }, dwOlat: { type: "dol45", ins: 1, conn: "slip" }, dwOwye: { type: "dy45", ins: 1, conn: "slip" }, dwOos: { type: DW_OOS_TYPES.find((x) => x === t) ?? "os", ins, conn }, dwOcap: { type: "pc", ins: 1 }, dwOmiter: { bend: "hard", ins: 1, conn: "slip" }, dwOll: { type: "dot90l", ins: 1, conn: "slip" } };
  }  if (h === DW_OCAP_3D_HASH || h.startsWith(`${DW_OCAP_3D_HASH}?`)) {
    const q = new URLSearchParams(h.slice(DW_OCAP_3D_HASH.length + 1));
    const t = q.get("type")?.toLowerCase();
    const ins = DW_INS.find((x) => x === Number(q.get("ins")?.replace(/[^0-9]/g, ""))) ?? 1;
    return { page: "dwfo-models", model3d: "couplings", dwRed: { type: "dcr", ins: 1, conn: "slip" }, dwOelbow: { type: "d90hb5", bend: "hard", ins: 1, conn: "slip" }, dwOtee: { type: "dt90", ins: 1, conn: "slip" }, dwOcon: { type: "doct90", ins: 1, conn: "slip" }, dwOlat: { type: "dol45", ins: 1, conn: "slip" }, dwOwye: { type: "dy45", ins: 1, conn: "slip" }, dwOos: { type: "os", ins: 1, conn: "slip" }, dwOcap: { type: DW_OCAP_TYPES.find((x) => x === t) ?? "pc", ins }, dwOmiter: { bend: "hard", ins: 1, conn: "slip" }, dwOll: { type: "dot90l", ins: 1, conn: "slip" } };
  }


  if (h === DWF_ROUND_3D_HASH) return { page: "dwf-models", model3d: null, dwOs: { type: "dos", ins: 1, conn: "slip" }, dwWye: { type: "dy45", ins: 1, conn: "slip" }, dwCap: { type: "dpc", ins: 1 }, dwRed: { type: "dcr", ins: 1, conn: "slip" }, dwElbow: { type: "de90", ins: 1, conn: "slip" }, dwMiter: { type: "dmev90", ins: 1, conn: "slip" }, dwBull: { type: "dbt90", ins: 1, conn: "slip" }, dwTee: { type: "dt90", ins: 1, conn: "slip" }, dwCone: { type: "dct90", ins: 1, conn: "slip" }, dwLat: { type: "dl45", ins: 1, conn: "slip" }, dwTap: { type: "dsst90", ins: 1, conn: "slip" }, dwLtap: { type: "dlst45", ins: 1, conn: "slip" }, dwLl: { type: "dot90l", ins: 1, conn: "slip" } };
  if (h === DWF_ROUND_HASH) return { page: "dwf-round" };
  if (h === DW_OVAL_3D_HASH || h.startsWith(`${DW_OVAL_3D_HASH}?`)) {
    const q = new URLSearchParams(h.slice(DW_OVAL_3D_HASH.length + 1));
    const t = q.get("type")?.toLowerCase();
    const ins = Number(q.get("ins")?.replace(/[^0-9]/g, ""));
    const conn = q.get("conn")?.toLowerCase();
    const pipe = q.get("pipe")?.toLowerCase();
    return { page: "dw-oval", model3d: true, dwType: DW_TYPES.find((x) => x === t) ?? "ss", dwIns: DW_INS.find((x) => x === ins) ?? 1, dwConn: DW_CONNS.find((x) => x === conn) ?? "coupling", dwPipe: DW_OVAL_PIPES.find((x) => x === pipe) ?? "spiral" };
  }
  if (h === DW_ROUND_3D_HASH || h.startsWith(`${DW_ROUND_3D_HASH}?`)) {
    const q = new URLSearchParams(h.slice(DW_ROUND_3D_HASH.length + 1));
    const t = q.get("type")?.toLowerCase();
    const ins = Number(q.get("ins")?.replace(/[^0-9]/g, ""));
    const conn = q.get("conn")?.toLowerCase();
    return { page: "dw-round", model3d: true, dwType: DW_TYPES.find((x) => x === t) ?? "ss", dwIns: DW_INS.find((x) => x === ins) ?? 1, dwConn: DW_CONNS.find((x) => x === conn) ?? "coupling" };
  }
  if (h === SWF_E90_3D_HASH) return { page: "swf-models", model3d: "e90" };
  if (h === SWF_DS90_3D_HASH) return { page: "swf-models", model3d: "ds90" };
  if (h === SWF_ME90_3D_HASH) return { page: "swf-models", model3d: "me90" };
  if (h === SWF_BT90_3D_HASH) return { page: "swf-models", model3d: "bt90" };
  if (h === SWF_TEE_3D_HASH || h.startsWith(`${SWF_TEE_3D_HASH}?`)) {
    const t = new URLSearchParams(h.slice(SWF_TEE_3D_HASH.length + 1)).get("type")?.toLowerCase();
    return { page: "swf-models", model3d: "tee", teeType: TEE_TYPES.find((x) => x === t) ?? "t90" };
  }
  if (h === SWF_CTEE_3D_HASH || h.startsWith(`${SWF_CTEE_3D_HASH}?`)) {
    const t = new URLSearchParams(h.slice(SWF_CTEE_3D_HASH.length + 1)).get("type")?.toLowerCase();
    return { page: "swf-models", model3d: "ctee", cteeType: CTEE_TYPES.find((x) => x === t) ?? "ct90" };
  }
  if (h === SWF_LAT_3D_HASH || h.startsWith(`${SWF_LAT_3D_HASH}?`)) {
    const t = new URLSearchParams(h.slice(SWF_LAT_3D_HASH.length + 1)).get("type")?.toLowerCase();
    return { page: "swf-models", model3d: "lat", latType: LAT_TYPES.find((x) => x === t) ?? "l45" };
  }
  if (h === SWF_TAP_3D_HASH || h.startsWith(`${SWF_TAP_3D_HASH}?`)) {
    const t = new URLSearchParams(h.slice(SWF_TAP_3D_HASH.length + 1)).get("type")?.toLowerCase();
    return { page: "swf-models", model3d: "tap", tapType: TAP_TYPES.find((x) => x === t) ?? "sst90" };
  }
  if (h === SWF_LTAP_3D_HASH || h.startsWith(`${SWF_LTAP_3D_HASH}?`)) {
    const t = new URLSearchParams(h.slice(SWF_LTAP_3D_HASH.length + 1)).get("type")?.toLowerCase();
    return { page: "swf-models", model3d: "ltap", ltapType: LTAP_TYPES.find((x) => x === t) ?? "lst45" };
  }
  if (h === SWF_RED_3D_HASH || h.startsWith(`${SWF_RED_3D_HASH}?`)) {
    const t = new URLSearchParams(h.slice(SWF_RED_3D_HASH.length + 1)).get("type")?.toLowerCase();
    return { page: "swf-models", model3d: "red", redType: RED_TYPES.find((x) => x === t) ?? "cr" };
  }
  if (h === SWF_CAP_3D_HASH || h.startsWith(`${SWF_CAP_3D_HASH}?`)) {
    const t = new URLSearchParams(h.slice(SWF_CAP_3D_HASH.length + 1)).get("type")?.toLowerCase();
    return { page: "swf-models", model3d: "cap", capType: CAP_TYPES.find((x) => x === t) ?? "pc" };
  }
  if (h === SWF_WYE_3D_HASH || h.startsWith(`${SWF_WYE_3D_HASH}?`)) {
    const t = new URLSearchParams(h.slice(SWF_WYE_3D_HASH.length + 1)).get("type")?.toLowerCase();
    return { page: "swf-models", model3d: "wye", wyeType: WYE_TYPES.find((x) => x === t) ?? "y45" };
  }
  if (h === SWF_OS_3D_HASH || h.startsWith(`${SWF_OS_3D_HASH}?`)) {
    const t = new URLSearchParams(h.slice(SWF_OS_3D_HASH.length + 1)).get("type")?.toLowerCase();
    return { page: "swf-models", model3d: "os", osType: OS_TYPES.find((x) => x === t) ?? "os" };
  }
  if (h === SWF_HANGER_3D_HASH || h.startsWith(`${SWF_HANGER_3D_HASH}?`)) {
    const t = new URLSearchParams(h.slice(SWF_HANGER_3D_HASH.length + 1)).get("type")?.toLowerCase();
    return { page: "swf-models", model3d: "hanger", hangerType: HANGER_TYPES.find((x) => x === t) ?? "whole" };
  }
  if (h === SWF_GRILLE_3D_HASH || h.startsWith(`${SWF_GRILLE_3D_HASH}?`)) {
    const t = new URLSearchParams(h.slice(SWF_GRILLE_3D_HASH.length + 1)).get("type")?.toLowerCase();
    return { page: "swf-models", model3d: "grille", grilleType: GRILLE_TYPES.find((x) => x === t) ?? "gt" };
  }
  if (h === SWFO_ELBOW_3D_HASH || h.startsWith(`${SWFO_ELBOW_3D_HASH}?`)) {
    const q = new URLSearchParams(h.slice(SWFO_ELBOW_3D_HASH.length + 1));
    const t = q.get("type")?.toLowerCase();
    const b = q.get("bend")?.toLowerCase();
    return {
      page: "swfo-models",
      model3d: "elbow",
      ovalElbowType: OVAL_ELBOW_TYPES.find((x) => x === t) ?? "90hb5",
      bend: OVAL_BENDS.find((x) => x === b) ?? "hard",
    };
  }
  if (h === SWFO_MITER_3D_HASH || h.startsWith(`${SWFO_MITER_3D_HASH}?`)) {
    const b = new URLSearchParams(h.slice(SWFO_MITER_3D_HASH.length + 1)).get("bend")?.toLowerCase();
    return { page: "swfo-models", model3d: "miter", bend: OVAL_BENDS.find((x) => x === b) ?? "hard" };
  }
  if (h === SWFO_TEE_3D_HASH || h.startsWith(`${SWFO_TEE_3D_HASH}?`)) {
    const t = new URLSearchParams(h.slice(SWFO_TEE_3D_HASH.length + 1)).get("type")?.toLowerCase();
    return { page: "swfo-models", model3d: "tee", ovalTeeType: OVAL_TEE_TYPES.find((x) => x === t) ?? "0t90" };
  }
  if (h === SWFO_CTEE_3D_HASH || h.startsWith(`${SWFO_CTEE_3D_HASH}?`)) {
    const t = new URLSearchParams(h.slice(SWFO_CTEE_3D_HASH.length + 1)).get("type")?.toLowerCase();
    return { page: "swfo-models", model3d: "ctee", ovalCteeType: OVAL_CTEE_TYPES.find((x) => x === t) ?? "oct90" };
  }
  if (h === SWFO_LLTEE_3D_HASH || h.startsWith(`${SWFO_LLTEE_3D_HASH}?`)) {
    const t = new URLSearchParams(h.slice(SWFO_LLTEE_3D_HASH.length + 1)).get("type")?.toLowerCase();
    return { page: "swfo-models", model3d: "lltee", ovalLlteeType: OVAL_LLTEE_TYPES.find((x) => x === t) ?? "ot90-l" };
  }
  if (h === SWFO_LAT_3D_HASH || h.startsWith(`${SWFO_LAT_3D_HASH}?`)) {
    const t = new URLSearchParams(h.slice(SWFO_LAT_3D_HASH.length + 1)).get("type")?.toLowerCase();
    return { page: "swfo-models", model3d: "lat", ovalLatType: OVAL_LAT_TYPES.find((x) => x === t) ?? "ol45" };
  }
  if (h === SWFO_RED_3D_HASH || h.startsWith(`${SWFO_RED_3D_HASH}?`)) {
    const t = new URLSearchParams(h.slice(SWFO_RED_3D_HASH.length + 1)).get("type")?.toLowerCase();
    return { page: "swfo-models", model3d: "red", ovalRedType: OVAL_RED_TYPES.find((x) => x === t) ?? "cr" };
  }
  if (h === SWFO_WYE_3D_HASH || h.startsWith(`${SWFO_WYE_3D_HASH}?`)) {
    const t = new URLSearchParams(h.slice(SWFO_WYE_3D_HASH.length + 1)).get("type")?.toLowerCase();
    return { page: "swfo-models", model3d: "wye", ovalWyeType: OVAL_WYE_TYPES.find((x) => x === t) ?? "y45" };
  }
  if (h === SWFO_CAP_3D_HASH || h.startsWith(`${SWFO_CAP_3D_HASH}?`)) {
    const t = new URLSearchParams(h.slice(SWFO_CAP_3D_HASH.length + 1)).get("type")?.toLowerCase();
    return { page: "swfo-models", model3d: "cap", ovalCapType: OVAL_CAP_TYPES.find((x) => x === t) ?? "pc" };
  }
  if (h === SWFO_OS_3D_HASH || h.startsWith(`${SWFO_OS_3D_HASH}?`)) {
    const t = new URLSearchParams(h.slice(SWFO_OS_3D_HASH.length + 1)).get("type")?.toLowerCase();
    return { page: "swfo-models", model3d: "offset", ovalOsType: OVAL_OS_TYPES.find((x) => x === t) ?? "os" };
  }
  if (h === SWFO_MODELS_HASH) return { page: "swfo-models", model3d: null };
  if (h === SWF_OVAL_HASH) return { page: "swf-oval" };
  if (h === SWF_MODELS_HASH) return { page: "swf-models", model3d: null };
  if (h === SWF_ROUND_HASH) return { page: "swf-round" };
  return { page: "home" };
}

// In-app history. Every entry the app pushes carries { sdv: depth, trail } in history.state, where trail is the list of
// hashes from the first entry the app saw (depth 0) up to this one. Because it lives in history.state it stays right
// when the phone's own back button is used, so Back/Close can use history.back() (keeps the phone's back stack tidy)
// and Home / Catalog can jump straight back to the entry they want instead of piling up new ones.
type NavState = { sdv: number; trail: string[] };
const HOME_HASH = "";
const norm = (h: string) => {
  const x = h.replace(/\/+$/, "");
  return x === "#" ? "" : x;
};
function navState(): NavState {
  const st = history.state as Partial<NavState> | null;
  if (st && typeof st.sdv === "number" && Array.isArray(st.trail)) return st as NavState;
  return { sdv: 0, trail: [norm(location.hash)] };
}
// Tag the entry the app was opened on (keeps any other state keys).
try {
  if (typeof (history.state as Partial<NavState> | null)?.sdv !== "number") {
    history.replaceState({ ...(history.state ?? {}), ...navState() }, "");
  }
} catch {
  /* history blocked in some in-app viewers */
}

function emit() {
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}
function urlFor(hash: string) {
  return location.pathname + location.search + hash;
}
/** Replace the current entry with hash, keeping its place in the trail. */
function replaceWith(hash: string) {
  const st = navState();
  const trail = st.trail.slice(0, st.sdv + 1);
  trail[st.sdv] = norm(hash);
  history.replaceState({ sdv: st.sdv, trail }, "", urlFor(hash));
  emit();
}
function push(hash: string) {
  const st = navState();
  const trail = [...st.trail.slice(0, st.sdv + 1), norm(hash)];
  history.pushState({ sdv: st.sdv + 1, trail }, "", urlFor(hash));
  emit();
}
/** Step back n entries, then run then() once the browser has landed there. */
function stepBack(n: number, then?: () => void) {
  if (n <= 0) {
    then?.();
    return;
  }
  if (then) window.addEventListener("popstate", () => then(), { once: true });
  history.go(-n);
}

export function navigate(hash: string) {
  push(hash);
}

/** Jump back to the nearest earlier entry showing target; if there is none, use fallback() from the first entry. */
function jumpTo(target: string, fallback: (st: NavState) => void) {
  const st = navState();
  const idx = st.trail.slice(0, st.sdv + 1).lastIndexOf(target);
  if (idx >= 0) {
    stepBack(st.sdv - idx, idx === st.sdv ? emit : undefined);
    return;
  }
  fallback(st);
}

/**
 * Home button on the catalog pages / 3D models: back to the catalog home (#/catalog), closing any open 3D model.
 * Steps back over the in-app history to it when it was visited (so the phone's back button doesn't walk through the
 * pages again). Opened from the homepage (e.g. a product card): steps back to the homepage and opens the catalog from
 * there, so phone-back from the catalog still lands on the homepage. Opened straight from a link: the first entry
 * becomes the catalog home.
 */
export function goHome() {
  jumpTo(CATALOG_HASH, (st) => {
    const homeIdx = st.trail.slice(0, st.sdv + 1).lastIndexOf(HOME_HASH);
    if (homeIdx >= 0) stepBack(st.sdv - homeIdx, () => push(CATALOG_HASH));
    else stepBack(st.sdv, () => replaceWith(CATALOG_HASH));
  });
}

/** Back to the homepage (the website front page) from the catalog home. */
export function goHomepage() {
  jumpTo(HOME_HASH, (st) => stepBack(st.sdv, () => replaceWith(HOME_HASH)));
}

export function goBack(fallbackHash: string) {
  if (navState().sdv > 0) {
    history.back();
  } else {
    replaceWith(fallbackHash);
  }
}

/** Old elbow links (#/double-wall/round/3d/elbow...) are rewritten in place to the fittings link, same query. */
function current(): Route {
  const h = location.hash;
  // Old Double Wall Round low-loss links (#/double-wall-fittings/round/3d/low-loss-tee...): the sheet moved to Double
  // Wall Oval, so they open the double wall oval low-loss model instead, same query.
  if (h === DW_LL_3D_HASH || h.startsWith(`${DW_LL_3D_HASH}?`) || h.startsWith(`${DW_LL_3D_HASH}/`)) {
    history.replaceState(history.state, "", location.pathname + location.search + DW_OLL_3D_HASH + h.slice(DW_LL_3D_HASH.length));
  }
  if (h === OLD_DW_ELBOW_3D_HASH || h.startsWith(`${OLD_DW_ELBOW_3D_HASH}?`) || h.startsWith(`${OLD_DW_ELBOW_3D_HASH}/`)) {
    history.replaceState(history.state, "", location.pathname + location.search + DW_ELBOW_3D_HASH + h.slice(OLD_DW_ELBOW_3D_HASH.length));
  }
  return parse(location.hash);
}

export function useHashRoute() {
  const [route, setRoute] = useState(current);
  useEffect(() => {
    const on = () => setRoute(current());
    window.addEventListener("hashchange", on);
    window.addEventListener("popstate", on);
    return () => {
      window.removeEventListener("hashchange", on);
      window.removeEventListener("popstate", on);
    };
  }, []);
  return route;
}
