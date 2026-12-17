import { lazy, Suspense } from "react";
import { Box, ChevronLeft } from "lucide-react";
import { HEADER_SLOT, HomeButton } from "@/components/home-button";
import { DuctElbowIcon } from "@/components/duct-elbow-icon";
import type { CapType, CteeType, LatType, LtapType, RedType, TapType, TeeType, WyeType, OsType, HangerType, GrilleType, OvalBend, OvalElbowType, OvalTeeType, OvalCteeType, OvalLlteeType, OvalLatType, OvalRedType, OvalWyeType, OvalCapType, OvalOsType } from "@/lib/route";
import type { DwBullType, DwConeType, DwElbowConn, DwLatType, DwTapType, DwLtapType, DwLlType, DwElbowType, DwIns, DwMiterType, DwRedType, DwTeeType, DwCapType, DwWyeType, DwOsType, DwOElbowType, DwOTeeType, DwOConType, DwOLatType, DwOWyeType, DwOOsType, DwOCapType } from "@/lib/route";

// three.js is only downloaded when a model is opened (it is still precached for offline use).
const GoredElbow3D = lazy(() => import("@/components/gored-elbow-3d"));
const OvalElbow3D = lazy(() => import("@/components/oval-elbow-3d"));

/** Fittings shown on the page; more cards get added here as their models are built. */
const FITTINGS = [
  {
    id: "e90",
    name: "Gored 90° Elbow (E90)",
    text: "90° 5-piece gored elbow · R = 1.5 × diameter · 2″ straight ends",
    source: "Catalog page 7 · Gored Elbows",
    gores: true,
  },
  {
    id: "ds90",
    name: "Die-Stamped 90° Elbow",
    text: "Smooth stamped elbow · R = 1.5 × diameter · 2″ straight ends",
    source: "Sizes 3″–10″ · seamed throat and heel",
    gores: false,
  },
  {
    id: "me90",
    name: "Mitered 90° Elbow (ME90 / MEV90)",
    text: "90° 2-piece mitered elbow · optional turning vanes",
    source: "Mitered Elbows",
    gores: false,
    miter: true,
  },
  {
    id: "bt90",
    name: "Bullhead Tee 90° (BT90 / BTV90)",
    text: "90° bullhead tee · L = A + 3″ · B/C reducers · optional vanes",
    source: "Bullhead Tees",
    gores: false,
    tee: true,
  },
  {
    id: "tee",
    name: "Tees & Crosses",
    text: "T90 / RT90 / C180 / RC180 · taps on the main, reducers on RT90/RC180",
    source: "Tees and Crosses · L = largest tap + 3″",
    gores: false,
    cross: true,
  },
  {
    id: "ctee",
    name: "Conical Tees & Crosses",
    text: "CT90 / RCT90 / CC180 / RCC180 · cone taps, reducers on the R types",
    source: "Conical Tees & Crosses · L = top tap + 5″",
    gores: false,
    cross: true,
    conical: true,
  },
  {
    id: "lat",
    name: "Laterals",
    text: "L45 / RL45 / LC45 / RLC45 · 45° branches, reducers on the R types",
    source: "Laterals · L = top branch × 1.414 + 3″",
    gores: false,
    lateral: true,
  },
  {
    id: "tap",
    name: "Straight & Conical Taps",
    text: "SST90 / CT90 saddle taps, ST90 / CT90 taps · 5″ collars on pipe P",
    source: "Straight and Conical Taps · order by A and P",
    gores: false,
    tap: true,
  },
  {
    id: "ltap",
    name: "Lateral Taps",
    text: "LST45 saddle tap, LT45 tap · 45° branches A on pipe P",
    source: "Lateral Taps · L = A × 1.414 (+3″ saddle)",
    gores: false,
    ltap: true,
  },
  {
    id: "red",
    name: "Reducers",
    text: "CR concentric / ER eccentric · large end A to small end B",
    source: "Reducers · R by reduction A − B",
    gores: false,
    red: true,
  },
  {
    id: "cap",
    name: "Couplings, Caps & Collars",
    text: "PC / FC couplings · EC cap · SC collar · BM bellmouth",
    source: "Couplings & caps · one size A",
    gores: false,
    cap: true,
  },
  {
    id: "wye",
    name: "Wye & Reducing Wye",
    text: "Y45 wye / RY45 reducing wye · two 45° legs off inlet A",
    source: "Wyes · RY45 R by the reducer table",
    gores: false,
    wye: true,
  },
  {
    id: "os",
    name: "Offset & Square to Round",
    text: "OS offset (L = A × 2) / SQ2RD square-to-round transition",
    source: "Offsets · SQ2RD L by the H/W − A table",
    gores: false,
    os: true,
  },
  {
    id: "hanger",
    name: "Clam Shell Hangers",
    text: "Whole (two halves) / Half (bottom U) · 2″ ears, 7/16″ holes · rod not included",
    source: "Strap width & gauge by pipe size · 3″–64″",
    gores: false,
    hanger: true,
  },
  {
    id: "grille",
    name: "Grille Taps",
    text: "GT (no saddle) / GTS (1″ saddle) field installed · GTI factory installed on pipe",
    source: "Order by W × H and pipe size",
    gores: false,
    grille: true,
  },
] as const;

export type FittingId = (typeof FITTINGS)[number]["id"];

/**
 * Single Wall Fittings > Round > View 3D Model: the list of fitting models, each card opening its 3D model on top
 * (its own history step, so the phone's back button closes it, same as the sheet pages).
 */
export function FittingsPage({
  model3d,
  teeType,
  cteeType,
  latType,
  tapType,
  ltapType,
  redType,
  capType,
  wyeType,
  osType,
  hangerType,
  grilleType,
  onBack,
  onOpen3d,
  onClose3d,
}: {
  model3d: FittingId | null;
  teeType?: TeeType;
  cteeType?: CteeType;
  latType?: LatType;
  tapType?: TapType;
  ltapType?: LtapType;
  redType?: RedType;
  capType?: CapType;
  wyeType?: WyeType;
  osType?: OsType;
  hangerType?: HangerType;
  grilleType?: GrilleType;
  onBack: () => void;
  onOpen3d: (id: FittingId) => void;
  onClose3d: () => void;
}) {
  return (
    <main className="flex min-h-svh flex-col bg-paper text-ink">
      <div className="sticky top-0 z-30 shadow-[0_2px_10px_rgb(0_28_64/0.25)]">
        <header className="flex items-center gap-2 bg-accent px-2 py-2 text-accent-ink" style={{ paddingTop: "max(0.5rem, env(safe-area-inset-top))" }}>
          <div className={HEADER_SLOT}>
            <button
              type="button"
              onClick={onBack}
              className="flex h-10 shrink-0 items-center gap-0.5 rounded-full bg-white/15 pr-3 pl-1.5 font-display text-base active:bg-white/25"
              aria-label="Back to fitting sheets"
            >
              <ChevronLeft className="size-6" />
              Back
            </button>
          </div>
          <div className="min-w-0 flex-1 text-center">
            <h1 className="font-display text-2xl leading-none tracking-wide whitespace-nowrap">3D MODELS</h1>
            <p className="truncate text-[11px] tracking-wider text-white/80 uppercase">Single wall round fittings</p>
          </div>
          <div className={`${HEADER_SLOT} justify-end`}>
            <HomeButton />
          </div>
        </header>
      </div>

      {/* Uniform cards: every row is the same height (auto-rows-fr + stretch), each card is a flex column with the
          button pinned to the bottom, and the text lines have fixed slots (1-line title, 2-line description,
          1-line detail) so titles, descriptions and buttons line up across cards. */}
      <ul className="mx-auto grid w-full max-w-3xl grid-cols-1 auto-rows-fr items-stretch gap-3 px-3 pt-4 pb-8 sm:grid-cols-2">
        {FITTINGS.map((f) => (
          <li key={f.id} className="flex h-full flex-col gap-3 rounded-card border border-[#8e9bab]/60 bg-surface p-3 shadow-[0_2px_10px_rgb(0_28_64/0.12)]">
            <div className="flex items-start gap-3">
              <span className="grid size-20 shrink-0 place-items-center rounded-[0.65rem] bg-paper text-accent ring-1 ring-[#c5d0db]" aria-hidden="true">
                <DuctElbowIcon className="h-12 w-auto" innerWall={false} gores={f.gores} miter={"miter" in f && f.miter} tee={"tee" in f && f.tee} cross={"cross" in f && f.cross} conical={"conical" in f && f.conical} lateral={"lateral" in f && f.lateral} tap={"tap" in f && f.tap} ltap={"ltap" in f && f.ltap} red={"red" in f && f.red} cap={"cap" in f && f.cap} wye={"wye" in f && f.wye} os={"os" in f && f.os} hanger={"hanger" in f && f.hanger} grille={"grille" in f && f.grille} />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="truncate font-display text-xl leading-tight text-accent">{f.name}</h2>
                <p className="line-clamp-2 min-h-[2lh] text-xs leading-snug text-ink">{f.text}</p>
                <p className="mt-0.5 truncate text-[11px] leading-snug text-muted">{f.source}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpen3d(f.id)}
              aria-haspopup="dialog"
              aria-label={`View 3D Model: ${f.name}`}
              className="btn-raised btn-raised-sm btn-primary mt-auto flex h-12 items-center justify-center gap-2 rounded-[0.65rem] font-display text-lg leading-none"
            >
              <Box className="size-5 shrink-0" />
              View 3D Model
            </button>
          </li>
        ))}
        {/* Room for the next fittings (same dashed "coming soon" look as the 3D spot on pages without a model). */}
        <li
          role="note"
          className="flex h-full items-center justify-center rounded-card border-2 border-dashed border-[#8e9bab] bg-surface/60 p-3 text-center font-display text-lg leading-tight text-muted"
        >
          <span className="flex flex-col items-center">
            More fittings
            <span className="font-sans text-[10px] font-medium tracking-wider uppercase">Coming soon</span>
          </span>
        </li>
      </ul>

      {model3d && (
        <Suspense
          fallback={<div className="fixed inset-0 z-50 grid place-items-center bg-[#dfe5eb]/95 font-display text-lg text-accent">Loading 3D model…</div>}
        >
          {model3d === "grille" ? (
            <GoredElbow3D key={`grille-${grilleType}`} kind="grille" teeType={grilleType} onClose={onClose3d} />
          ) : model3d === "hanger" ? (
            <GoredElbow3D key={`hanger-${hangerType}`} kind="hanger" teeType={hangerType} onClose={onClose3d} />
          ) : model3d === "os" ? (
            <GoredElbow3D key={`os-${osType}`} kind="os" teeType={osType} onClose={onClose3d} />
          ) : model3d === "wye" ? (
            <GoredElbow3D key={`wye-${wyeType}`} kind="wye" teeType={wyeType} onClose={onClose3d} />
          ) : model3d === "cap" ? (
            <GoredElbow3D key={`cap-${capType}`} kind="cap" teeType={capType} onClose={onClose3d} />
          ) : model3d === "red" ? (
            <GoredElbow3D key={`red-${redType}`} kind="red" teeType={redType} onClose={onClose3d} />
          ) : model3d === "ltap" ? (
            <GoredElbow3D key={`ltap-${ltapType}`} kind="ltap" teeType={ltapType} onClose={onClose3d} />
          ) : model3d === "tap" ? (
            <GoredElbow3D key={`tap-${tapType}`} kind="tap" teeType={tapType} onClose={onClose3d} />
          ) : model3d === "lat" ? (
            <GoredElbow3D key={`lat-${latType}`} kind="lat" teeType={latType} onClose={onClose3d} />
          ) : model3d === "ctee" ? (
            <GoredElbow3D key={`ctee-${cteeType}`} kind="ctee" teeType={cteeType} onClose={onClose3d} />
          ) : (
            <GoredElbow3D key={model3d === "tee" ? `tee-${teeType}` : model3d} kind={model3d} teeType={teeType} onClose={onClose3d} />
          )}
        </Suspense>
      )}
    </main>
  );
}

/** Oval fittings shown on the oval models page (sheet 1: Elbows, sheet 2: Mitered Elbows, sheet 3: Tees and Crosses, sheet 4: Conical Tees and Conical Crosses, sheet 5: Low-Loss Tees and Crosses, sheet 6: Laterals, sheet 7: Concentric and Eccentric Reducer, sheet 8: Wye and Reducing Wye, sheet 9: Pipe Coupling and Fitting Coupling, End Cap, Start Collar, End Cap/Plug, Bellmouth, sheet 10: Offset and Square-to-Round Transition); more cards get added as the oval sheets come in. */
const OVAL_FITTINGS = [
  {
    id: "elbow",
    name: "Oval Elbows",
    text: "90HB5 / 60HB3 / 45HB3 / 30HB2 gored elbows · hard or easy bend · 2″ collars",
    source: "Elbows · R = 1.5 × A (hard) or 1.5 × α (easy)",
  },
  {
    id: "miter",
    name: "Oval Mitered Elbow",
    text: "02PV90 H / E · 90° 2-piece mitered elbow with turning vanes · hard or easy · 2″ collars",
    source: "Mitered Elbows · 4″ legs past the throat",
  },
  {
    id: "tee",
    name: "Oval Tees & Crosses",
    text: "0T90 / 0RT90 / 0C180 / 0RC180 · oval branches on the rounded side, reducers on the R types · 2″ collars",
    source: "Tees and Crosses · L = branch + 3″",
  },
  {
    id: "ctee",
    name: "Oval Conical Tees & Crosses",
    text: "OCT90 / ORCT90 / OCC180 / ORCC180 · conical oval branches on the rounded side, reducers on the R types · 2″ collars",
    source: "Conical Tees and Conical Crosses · L = branch + 5″",
  },
  {
    id: "lltee",
    name: "Oval Low-Loss Tees & Crosses",
    text: "OT90-L / ORT90-L / OC180-L / ORC180-L · low-loss oval branches on the rounded side, swept on the inlet side, T = 4″ · 2″ collars",
    source: "Low-Loss Tees and Crosses · L = branch + 7″",
  },
  {
    id: "lat",
    name: "Oval Laterals",
    text: "OL45 / ORL45 / OLC45 / ORLC45 · 45° oval branches on the rounded side leaning to the outlet, reducers on the R types · 2″ collars",
    source: "Laterals · L = branch × 1.414 + 3″",
  },
  {
    id: "red",
    name: "Oval Reducers",
    text: "CR / ER · concentric or eccentric (bottom flat in line) oval reducer, A × α to B × b · 2″ collars",
    source: "Concentric and Eccentric Reducer · R from the table",
  },
  {
    id: "wye",
    name: "Oval Wyes",
    text: "Y45 / RY45 · two 45° oval legs off inlet A × α, split across the major A, reducers on RY45 · 2″ collars",
    source: "Wye and Reducing Wye · R from the reducer table",
  },
  {
    id: "cap",
    name: "Oval Couplings & Ends",
    text: "PC / FC couplings · OEC end cap · OF flange · BM bell mouth · A × α, shown on see-through oval duct",
    source: "Pipe Coupling and Fitting Coupling, End Cap, Start Collar, End Cap/Plug, Bellmouth",
  },
  {
    id: "offset",
    name: "Oval Offset & Square-to-Oval",
    text: "OS offset A × α, L = A × 2 · SQ2RD rectangular W × H to oval A × α, corners fanned · 2″ collars",
    source: "Offset and Square-to-Round Transition · L from the table",
  },
] as const;

/**
 * Single Wall Fittings > Oval > View 3D Model: the list of oval fitting models (same page as the round list), each
 * card opening its 3D model on top (its own history step).
 */
export function OvalFittingsPage({
  model3d,
  elbowType,
  bend,
  teeType,
  cteeType,
  llteeType,
  latType,
  redType,
  wyeType,
  capType,
  osType,
  onBack,
  onOpen3d,
  onClose3d,
}: {
  model3d: "elbow" | "miter" | "tee" | "ctee" | "lltee" | "lat" | "red" | "wye" | "cap" | "offset" | null;
  elbowType?: OvalElbowType;
  bend?: OvalBend;
  teeType?: OvalTeeType;
  cteeType?: OvalCteeType;
  llteeType?: OvalLlteeType;
  latType?: OvalLatType;
  redType?: OvalRedType;
  wyeType?: OvalWyeType;
  capType?: OvalCapType;
  osType?: OvalOsType;
  onBack: () => void;
  onOpen3d: (id: "elbow" | "miter" | "tee" | "ctee" | "lltee" | "lat" | "red" | "wye" | "cap" | "offset") => void;
  onClose3d: () => void;
}) {
  return (
    <main className="flex min-h-svh flex-col bg-paper text-ink">
      <div className="sticky top-0 z-30 shadow-[0_2px_10px_rgb(0_28_64/0.25)]">
        <header className="flex items-center gap-2 bg-accent px-2 py-2 text-accent-ink" style={{ paddingTop: "max(0.5rem, env(safe-area-inset-top))" }}>
          <div className={HEADER_SLOT}>
            <button
              type="button"
              onClick={onBack}
              className="flex h-10 shrink-0 items-center gap-0.5 rounded-full bg-white/15 pr-3 pl-1.5 font-display text-base active:bg-white/25"
              aria-label="Back to fitting sheets"
            >
              <ChevronLeft className="size-6" />
              Back
            </button>
          </div>
          <div className="min-w-0 flex-1 text-center">
            <h1 className="font-display text-2xl leading-none tracking-wide whitespace-nowrap">3D MODELS</h1>
            <p className="truncate text-[11px] tracking-wider text-white/80 uppercase">Single wall oval fittings</p>
          </div>
          <div className={`${HEADER_SLOT} justify-end`}>
            <HomeButton />
          </div>
        </header>
      </div>
      <ul className="mx-auto grid w-full max-w-3xl grid-cols-1 auto-rows-fr items-stretch gap-3 px-3 pt-4 pb-8 sm:grid-cols-2">
        {OVAL_FITTINGS.map((f) => (
          <li key={f.id} className="flex h-full flex-col gap-3 rounded-card border border-[#8e9bab]/60 bg-surface p-3 shadow-[0_2px_10px_rgb(0_28_64/0.12)]">
            <div className="flex items-start gap-3">
              <span className="grid size-20 shrink-0 place-items-center rounded-[0.65rem] bg-paper text-accent ring-1 ring-[#c5d0db]" aria-hidden="true">
                <DuctElbowIcon className="h-12 w-auto" innerWall={false} gores={f.id === "elbow"} miter={f.id === "miter"} cross={f.id === "tee" || f.id === "ctee" || f.id === "lltee"} conical={f.id === "ctee"} lowLoss={f.id === "lltee"} lateral={f.id === "lat"} red={f.id === "red"} wye={f.id === "wye"} cap={f.id === "cap"} os={f.id === "offset"} />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="truncate font-display text-xl leading-tight text-accent">{f.name}</h2>
                <p className="line-clamp-2 min-h-[2lh] text-xs leading-snug text-ink">{f.text}</p>
                <p className="mt-0.5 truncate text-[11px] leading-snug text-muted">{f.source}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpen3d(f.id)}
              aria-haspopup="dialog"
              aria-label={`View 3D Model: ${f.name}`}
              className="btn-raised btn-raised-sm btn-primary mt-auto flex h-12 items-center justify-center gap-2 rounded-[0.65rem] font-display text-lg leading-none"
            >
              <Box className="size-5 shrink-0" />
              View 3D Model
            </button>
          </li>
        ))}
        <li
          role="note"
          className="flex h-full items-center justify-center rounded-card border-2 border-dashed border-[#8e9bab] bg-surface/60 p-3 text-center font-display text-lg leading-tight text-muted"
        >
          <span className="flex flex-col items-center">
            More fittings
            <span className="font-sans text-[10px] font-medium tracking-wider uppercase">Coming soon</span>
          </span>
        </li>
      </ul>
      {model3d && (
        <Suspense
          fallback={<div className="fixed inset-0 z-50 grid place-items-center bg-[#dfe5eb]/95 font-display text-lg text-accent">Loading 3D model…</div>}
        >
          <OvalElbow3D
            key={`o${model3d}-${elbowType}-${bend}-${teeType}-${cteeType}-${llteeType}-${latType}-${redType}-${wyeType}-${capType}-${osType}`}
            kind={model3d === "miter" ? "miter" : model3d === "tee" ? "tee" : model3d === "ctee" ? "ctee" : model3d === "lltee" ? "lltee" : model3d === "lat" ? "lat" : model3d === "red" ? "red" : model3d === "wye" ? "wye" : model3d === "cap" ? "cap" : model3d === "offset" ? "os" : "gored"}
            type={elbowType ?? "90hb5"}
            bend={bend ?? "hard"}
            redType={redType ?? "cr"}
            wyeType={wyeType ?? "y45"}
            capType={capType ?? "pc"}
            osType={osType ?? "os"}
            teeType={model3d === "ctee" ? (cteeType ?? "oct90") : model3d === "lltee" ? (llteeType ?? "ot90-l") : model3d === "lat" ? (latType ?? "ol45") : (teeType ?? "0t90")}
            onClose={onClose3d}
          />
        </Suspense>
      )}
    </main>
  );
}

const DoubleWallElbow3D = lazy(() => import("@/components/double-wall-elbow-3d"));
const DoubleWallReducer3D = lazy(() => import("@/components/double-wall-reducer-3d"));
const DoubleWallCaps3D = lazy(() => import("@/components/double-wall-caps-3d"));
const DoubleWallWye3D = lazy(() => import("@/components/double-wall-wye-3d"));
const DoubleWallOffset3D = lazy(() => import("@/components/double-wall-offset-3d"));

/** Double wall round fitting models: one card per sheet so far (as the single wall list: gored, mitered, bullhead, tees, conical tees and laterals apart). */
const DW_FITTINGS = [
  {
    id: "elbow",
    name: "Gored Elbows (DE90 / 60 / 45 / 30)",
    text: "90° 5-piece, 60° / 45° 3-piece, 30° 2-piece · R = 1.5 × A",
    source: "Sheet 1 · Gored Elbows",
  },
  {
    id: "miter",
    name: "Mitered Elbows (DMEV90 / DME90 / D3P90 / D3P90H)",
    text: "90° 2-piece mitered, optional vanes · 90° 3-piece, collar B option",
    source: "Sheet 2 · Mitered Elbows",
  },
  {
    id: "bullhead",
    name: "Bullhead Tees (DBT90 / DBTV90)",
    text: "90° bullhead tee · L = A + 3″ · B/C reducers · optional vanes",
    source: "Sheet 3 · Bullhead Tees",
  },
  {
    id: "tee",
    name: "Tees & Crosses (DT90 / DRT90 / DC180 / DRC180)",
    text: "90° tees, 180° crosses · L = tap + 3″ · reducing options",
    source: "Sheet 4 · Tees and Crosses",
  },
  {
    id: "conical",
    name: "Conical Tees & Crosses (DCT90 / DRCT90 / DCC180 / DRCC180)",
    text: "90° tees, 180° crosses, cone taps · L = tap + 5″ · reducing options",
    source: "Sheet 5 · Conical Tees and Conical Crosses",
  },
  {
    id: "lowloss",
    name: "Low-Loss Tees & Crosses (DOT90L / DORT90L / DOT90-L / DORT90-L)",
    text: "Low-loss curved taps, T = 4″ · L = tap + 7″ · reducing options · DOT90-L / DORT90-L drawn as crosses",
    source: "Sheet 6 · Low-Loss Tees and Crosses",
  },
  {
    id: "lateral",
    name: "Laterals (DL45 / DRL45 / DLC45 / DRLC45)",
    text: "45° laterals and lateral crosses · L = branch × 1.414 + 3″ · reducing options",
    source: "Sheet 7 · Laterals",
  },
  {
    id: "tap",
    name: "Straight & Conical Taps (DSST90 / DCT90 / DST90 / DCT90)",
    text: "90° taps on pipe P, 5″ tall · saddle or no saddle · straight or conical",
    source: "Sheet 8 · Straight Taps and Conical Taps",
  },
  {
    id: "ltap",
    name: "Lateral Taps (DLST45 / DLT45)",
    text: "45° taps on pipe P · saddle (L = A × 1.414 + 3″) or no saddle (L = A × 1.414)",
    source: "Sheet 9 · Laterals Taps",
  },
  {
    id: "reducer",
    name: "Reducers (DCR / DER)",
    text: "Concentric and eccentric reducer · A to B · R by A − B · 2″ collars",
    source: "Sheet 10 · Concentric and Eccentric Reducer",
  },
  {
    id: "couplings",
    name: "Couplings & End Cap (DPC / DFC / DEC)",
    text: "Pipe coupling, fitting coupling, end cap · one size A · inner and outer parts",
    source: "Sheet 11 · Pipe and Fitting Coupling, End Cap",
  },
  {
    id: "wye",
    name: "Wye & Reducing Wye (DY45 / DRY45)",
    text: "Wye 45° and reducing wye 45° · two 45° branches off inlet A · R on each branch",
    source: "Sheet 12 · Wye and Reducing Wye",
  },
  {
    id: "offset",
    name: "Offset & Square to Round (DOS / DSQ2RD)",
    text: "Offset (L = A × 2) and square to round transition · H × W to round A",
    source: "Sheet 13 · Offset and Square to Round Transition",
  },
] as const;

/**
 * Double Wall Fittings > Round > View 3D Model: the list of double wall fitting models (same page as the single wall
 * list), each card opening its 3D model on top (its own history step).
 */
export function DoubleWallFittingsPage({
  model3d,
  dwElbow,
  dwMiter,
  dwBull,
  dwTee,
  dwCone,
  dwLat,
  dwTap,
  dwLtap,
  dwLl,
  dwRed,
  dwCap,
  dwWye,
  dwOs,
  onBack,
  onOpen3d,
  onClose3d,
}: {
  model3d: "elbow" | "miter" | "bullhead" | "tee" | "conical" | "lateral" | "lowloss" | "tap" | "ltap" | "reducer" | "couplings" | "wye" | "offset" | null;
  dwWye: { type: DwWyeType; ins: DwIns; conn: DwElbowConn };
  dwOs: { type: DwOsType; ins: DwIns; conn: DwElbowConn };
  dwCap: { type: DwCapType; ins: DwIns };
  dwRed: { type: DwRedType; ins: DwIns; conn: DwElbowConn };
  dwElbow: { type: DwElbowType; ins: DwIns; conn: DwElbowConn };
  dwMiter: { type: DwMiterType; ins: DwIns; conn: DwElbowConn };
  dwBull: { type: DwBullType; ins: DwIns; conn: DwElbowConn };
  dwTee: { type: DwTeeType; ins: DwIns; conn: DwElbowConn };
  dwCone: { type: DwConeType; ins: DwIns; conn: DwElbowConn };
  dwLat: { type: DwLatType; ins: DwIns; conn: DwElbowConn };
  dwTap: { type: DwTapType; ins: DwIns; conn: DwElbowConn };
  dwLtap: { type: DwLtapType; ins: DwIns; conn: DwElbowConn };
  dwLl: { type: DwLlType; ins: DwIns; conn: DwElbowConn };
  onBack: () => void;
  onOpen3d: (id: "elbow" | "miter" | "bullhead" | "tee" | "conical" | "lateral" | "lowloss" | "tap" | "ltap" | "reducer" | "couplings" | "wye" | "offset") => void;
  onClose3d: () => void;
}) {
  const open = model3d === "miter" ? dwMiter : model3d === "bullhead" ? dwBull : model3d === "tee" ? dwTee : model3d === "conical" ? dwCone : model3d === "lateral" ? dwLat : model3d === "lowloss" ? dwLl : model3d === "tap" ? dwTap : model3d === "ltap" ? dwLtap : dwElbow;
  return (
    <main className="flex min-h-svh flex-col bg-paper text-ink">
      <div className="sticky top-0 z-30 shadow-[0_2px_10px_rgb(0_28_64/0.25)]">
        <header className="flex items-center gap-2 bg-accent px-2 py-2 text-accent-ink" style={{ paddingTop: "max(0.5rem, env(safe-area-inset-top))" }}>
          <div className={HEADER_SLOT}>
            <button
              type="button"
              onClick={onBack}
              className="flex h-10 shrink-0 items-center gap-0.5 rounded-full bg-white/15 pr-3 pl-1.5 font-display text-base active:bg-white/25"
              aria-label="Back to fitting sheets"
            >
              <ChevronLeft className="size-6" />
              Back
            </button>
          </div>
          <div className="min-w-0 flex-1 text-center">
            <h1 className="font-display text-2xl leading-none tracking-wide whitespace-nowrap">3D MODELS</h1>
            <p className="truncate text-[11px] tracking-wider text-white/80 uppercase">Double wall round fittings</p>
          </div>
          <div className={`${HEADER_SLOT} justify-end`}>
            <HomeButton />
          </div>
        </header>
      </div>
      <ul className="mx-auto grid w-full max-w-3xl grid-cols-1 auto-rows-fr items-stretch gap-3 px-3 pt-4 pb-8 sm:grid-cols-2">
        {DW_FITTINGS.map((f) => (
          <li key={f.id} className="flex h-full flex-col gap-3 rounded-card border border-[#8e9bab]/60 bg-surface p-3 shadow-[0_2px_10px_rgb(0_28_64/0.12)]">
            <div className="flex items-start gap-3">
              <span className="grid size-20 shrink-0 place-items-center rounded-[0.65rem] bg-paper text-accent ring-1 ring-[#c5d0db]" aria-hidden="true">
                <DuctElbowIcon className="h-12 w-auto" gores={f.id === "elbow"} miter={f.id === "miter"} tee={f.id === "bullhead"} cross={f.id === "tee" || f.id === "conical"} conical={f.id === "conical"} lateral={f.id === "lateral"} lowLoss={f.id === "lowloss"} tap={f.id === "tap"} ltap={f.id === "ltap"} red={f.id === "reducer"} cap={f.id === "couplings"} wye={f.id === "wye"} os={f.id === "offset"} />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="line-clamp-2 font-display text-xl leading-tight text-accent">{f.name}</h2>
                <p className="line-clamp-2 min-h-[2lh] text-xs leading-snug text-ink">{f.text}</p>
                <p className="mt-0.5 truncate text-[11px] leading-snug text-muted">{f.source}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpen3d(f.id)}
              aria-haspopup="dialog"
              aria-label={`View 3D Model: ${f.name}`}
              className="btn-raised btn-raised-sm btn-primary mt-auto flex h-12 items-center justify-center gap-2 rounded-[0.65rem] font-display text-lg leading-none"
            >
              <Box className="size-5 shrink-0" />
              View 3D Model
            </button>
          </li>
        ))}
        <li
          role="note"
          className="flex h-full items-center justify-center rounded-card border-2 border-dashed border-[#8e9bab] bg-surface/60 p-3 text-center font-display text-lg leading-tight text-muted"
        >
          <span className="flex flex-col items-center">
            More fittings
            <span className="font-sans text-[10px] font-medium tracking-wider uppercase">Coming soon</span>
          </span>
        </li>
      </ul>
      {model3d && (
        <Suspense
          fallback={<div className="fixed inset-0 z-50 grid place-items-center bg-[#dfe5eb]/95 font-display text-lg text-accent">Loading 3D model…</div>}
        >
          {model3d === "reducer" ? (
            <DoubleWallReducer3D key="dwreducer" initialType={dwRed.type} initialIns={dwRed.ins} initialConn={dwRed.conn} onClose={onClose3d} />
          ) : model3d === "couplings" ? (
            <DoubleWallCaps3D key="dwcaps" initialType={dwCap.type} initialIns={dwCap.ins} onClose={onClose3d} />
          ) : model3d === "wye" ? (
            <DoubleWallWye3D key="dwwye" initialType={dwWye.type} initialIns={dwWye.ins} initialConn={dwWye.conn} onClose={onClose3d} />
          ) : model3d === "offset" ? (
            <DoubleWallOffset3D key="dwoffset" initialType={dwOs.type} initialIns={dwOs.ins} initialConn={dwOs.conn} onClose={onClose3d} />
          ) : (
          <DoubleWallElbow3D
            key={`dw${model3d}`}
            family={model3d === "miter" ? "miter" : model3d === "bullhead" ? "bullhead" : model3d === "tee" ? "tee" : model3d === "conical" ? "conical" : model3d === "lateral" ? "lateral" : model3d === "lowloss" ? "lowloss" : model3d === "tap" ? "tap" : model3d === "ltap" ? "ltap" : "gored"}
            initialType={open.type}
            initialIns={open.ins}
            initialConn={open.conn}
            onClose={onClose3d}
          />
          )}
        </Suspense>
      )}
    </main>
  );
}

const DoubleWallOvalReducer3D = lazy(() => import("@/components/double-wall-oval-reducer-3d"));
const DoubleWallOvalTee3D = lazy(() => import("@/components/double-wall-oval-tee-3d"));
const DoubleWallOvalConical3D = lazy(() => import("@/components/double-wall-oval-conical-3d"));
const DoubleWallOvalLateral3D = lazy(() => import("@/components/double-wall-oval-lateral-3d"));
const DoubleWallOvalWye3D = lazy(() => import("@/components/double-wall-oval-wye-3d"));
const DoubleWallOvalOffset3D = lazy(() => import("@/components/double-wall-oval-offset-3d"));
const DoubleWallOvalCouplings3D = lazy(() => import("@/components/double-wall-oval-couplings-3d"));
const DoubleWallOvalElbow3D = lazy(() => import("@/components/double-wall-oval-elbow-3d"));

/** Double wall oval fitting models: one card per sheet so far. */
const DWO_FITTINGS: { id: "elbow" | "tee" | "red" | "con" | "lat" | "wye" | "os" | "couplings"; lateral?: boolean; wye?: boolean; os?: boolean; name: string; text: string; source: string; conical?: boolean }[] = [
  {
    id: "elbow",
    name: "Elbows (D90HB5 / D60HB3 / D45HB3 / D30HB2)",
    text: "90°, 60°, 45° and 30° gored elbows · hard or easy bend · A × a · 2″ ends",
    source: "Sheet 1 · Elbows",
  },
  {
    id: "tee",
    name: "Tees & Crosses (DT90 / DRT90 / DC180 / DRC180)",
    text: "Tee and cross 90° / 180°, reducing types · main A × a · oval taps* · 2″ ends",
    source: "Sheet 2 · Tees and Crosses",
  },
  {
    id: "con",
    name: "Conical Tees & Conical Crosses (DOCT90 / DORCT90 / DOCC180 / DORCC180)",
    text: "Conical tee and cross 90° / 180°, reducing types · main A × a · conical oval taps · 2″ ends",
    source: "Sheet 3 · Conical Tees and Conical Crosses",
    conical: true,
  },
  {
    id: "lat",
    name: "Laterals (DOL45 / DORL45 / DOLC45 / DORLC45)",
    text: "Lateral and lateral cross 45°, reducing types · main A × a · oval 45° branches · 2″ ends",
    source: "Sheet 4 · Laterals",
    lateral: true,
  },
  {
    id: "red",
    name: "Reducers (DCR / DER)",
    text: "Concentric and eccentric reducer · A × a to B × b · R by A − B · 2″ collars",
    source: "Sheet 5 · Concentric and Eccentric Reducer",
  },
  {
    id: "wye",
    name: "Wye & Reducing Wye (DY45 / DRY45)",
    text: "Wye 45°, reducing wye · inlet A × a · two 45° oval branches · 2″ ends",
    source: "Sheet 6 · Wye and Reducing Wye",
    wye: true,
  },
  {
    id: "os",
    name: "Offset & Square to Round Transition (OS / SQ2RD)",
    text: "Double wall oval offset (L = A × 2) · square to oval transition · A × a · 2″ ends",
    source: "Sheet 7 · Offset and Square to Round Transition",
    os: true,
  },

  {
    id: "couplings",
    name: "Pipe & Fitting Coupling, End Cap & Start Collar (PC / FC / OEC / OF / BM)",
    text: "PC / FC couplings · OEC end cap · OF flange · BM bell mouth · A × a · 2″ couplings",
    source: "Sheet 8 · Pipe and Fitting Coupling, End Cap, and Start Collar",
  },
] as const;

/**
 * Double Wall Fittings > Oval > View 3D Model: the list of double wall oval fitting models (same page as the round
 * double wall list), each card opening its 3D model on top (its own history step).
 */
export function DoubleWallOvalFittingsPage({
  model3d,
  dwRed,
  dwOelbow,
  dwOtee,
  dwOcon,
  dwOlat,
  dwOwye,
  dwOos,
  dwOcap,
  onBack,
  onOpen3d,
  onClose3d,
}: {
  model3d: "red" | "elbow" | "tee" | "con" | "lat" | "wye" | "os" | "couplings" | null;
  dwOtee: { type: DwOTeeType; ins: DwIns; conn: DwElbowConn };
  dwOcon: { type: DwOConType; ins: DwIns; conn: DwElbowConn };
  dwOlat: { type: DwOLatType; ins: DwIns; conn: DwElbowConn };
  dwOwye: { type: DwOWyeType; ins: DwIns; conn: DwElbowConn };
  dwOos: { type: DwOOsType; ins: DwIns; conn: DwElbowConn };
  dwOcap: { type: DwOCapType; ins: DwIns };
  dwOelbow: { type: DwOElbowType; bend: OvalBend; ins: DwIns; conn: DwElbowConn };
  dwRed: { type: DwRedType; ins: DwIns; conn: DwElbowConn };
  onBack: () => void;
  onOpen3d: (id: "red" | "elbow" | "tee" | "con" | "lat" | "wye" | "os" | "couplings") => void;
  onClose3d: () => void;
}) {
  return (
    <main className="flex min-h-svh flex-col bg-paper text-ink">
      <div className="sticky top-0 z-30 shadow-[0_2px_10px_rgb(0_28_64/0.25)]">
        <header className="flex items-center gap-2 bg-accent px-2 py-2 text-accent-ink" style={{ paddingTop: "max(0.5rem, env(safe-area-inset-top))" }}>
          <div className={HEADER_SLOT}>
            <button
              type="button"
              onClick={onBack}
              className="flex h-10 shrink-0 items-center gap-0.5 rounded-full bg-white/15 pr-3 pl-1.5 font-display text-base active:bg-white/25"
              aria-label="Back to fitting sheets"
            >
              <ChevronLeft className="size-6" />
              Back
            </button>
          </div>
          <div className="min-w-0 flex-1 text-center">
            <h1 className="font-display text-2xl leading-none tracking-wide whitespace-nowrap">3D MODELS</h1>
            <p className="truncate text-[11px] tracking-wider text-white/80 uppercase">Double wall oval fittings</p>
          </div>
          <div className={`${HEADER_SLOT} justify-end`}>
            <HomeButton />
          </div>
        </header>
      </div>
      <ul className="mx-auto grid w-full max-w-3xl grid-cols-1 auto-rows-fr items-stretch gap-3 px-3 pt-4 pb-8 sm:grid-cols-2">
        {DWO_FITTINGS.map((f) => (
          <li key={f.id} className="flex h-full flex-col gap-3 rounded-card border border-[#8e9bab]/60 bg-surface p-3 shadow-[0_2px_10px_rgb(0_28_64/0.12)]">
            <div className="flex items-start gap-3">
              <span className="grid size-20 shrink-0 place-items-center rounded-[0.65rem] bg-paper text-accent ring-1 ring-[#c5d0db]" aria-hidden="true">
                <DuctElbowIcon className="h-12 w-auto" red={f.id === "red"} gores={f.id === "elbow"} cross={f.id === "tee"} conical={"conical" in f && f.conical} lateral={"lateral" in f && f.lateral} wye={"wye" in f && f.wye} os={"os" in f && f.os} cap={f.id === "couplings"} />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="line-clamp-2 font-display text-xl leading-tight text-accent">{f.name}</h2>
                <p className="line-clamp-2 min-h-[2lh] text-xs leading-snug text-ink">{f.text}</p>
                <p className="mt-0.5 truncate text-[11px] leading-snug text-muted">{f.source}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpen3d(f.id)}
              aria-haspopup="dialog"
              aria-label={`View 3D Model: ${f.name}`}
              className="btn-raised btn-raised-sm btn-primary mt-auto flex h-12 items-center justify-center gap-2 rounded-[0.65rem] font-display text-lg leading-none"
            >
              <Box className="size-5 shrink-0" />
              View 3D Model
            </button>
          </li>
        ))}
        <li
          role="note"
          className="flex h-full items-center justify-center rounded-card border-2 border-dashed border-[#8e9bab] bg-surface/60 p-3 text-center font-display text-lg leading-tight text-muted"
        >
          <span className="flex flex-col items-center">
            More fittings
            <span className="font-sans text-[10px] font-medium tracking-wider uppercase">Coming soon</span>
          </span>
        </li>
      </ul>
      {model3d && (
        <Suspense
          fallback={<div className="fixed inset-0 z-50 grid place-items-center bg-[#dfe5eb]/95 font-display text-lg text-accent">Loading 3D model…</div>}
        >
          {model3d === "tee" ? (
            <DoubleWallOvalTee3D key="dwo-tee" initialType={dwOtee.type} initialIns={dwOtee.ins} initialConn={dwOtee.conn} onClose={onClose3d} />
          ) : model3d === "couplings" ? (
            <DoubleWallOvalCouplings3D key="dwo-cap" initialType={dwOcap.type} initialIns={dwOcap.ins} onClose={onClose3d} />
          ) : model3d === "os" ? (
            <DoubleWallOvalOffset3D key="dwo-os" initialType={dwOos.type} initialIns={dwOos.ins} initialConn={dwOos.conn} onClose={onClose3d} />
          ) : model3d === "wye" ? (
            <DoubleWallOvalWye3D key="dwo-wye" initialType={dwOwye.type} initialIns={dwOwye.ins} initialConn={dwOwye.conn} onClose={onClose3d} />
          ) : model3d === "lat" ? (
            <DoubleWallOvalLateral3D key="dwo-lat" initialType={dwOlat.type} initialIns={dwOlat.ins} initialConn={dwOlat.conn} onClose={onClose3d} />
          ) : model3d === "con" ? (
            <DoubleWallOvalConical3D key="dwo-con" initialType={dwOcon.type} initialIns={dwOcon.ins} initialConn={dwOcon.conn} onClose={onClose3d} />
          ) : model3d === "elbow" ? (
            <DoubleWallOvalElbow3D key="dwo-elbow" initialType={dwOelbow.type} initialBend={dwOelbow.bend} initialIns={dwOelbow.ins} initialConn={dwOelbow.conn} onClose={onClose3d} />
          ) : (
            <DoubleWallOvalReducer3D key="dwo-red" initialType={dwRed.type} initialIns={dwRed.ins} initialConn={dwRed.conn} onClose={onClose3d} />
          )}
        </Suspense>
      )}
    </main>
  );
}
