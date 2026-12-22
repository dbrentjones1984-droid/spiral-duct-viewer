// Single Wall Duct · Round: Brent's redesigned catalog sheets 1-5 (single-wall-round.pdf), plus sheet 6 "Manifolding"
// (Manifold Spiral Pipe; sheet only, no 3D model), also added as page 6 of the PDF.
// The PDF is image-only (one ~1100x1430 scan per page), so the sheets are shown as WebP images at that full
// resolution; the original PDF is offered as a download.

const base = import.meta.env.BASE_URL;

export const SW_ROUND_PDF = {
  href: `${base}docs/Spiral-Systems-Single-Wall-Round-Duct.pdf`,
  fileName: "Spiral-Systems-Single-Wall-Round-Duct.pdf",
  sizeLabel: "8.7 MB",
};

export const SW_ROUND_SHEETS = [
  {
    n: 1,
    title: "Stock Pipe and Fittings",
    src: `${base}sheets/single-wall-round-1.webp`,
    w: 1103,
    h: 1426,
    alt: "Sheet 1, Single Wall Round, Stock Pipe and Fittings: Spiral Systems stock galvanized gauges by diameter (3 to 24 inch), spiral pipe and fitting gauge, and stocking notes.",
  },
  {
    n: 2,
    title: "Positive Pressure Gauges",
    src: `${base}sheets/single-wall-round-2.webp`,
    w: 1103,
    h: 1426,
    alt: "Sheet 2, Single Wall Round, Positive Pressure: spiral duct and fitting construction standards, gauges for +2, +4 and +10 inch W.G., 3 to 84 inch diameter.",
  },
  {
    n: 3,
    title: "Negative Pressure Gauges",
    src: `${base}sheets/single-wall-round-3.webp`,
    w: 1102,
    h: 1427,
    alt: "Sheet 3, Single Wall Round, Negative Pressure: spiral duct and fitting construction standards, gauges for -2, -4 and -10 inch W.G., 3 to 48 inch diameter, with reinforcement ring notes.",
  },
  {
    n: 4,
    title: "Aluminum & Underground PVC Coated Gauges",
    src: `${base}sheets/single-wall-round-4.webp`,
    w: 1102,
    h: 1427,
    alt: "Sheet 4, Single Wall Round: Aluminum 3003-H14 gauges for +2 and -2 inch W.G., and underground PVC coated spiral duct gauges with load specifications.",
  },
  {
    n: 5,
    title: "Material & Fabrication Options",
    src: `${base}sheets/single-wall-round-5.webp`,
    w: 1133,
    h: 1388,
    alt: "Sheet 5, Single Wall Round, Spiral Pipe and Fittings Material and Fabrication Options: galvanized, paint grade, aluminum, PVC coated and stainless steel gauges and fitting construction.",
  },
  {
    n: 6,
    title: "Manifolding",
    src: `${base}sheets/single-wall-round-6.webp`,
    w: 1117,
    h: 1408,
    alt: "Sheet 6, Single Wall Round, Manifolding (Manifold Spiral Pipe): 14 inch spiral pipe with an 8 inch conical tap (CT) and 8 inch straight tap (ST) installed and a 10 inch reducer installed, and the same pipe with grille taps installed. Reduces installation cost by eliminating most pipe and fitting connections; sections up to 20 feet, numbered and color-coded by floor or AHU; factory installed flanges available; taps installed as specified by the drawing; fewer joints means less duct leakage; standard taps tack welded and sealed (continuously welded taps available).",
  },
] as const;

// Single Wall Duct · Oval: Brent's two "Single Wall Oval Nominal Sizes - Gauge Chart" images, kept as sent (sheet 1 plain,
// sheet 2 shaded rows; a few cells differ and Brent said to keep both as is), plus sheet 3 "Spiral Pipe / Long-Seam Pipe"
// (sheet only, no 3D model), also added as page 3 of the PDF. Shown the same way as Round (WebP at full resolution); the
// PDF download is all three pages in the same order.
export const SW_OVAL_PDF = {
  href: `${base}docs/Spiral-Systems-Single-Wall-Oval-Duct.pdf`,
  fileName: "Spiral-Systems-Single-Wall-Oval-Duct.pdf",
  sizeLabel: "2.0 MB",
};

export const SW_OVAL_SHEETS = [
  {
    n: 1,
    title: "Nominal Sizes · Gauge Chart",
    src: `${base}sheets/single-wall-oval-1.webp`,
    w: 1103,
    h: 1426,
    alt: "Sheet 1, Single Wall Oval, Nominal Sizes Gauge Chart (positive pressure, 1995 SMACNA): initial spiral diameter by oval major axis (8 to 60 inch, 24/22/20/18 gauge) and minor axis (4 to 30 inch).",
  },
  {
    n: 2,
    title: "Nominal Sizes · Gauge Chart (shaded rows)",
    src: `${base}sheets/single-wall-oval-2.webp`,
    w: 1105,
    h: 1423,
    alt: "Sheet 2, Single Wall Oval, Nominal Sizes Gauge Chart with shaded rows (positive pressure, 1995 SMACNA): initial spiral diameter by oval major axis (8 to 60 inch, 24/22/20/18 gauge) and minor axis (4 to 30 inch).",
  },
  {
    n: 3,
    title: "Spiral Pipe / Long-Seam Pipe",
    src: `${base}sheets/single-wall-oval-3.webp`,
    w: 1167,
    h: 1348,
    alt: "Sheet 3, Single Wall Oval, Spiral Pipe / Long-Seam Pipe: spiral oval pipe, standard length 10'-0\", and long-seam oval pipe, standard length 5'-0\", each drawn with major axis A, minor axis a and length L.",
  },
] as const;

// Single Wall Fittings · Round: Brent's fitting sheets (sheet 1 = catalog page 7 "Gored Elbows", sheet 2 = "Mitered Elbows", sheet 3 = "Bullhead Tees", sheet 4 = "Tees and Crosses", sheet 5 = "Conical Tees and Conical Crosses", sheet 6 = "Laterals", sheet 7 = "Straight and Conical Taps", sheet 8 = "Lateral Taps", sheet 9 = "Concentric and Eccentric Reducer", sheet 10 = "Pipe Coupling and Fitting Coupling, End Cap, Start Collar, End Cap/Plug, Bellmouth", sheet 11 = "Wye and Reducing Wye", sheet 12 = "Offset and Square-to-Round Transition", sheet 13 = "Clam Shell Hangers", sheet 14 = "Access Doors / Duct Connectors", sheet 15 = "Grille Taps"). To add sheets: put the
// images in public/sheets/single-wall-round-fittings-<n>.webp and list them below (the page subtitle counts them), and
// replace public/docs/Spiral-Systems-Single-Wall-Round-Fittings.pdf (and its sizeLabel) with the full PDF.
/** Single Wall Fittings · Oval: Brent's oval fitting sheets (1: Elbows, 2: Mitered Elbows, 3: Tees and Crosses, 4: Conical Tees and Conical Crosses, 5: Low-Loss Tees and Crosses, 6: Laterals, 7: Concentric and Eccentric Reducer, 8: Wye and Reducing Wye, 9: Pipe Coupling and Fitting Coupling, End Cap, Start Collar, End Cap/Plug, Bellmouth, 10: Offset and Square-to-Round Transition). The PDF is built from the sheets, one per page. */
export const SWF_OVAL_PDF = {
  href: `${base}docs/Spiral-Systems-Single-Wall-Oval-Fittings.pdf`,
  fileName: "Spiral-Systems-Single-Wall-Oval-Fittings.pdf",
  sizeLabel: "2.4 MB",
};

export const SWF_OVAL_SHEETS = [
  {
    n: 1,
    title: "Elbows",
    src: `${base}sheets/single-wall-oval-fittings-1.webp`,
    w: 1169,
    h: 1346,
    alt: "Single Wall Oval, Elbows: 90HB5 90° 5-piece, 60HB3 60° 3-piece, 45HB3 45° 3-piece and 30HB2 30° 2-piece elbows, A x α ends with 2 inch straight collars. Standard centerline radius 1-1/2 times diameter: R = 1.5 x A for a hard bend, R = 1.5 x α for an easy bend.",
  },
  {
    n: 2,
    title: "Mitered Elbows",
    src: `${base}sheets/single-wall-oval-fittings-2.webp`,
    w: 1123,
    h: 1401,
    alt: "Single Wall Oval, Mitered Elbows: 02PV90 H and 02PV90 E, 90° 2-piece mitered elbow with vanes. H (hard): A x α, turning the wide way, end view a wide by A tall, 5 turning vanes on the miter. E (easy): α x A, turning the flat way, end view A wide by a tall, 2 vanes. 2 inch collar on the inlet, 4 inch leg past the throat.",
  },
  {
    n: 3,
    title: "Tees and Crosses",
    src: `${base}sheets/single-wall-oval-fittings-3.webp`,
    w: 1163,
    h: 1352,
    alt: "Single Wall Oval, Tees and Crosses: 0T90 tee 90° (main A x a, branch B x b, L = B + 3 inch), 0RT90 reducing tee 90° (A x a in, reducer R to B x b, branch C x c, L = C + 3 inch), 0C180 cross 180° (branches B x b top and C x c bottom, L = B + 3 inch, B > C) and 0RC180 reducing cross 180° (A x a in, reducer R to B x b, branches C x c top and D x d bottom, L = B + 3 inch, C > D); 2 inch ends, R refer to reducer drawing.",
  },
  {
    n: 4,
    title: "Conical Tees and Conical Crosses",
    src: `${base}sheets/single-wall-oval-fittings-4.webp`,
    w: 1145,
    h: 1373,
    alt: "Single Wall Oval, Conical Tees and Conical Crosses: OCT90 conical tee 90° (main A x a, conical branch B x b, L = B + 5 inch), ORCT90 reducing conical tee 90° (A x a in, reducer R to B x b, conical branch C x c, L = C + 5 inch), OCC180 conical cross 180° (conical branches B x b top and C x c bottom, L = B + 5 inch, B > C) and ORCC180 reducing conical cross 180° (A x a in, reducer R to B x b, conical branches C x c top and D x d bottom, L = C + 5 inch, C > D); 2 inch ends and collars, R refer to reducer drawing.",
  },
  {
    n: 5,
    title: "Low-Loss Tees and Crosses",
    src: `${base}sheets/single-wall-oval-fittings-5.webp`,
    w: 1105,
    h: 1423,
    alt: "Single Wall Oval, Low-Loss Tees and Crosses: OT90-L tee 90° (main A x a, low-loss branch B x b, L = B + 7 inch, T = 4 inch), ORT90-L reducing tee 90° (A x a in, reducer R to B x b, low-loss branch C x c, L = C + 7 inch, T = 4 inch), a cross 180° (branches B x b top and C x c bottom, L = B + 7 inch, B > C, T = 4 inch) and a reducing cross 180° (A x a in, reducer R to B x b, branches C x c top and D x d bottom, L = C + 7 inch, C > D, T = 4 inch), the crosses labelled OT90-L and ORT90-L on the sheet; 2 inch ends and collars, R refer to reducer drawing.",
  },
  {
    n: 6,
    title: "Laterals",
    src: `${base}sheets/single-wall-oval-fittings-6.webp`,
    w: 1120,
    h: 1404,
    alt: "Single Wall Oval, Laterals: OL45 lateral 45° (main A x a, branch B x b at 45°, L = B x 1.414 + 3 inch), ORL45 reducing lateral 45° (A x a in, reducer R to B x b, branch C x c at 45°, L = C x 1.414 + 3 inch), OLC45 lateral cross 45° (branches B x b top and C x c bottom at 45°, L = B x 1.414 + 3 inch, B > C) and ORLC45 reducing lateral cross 45° (A x a in, reducer R to B x b, branches C x c top and D x d bottom at 45°, L = C x 1.414 + 3 inch, C < D on the sheet); 2 inch ends and collars, R refer to reducer drawing.",
  },
  {
    n: 7,
    title: "Concentric and Eccentric Reducer",
    src: `${base}sheets/single-wall-oval-fittings-7.webp`,
    w: 1131,
    h: 1391,
    alt: "Single Wall Oval, Concentric and Eccentric Reducer: CR concentric reducer (A x a to B x b, 2 inch ends, transition R; reduction A - B 1 to 4 inch R 4, 5 to 8 inch R 8, 9 to 12 inch R 12, 13 to 16 inch R 16) and ER eccentric reducer (A x a to B x b, one side kept in line, 2 inch ends, transition R; reduction A - B 1 to 3 inch R 6, otherwise R = (A - B) x 1.5); end view of the oval with major axes A and B and minor axes a and b.",
  },
  {
    n: 8,
    title: "Wye and Reducing Wye",
    src: `${base}sheets/single-wall-oval-fittings-8.webp`,
    w: 1150,
    h: 1368,
    alt: "Single Wall Oval, Wye and Reducing Wye: Y45 wye 45 degrees (inlet A x a with a 2 inch end, two A x a legs at 45 degrees each side with 2 inch ends) and RY45 reducing wye 45 degrees (inlet A x a, legs B x b and C x c, each with a reducer R and a 2 inch end; to order list A, B and C; R = refer to reducer drawing)",
  },
  {
    n: 9,
    title: "Pipe Coupling and Fitting Coupling, End Cap, Start Collar, End Cap/Plug, Bellmouth",
    src: `${base}sheets/single-wall-oval-fittings-9.webp`,
    w: 1132,
    h: 1390,
    alt: "Single Wall Oval, Pipe Coupling and Fitting Coupling, End Cap, Start Collar, End Cap/Plug, Bellmouth: PC pipe coupling (A x a, 2 inch wide, pipe to pipe connections), FC fitting coupling (A x a, 2 inch wide, fitting to fitting connections), OEC oval end cap (size A), OF oval flange (size A, 2 inch deep with a 1 inch collar) and BM bell mouth (A x a neck, 3 inch high, flaring to B x b; to order list A, B equals A + 4 inch)",
  },
  {
    n: 10,
    title: "Offset and Square-to-Round Transition",
    src: `${base}sheets/single-wall-oval-fittings-10.webp`,
    w: 1128,
    h: 1394,
    alt: "Single Wall Oval, Offset and Square-to-Round Transition: OS offset (A x a both ends with 2 inch ends, an angled middle section shifting the centreline by the OFFSET; L = A x 2) and SQ2RD square to round transition (a rectangular W x H end to an oval A - a end with a 2 inch end, corners fanned in flat triangles to the oval's rounded ends; L by the table on the largest of H or W minus the round diameter: 3 to 8 inch L 12, 9 to 14 inch L 18, 15 to 26 inch L 24, 27 inch and larger L 36)",
  },
] as const;

export const SWF_ROUND_PDF = {
  href: `${base}docs/Spiral-Systems-Single-Wall-Round-Fittings.pdf`,
  fileName: "Spiral-Systems-Single-Wall-Round-Fittings.pdf",
  sizeLabel: "3.4 MB",
};

export const SWF_ROUND_SHEETS = [
  {
    n: 1,
    title: "Gored Elbows",
    src: `${base}sheets/single-wall-round-fittings-1.webp`,
    w: 1140,
    h: 1380,
    alt: "Single Wall Round, Gored Elbows (catalog page 7): E90 90° 5-piece, E60 60° 3-piece, E45 45° 3-piece and E30 30° 2-piece elbows, 2 inch straight ends, standard centerline radius 1-1/2 times diameter (R = 1.5 x A).",
  },
  {
    n: 2,
    title: "Mitered Elbows",
    src: `${base}sheets/single-wall-round-fittings-2.webp`,
    w: 1146,
    h: 1373,
    alt: "Single Wall Round, Mitered Elbows: MEV90 90° 2-piece mitered elbow with vanes (8-9 inch 2 vanes, 10-14 inch 3, 15-19 inch 4, 20-60 inch 5), ME90 90° 2-piece mitered elbow, 3P90 and 3P90H 90° 3-piece elbows; 2 inch collars, 4 inch leg; standard centerline radius 1-1/2 times diameter (R = 1.5 x A).",
  },
  {
    n: 3,
    title: "Bullhead Tees",
    src: `${base}sheets/single-wall-round-fittings-3.webp`,
    w: 1113,
    h: 1414,
    alt: "Single Wall Round, Bullhead Tees: BT90 bullhead tee 90° and BTV90 bullhead tee 90° with vanes; branch A, run outlets B and C with 2 inch ends, body length L = A + 3 inch, reducers R (refer to reducer drawing).",
  },
  {
    n: 4,
    title: "Tees and Crosses",
    src: `${base}sheets/single-wall-round-fittings-4.webp`,
    w: 1132,
    h: 1390,
    alt: "Single Wall Round, Tees and Crosses: T90 tee 90° (L = B + 3 inch), RT90 reducing tee 90° (L = C + 3 inch), C180 cross 180° (L = largest tap + 3 inch) and RC180 reducing cross 180° (L = largest tap + 3 inch); main A, 2 inch ends, reducers R (refer to reducer drawing).",
  },
  {
    n: 5,
    title: "Conical Tees and Conical Crosses",
    src: `${base}sheets/single-wall-round-fittings-5.webp`,
    w: 1124,
    h: 1399,
    alt: "Single Wall Round, Conical Tees and Conical Crosses: CT90 conical tee 90° (L = B + 5 inch), RCT90 reducing conical tee 90° (L = C + 5 inch), CC180 conical cross 180° (L = B + 5 inch, B > C) and RCC180 reducing conical cross 180° (L = C + 5 inch, C > D); main A, conical taps with 2 inch collars and a 5 inch cone, 2 inch ends, reducers R (refer to reducer drawing).",
  },
  {
    n: 6,
    title: "Laterals",
    src: `${base}sheets/single-wall-round-fittings-6.webp`,
    w: 1132,
    h: 1390,
    alt: "Single Wall Round, Laterals: L45 lateral 45° (L = B x 1.414 + 3 inch), RL45 reducing lateral 45° (L = C x 1.414 + 3 inch), LC45 lateral cross 45° (L = B x 1.414 + 3 inch, B > C) and RLC45 reducing lateral cross 45° (L = C x 1.414 + 3 inch, C > D); main A, 45° branches with 2 inch collars, 2 inch ends, reducers R (refer to reducer drawing).",
  },
  {
    n: 7,
    title: "Straight and Conical Taps",
    src: `${base}sheets/single-wall-round-fittings-7.webp`,
    w: 1132,
    h: 1411,
    alt: "Single Wall Round, Straight and Conical Taps: SST90 straight saddle tap 90° and CT90 saddle tap 90° (order by A and P, pipe size; field installed, with a saddle, 1 inch), ST90 tap 90° and CT90 tap 90° (order by A and P; saddle not included; factory or field installed); 5 inch taps with 2 inch ends, the pipe P dashed.",
  },
  {
    n: 8,
    title: "Lateral Taps",
    src: `${base}sheets/single-wall-round-fittings-8.webp`,
    w: 1132,
    h: 1392,
    alt: "Single Wall Round, Lateral Taps: LST45 lateral saddle tap 45° (order by A and P, pipe size; L = C x 1.414 + 3 inch) and LT45 lateral tap 45° (order by A and P; L = C x 1.414; saddle not included; factory or field installed); 45° branches A with 2 inch collars, the pipe P dashed.",
  },
  {
    n: 9,
    title: "Concentric and Eccentric Reducer",
    src: `${base}sheets/single-wall-round-fittings-9.webp`,
    w: 1132,
    h: 1333,
    alt: "Single Wall Round, Concentric and Eccentric Reducer: large end A and small end B, each a 2 inch end, with the reducer R between. CR concentric reducer, R by reduction A - B: 1 to 4 inch R 4, 5 to 8 inch R 8, 9 to 12 inch R 12, 13 to 16 inch R 16. ER eccentric reducer (flat on one side): reduction 1 to 3 inch R 6, else R = (A - B) x 1.5.",
  },
  {
    n: 10,
    title: "Pipe Coupling, Fitting Coupling, End Cap, Start Collar, Bellmouth",
    src: `${base}sheets/single-wall-round-fittings-10.webp`,
    w: 1132,
    h: 1319,
    alt: "Single Wall Round, Pipe Coupling and Fitting Coupling, End Cap, Start Collar, End Cap/Plug, Bellmouth: PC pipe coupling (pipe to pipe connections) and FC fitting coupling (fitting to fitting connections), each a 2 inch band of diameter A; EC end cap, diameter A; SC start collar, a 2 inch collar A with a 1 inch collar (flange) around it; BM bell mouth, 3 inch high, to order list A, B equals A + 4 inch.",
  },
  {
    n: 11,
    title: "Wye and Reducing Wye",
    src: `${base}sheets/single-wall-round-fittings-11.webp`,
    w: 1132,
    h: 1339,
    alt: "Single Wall Round, Wye and Reducing Wye: Y45 wye 45 degree, inlet A at the bottom with a 2 inch end, splitting into two branches at 45 degrees, each branch end A with a 2 inch end. RY45 reducing wye 45 degree, to order list A, B and C: inlet A, left branch B and right branch C, each branch with a reducer R and a 2 inch end; R = refer to reducer drawing.",
  },
  {
    n: 12,
    title: "Offset and Square-to-Round Transition",
    src: `${base}sheets/single-wall-round-fittings-12.webp`,
    w: 1132,
    h: 1375,
    alt: "Single Wall Round, Offset and Square-to-Round Transition: OS offset, diameter A both ends with 2 inch ends, the centerline shifted by the OFFSET, L = A x 2. SQ2RD square to round transition, rectangular end H x W to round A with a 2 inch end, length L. Table: A (largest length H or W minus round diameter) 3 to 8 inch, L 12 inch; 9 to 14 inch, L 18; 15 to 26 inch, L 24; 27 inch and larger, L 36.",
  },
  {
    n: 13,
    title: "Clam Shell Hangers",
    src: `${base}sheets/single-wall-round-fittings-13.webp`,
    w: 1132,
    h: 1288,
    alt: "Single Wall Round, Clam Shell Hangers: whole clam shell hanger, two half-round straps around the pipe with their flat 2 inch ears stacked on each side, each with a pre-drilled 7/16 inch hole for the threaded rod; half clam shell hanger, the bottom half only, a U strap with 2 inch ears and 7/16 inch holes hung on threaded rods. To order list pipe size; threaded rod not included. Strap width and gauge by pipe diameter: 3 to 15 inch, 1 inch wide x 20 gauge; 16 to 28 inch, 1 inch x 18 gauge; 30 to 38 inch, 1 inch x 16 gauge; 40 to 64 inch, 1-1/2 inch wide x 16 gauge.",
  },
  {
    n: 14,
    title: "Access Doors / Duct Connectors",
    src: `${base}sheets/single-wall-round-fittings-14.webp`,
    w: 1132,
    h: 1368,
    alt: "Single Wall Round, Access Doors and Duct Connectors: access door, a solid, leak proof, insulated access door for round ducts (photo), pressure rating +20 inch W.G. to -10 inch W.G., service temperature -20 to 200 degrees F, options non-insulated, observation and high temperature. Door size by duct size: 8 x 4 inch door for 5 to 9 inch duct; 12 x 8 for 10 to 20 inch; 16 x 12 for 21 to 36 inch; 24 x 18 for 37 to 64 inch. Duct connection flanges: Spiralmate by Ductmate Industries, available sizes 10 thru 72 inch, factory installed or loose for field installation, galvanized, stainless steel, PVC coated or aluminized, with a section showing the inner ring flanges, closure ring, gasket, sealant and fastener; Accuflange by Accuduct Manufacturing, available sizes 10 thru 96 inch, factory installed or loose for field installation, galvanized, paint grade, stainless steel, PVC coated or aluminum, with a section showing the 1.38 inch flange, 3/8 inch gap, #10 TEK screw at center, 5/16 x 3/4 inch neoprene gasket, 2 inch leg and seal on the spiral pipe lockseam.",
  },
  {
    n: 15,
    title: "Grille Taps",
    src: `${base}sheets/single-wall-round-fittings-15.webp`,
    w: 1132,
    h: 1387,
    alt: "Single Wall Round, Grille Taps: a rectangular collar W wide along the pipe and H high on the side of the round pipe, the pipe drawn in red for reference. GT, field installation, grille tap with no saddle. GTS, field installation, grille tap with a 1 inch saddle included around the collar's base. GTI, factory installed on pipe, grille tap installed, tack welded and sealed on to the duct. To order each, list W, H and pipe size.",
  },
] as const;

// Double Wall Duct · Round: Brent's sheet 1 "Stock Pipe and Fittings" (Double Wall Round Spiral Pipe and Fittings
// Construction), sheet 2 "Positive Pressure Gauges" (galvanized / paint grade / stainless gauge tables) and sheet 3
// "Aluminum Gauges" (aluminum 3003-H14); sheets 2 and 3 are sheets only, no 3D model. Sheet 4 "Access Doors / Duct
// Connectors" (printed page 17), sheet 5 "Grille Taps" (GTD / GTSD / GTID, printed page 18) and sheet 6 "Manifolding"
// (printed page 19) are sheets only, no 3D model (Brent: no 3D needed). All kept as sent. The PDF is the images, one
// per letter page, pixels unchanged (lossless).
export const DW_ROUND_PDF = {
  href: `${base}docs/Spiral-Systems-Double-Wall-Round-Duct.pdf`,
  fileName: "Spiral-Systems-Double-Wall-Round-Duct.pdf",
  sizeLabel: "7.5 MB",
};

export const DW_OVAL_SHEETS = [
  {
    n: 1,
    title: "Nominal I.D. Sizes · Gauge Chart",
    src: `${base}sheets/double-wall-oval-1.webp`,
    w: 1100,
    h: 1430,
    alt: "Sheet 1, Double Wall Oval, Nominal I.D. Sizes Gauge Chart (positive pressure, 1996 SMACNA): initial spiral diameter by oval nominal major axis (8 to 60 inch; 24 gauge 8 to 17, 22 gauge 18 to 22, 20 gauge 23 to 46, 18 gauge 48 to 60) and minor axis (4 to 30 inch).",
  },
  {
    n: 2,
    title: "Actual I.D. Sizes · Gauge Chart",
    src: `${base}sheets/double-wall-oval-2.webp`,
    w: 1100,
    h: 1430,
    alt: "Sheet 2, Double Wall Oval, Actual I.D. Sizes Gauge Chart (positive pressure, 1996 SMACNA): initial spiral diameter by oval actual major axis (decimal sizes) and minor axis (4 to 30 inch), 24/22/20/18 gauge.",
  },
  {
    n: 3,
    title: "Spiral Pipe / Long-Seam Pipe",
    src: `${base}sheets/double-wall-oval-3.webp`,
    w: 1100,
    h: 1430,
    alt: "Sheet 3, Double Wall Oval, Spiral Pipe / Long-Seam Pipe: spiral oval pipe, standard length 10'-0″, and long-seam oval pipe, standard length 5'-0″, each marked A x a and L, with the inner liner dashed.",
  },
] as const;

export const DW_OVAL_PDF = {
  href: `${base}docs/Spiral-Systems-Double-Wall-Oval-Duct.pdf`,
  fileName: "Spiral-Systems-Double-Wall-Oval-Duct.pdf",
  sizeLabel: "4.1 MB",
};

export const DW_ROUND_SHEETS = [
  {
    n: 1,
    title: "Stock Pipe and Fittings",
    src: `${base}sheets/double-wall-round-1.webp`,
    w: 1113,
    h: 1414,
    alt: "Sheet 1, Double Wall Round, Stock Pipe and Fittings: Double Wall Round Spiral Pipe and Fittings Construction. Solid / Solid: solid materials on both the outer and inner shells. Solid / Perforated: solid outer shell, perforated inner shell. Standard double wall pipe and fittings have 1 inch thick, 1-1/2 lb density fiberglass insulation; pipe lengths 1 to 20 feet (specify when ordering); standard fittings have a solid inner liner, perforated liner when specified; insulation 1, 2 or 3 inch thick, 1-1/2 lb density; standard slip joint construction, other connections on request; all SMACNA pressure classes; positive or negative systems.",
  },
  {
    n: 2,
    title: "Positive Pressure Gauges",
    src: `${base}sheets/double-wall-round-2.webp`,
    w: 1108,
    h: 1419,
    alt: "Sheet 2, Double Wall Round, Positive Pressure Spiral Duct and Fittings Construction Standards, for galvanized, paint grade and stainless steel. Gauges by inner diameter, spiral pipe / fittings, for the I.D. (inner liner) and O.D. (outer shell). +2 inch W.G.: 3 to 14 inch, I.D. 26 / 26, O.D. 26 / 26; 15 to 26 inch, I.D. 26* / 24, O.D. 26 / 24; 27 to 36 inch, I.D. 24* / 22, O.D. 24 / 22; 37 to 50 inch, I.D. 22* / 20, O.D. 22 / 20; 51 to 60 inch, I.D. 20* / 18, O.D. 20 / 18; 61 to 86 inch, I.D. 18* / 18, O.D. 18 / 16. +4 inch W.G.: 3 to 13 inch, I.D. 26 / 26, O.D. 26 / 26; 14 to 18 inch, I.D. 26 / 24, O.D. 26 / 24; 19 to 26 inch, I.D. 26* / 24, O.D. 24 / 22; 27 to 36 inch, I.D. 24* / 22, O.D. 22 / 20; 37 to 50 inch, I.D. 22* / 20, O.D. 20 / 20; 51 to 60 inch, I.D. 20* / 18, O.D. 18 / 18; 61 to 86 inch, I.D. 18* / 18, O.D. 18 / 16. +10 inch W.G.: 3 to 11 inch, I.D. 26 / 26, O.D. 26 / 26; 12 to 15 inch, I.D. 26 / 24, O.D. 26 / 24; 16 to 26 inch, I.D. 26* / 24, O.D. 24 / 20; 27 to 36 inch, I.D. 24* / 22, O.D. 22 / 20; 37 to 50 inch, I.D. 22* / 20, O.D. 20 / 20; 51 to 60 inch, I.D. 20* / 18, O.D. 18 / 18; 61 to 86 inch, I.D. 18* / 18, O.D. 18 / 16. * Beaded spiral pipe and fittings. Notes: a) if longitudinal seam duct is required, the fitting gauge standards will apply; b) standard inner liner for all duct is solid galvanized steel, regardless of outer material; c) standard inner liner for all fittings is solid galvanized steel, regardless of outer material.",
  },
  {
    n: 3,
    title: "Aluminum Gauges",
    src: `${base}sheets/double-wall-round-3.webp`,
    w: 1055,
    h: 1491,
    alt: "Sheet 3, Double Wall Round Spiral Duct Construction Standards, aluminum 3003-H14. Gauges by inner diameter, spiral pipe / fittings, I.D. gauges at +2 inch W.G. and O.D. gauges at -2 inch W.G. (the same values on both sides): 3 to 8 inch, .025 / .032 inch; 9 to 14 inch, .025 / .032; 15 to 26 inch, .032 / .040; 27 to 36 inch, .040 / .050; 37 to 50 inch, .050 / .063; 51 to 60 inch, .063 / .071; 61 to 84 inch, spiral pipe NA, fittings .090. NA: not available or not assigned.",
  },
  {
    n: 4,
    title: "Access Doors / Duct Connectors",
    src: `${base}sheets/double-wall-round-4.webp`,
    w: 1100,
    h: 1429,
    alt: "Sheet 4, Double Wall Round, Access Doors / Duct Connectors (printed page 17). Access door: solid, leak proof, insulated, access door for round ducts. Pressure rating +20 inch W.G. to -10 inch W.G.; service temperature range -20 F to 200 F; options non-insulated, observation, and high temperature. Door size / duct size: 8 x 4 inch, 5 to 9 inch; 12 x 8 inch, 10 to 20 inch; 16 x 12 inch, 21 to 36 inch; 24 x 18 inch, 37 to 64 inch. Duct connection flanges: Spiralmate by Ductmate Industries, Inc., available sizes 10 to 72 inch, factory installed or loose for field installation, material options galvanized, stainless steel, PVC coated, aluminized; cross-section labels inner ring (flanges), closure ring, duct wall, gasket, sealant, fastener. Accuflange by Accuduct Manufacturing, Inc., available sizes 10 to 96 inch, factory installed or loose for field installation, material options galvanized, paint grade, stainless steel, PVC coated, aluminum; cross-section dimensions 1-3/8 inch high, 3/8 inch between flanges, 2 inch flange, 5/16 x 3/4 inch neoprene gasket, #8 SMC screw at center, spiral pipe lockseam and seal labeled.",
  },
  {
    n: 5,
    title: "Grille Taps",
    src: `${base}sheets/double-wall-round-5.webp`,
    w: 1100,
    h: 1430,
    alt: "Sheet 5, Double Wall Round, Grille Taps (printed page 18): a rectangular collar W wide along the pipe and H high on the side of the double wall round pipe, the inner liner and insulation drawn in red. GTD (Field Installation), grille tap (no saddle). GTSD (Field Installation), grille tap with 1 inch saddle included. GTID (Factory Installed on Pipe), grille tap installed. Each: to order list W, H, & pipe size. R = refer to reducer drawing.",
  },
  {
    n: 6,
    title: "Manifolding",
    src: `${base}sheets/double-wall-round-6.webp`,
    w: 1100,
    h: 1430,
    alt: "Sheet 6, Double Wall Round, Manifolding (printed page 19). Top: 14 inch I.D. spiral pipe with an 8 inch I.D. CT installed on top and an 8 inch ST installed below, ending in a 14 x 10 inch I.D. reducer (installed). Bottom: 14 inch I.D. spiral pipe with two grille taps installed, ending in a 14 x 10 inch I.D. reducer (installed). Manifolded spiral pipe: reduces installation cost (eliminates a majority of the pipe / fitting connections; round sections available in length up to 20'-0 inch; all manifolded sections are numbered and color coded; factory installed flanges are available); taps are installed on the pipe as specified by the drawing; manifolding reduces duct leakage by eliminating the number of joints; standard taps are tack welded and sealed (continuously welded taps are available).",
  },
] as const;

// Double Wall Fittings · Round: Brent's sheets "Gored Elbows" (DE90 / DE60 / DE45 / DE30), "Mitered Elbows" (DMEV90 /
// DME90 / D3P90 / D3P90H; printed page 5), "Bullhead Tees" (DBT90 / DBTV90; printed page 6), "Tees and Crosses"
// (DT90 / DRT90 / DC180 / DRC180; printed page 7, with the address banner) and "Conical Tees and Conical Crosses"
// (DCT90 / DRCT90 / DCC180 / DRCC180; printed page 8, with the address banner) (the "Low-Loss Tees and Crosses" sheet, printed page 9,
// moved to Double Wall Oval per Brent) and "Laterals" (DL45 / DRL45 / DLC45 /
// DRLC45; printed page 9, with the address banner) and "Straight Taps and Conical Taps" (DSST90 / DCT90 saddle / DST90 / DCT90
// no saddle; printed page 11, with the address banner) and "Laterals Taps" (DLST45 / DLT45, printed "LT45", shown as DLT45 per Brent; printed page 12) and "Concentric and Eccentric Reducer" (DCR / DER; printed page 13, with the address banner) and "Pipe and Fitting Coupling, End Cap, and Start Collar" (DPC / DFC / DEC; printed page 14; no start collar is drawn) and "Double Wall Round" offset and square to round transition (DOS / DSQ2RD; printed page 16; its L table prints with no rows), each with its own 3D model, kept as sent. More fitting sheets get added here the same way (public/sheets/double-wall-round-fittings-<n>.webp, listed
// below, and one page each in the PDF). The PDF is the image on a letter page, pixels unchanged (lossless).
export const DWF_ROUND_PDF = {
  href: `${base}docs/Spiral-Systems-Double-Wall-Round-Fittings.pdf`,
  fileName: "Spiral-Systems-Double-Wall-Round-Fittings.pdf",
  sizeLabel: "9.0 MB",
};

export const DWF_ROUND_SHEETS = [
  {
    n: 1,
    title: "Gored Elbows",
    src: `${base}sheets/double-wall-round-fittings-1.webp`,
    w: 1122,
    h: 1402,
    alt: "Double Wall Round Fittings, Gored Elbows: DE90, 90 degree 5-piece elbow; DE60, 60 degree 3-piece elbow; DE45, 45 degree 3-piece elbow; DE30, 30 degree 2-piece elbow. Each drawn with its outer shell in blue and the inner liner dashed in red, the inner collar sticking out past the outer shell at both ends, A dimensioned across the end, 2 inch end dimensions, and R the radius. Standard center line radius equals 1-1/2 times diameter, R = 1.5 x A.",
  },
  {
    n: 2,
    title: "Mitered Elbows",
    src: `${base}sheets/double-wall-round-fittings-2.webp`,
    w: 1125,
    h: 1398,
    alt: "Double Wall Round Fittings, Mitered Elbows: DMEV90, 90 degree 2-piece mitered elbow with vanes (8 to 9 inch diameter A, 2 vanes; 10 to 14 inch, 3; 15 to 19 inch, 4; 20 to 60 inch, 5); DME90, 90 degree 2-piece mitered elbow; both with a 4 inch leg past the inside corner and 2 inch ends. D3P90, 90 degree 3-piece elbow, and D3P90H, 90 degree 3-piece elbow with a collar B on top in line with the lower leg, 5 inch above the top of the elbow; 2 inch ends, R the radius. Outer shell in blue, inner liner dashed in red, the inner collar sticking out past the outer shell at each end. Standard center line radius equals 1-1/2 times diameter, R = 1.5 x A.",
  },
  {
    n: 3,
    title: "Bullhead Tees",
    src: `${base}sheets/double-wall-round-fittings-3.webp`,
    w: 1103,
    h: 1426,
    alt: "Double Wall Round Fittings, Bullhead Tees: DBT90, bullhead tee 90 degree, and DBTV90, bullhead tee 90 degree with vanes (curved splitter vanes inside the body turning the flow left and right). Each drawn with its outer shell in blue and the inner liner dashed in red: a straight body of length L with the inlet A coming into the bottom with a 2 inch collar each side, and on each end a reducer R down to B on the left and C on the right, each with a 2 inch end. L = A + 3 inch. R = refer to reducer drawing.",
  },
  {
    n: 4,
    title: "Tees and Crosses",
    src: `${base}sheets/double-wall-round-fittings-4.webp`,
    w: 1125,
    h: 1398,
    alt: "Double Wall Round, Tees and Crosses. DT90, tee 90 degree: main A at both ends with a tap B on top, 2 inch ends and collars, L = B + 3 inch. DRT90, reducing tee 90 degree: A in on the left, tap C on top, reducer R down to B on the right, L = B + 3 inch, R = refer to reducer drawing. DC180, cross 180 degree: A at both ends, tap B on top and tap C on the bottom, L = largest tap + 3 inch. DRC180, reducing cross 180 degree: A in, tap D on top and tap C on the bottom, reducer R down to B, L = largest tap + 3 inch, R = refer to reducer drawing. Outer shell in blue, inner liner dashed.",
  },
  {
    n: 5,
    title: "Conical Tees and Conical Crosses",
    src: `${base}sheets/double-wall-round-fittings-5.webp`,
    w: 1123,
    h: 1401,
    alt: "Double Wall Round, Conical Tees and Conical Crosses. Each tap is a cone 5 inch tall from the main, then a 2 inch collar. DCT90, conical tee 90 degree: main A at both ends with a cone tap B on top, 2 inch ends, L = B + 5 inch. DRCT90, reducing conical tee 90 degree: A in on the left, cone tap C on top, reducer R down to B on the right, L = C + 5 inch, R = refer to reducer drawing. DCC180, conical cross 180 degree: A at both ends, cone tap B on top and cone tap C on the bottom, L = largest tap + 5 inch. DRCC180, reducing conical cross 180 degree: A in, cone tap C on top and cone tap D on the bottom, reducer R down to B, L = largest tap + 5 inch, R = refer to reducer drawing. Outer shell in blue, inner liner dashed.",
  },
  {
    n: 6,
    title: "Laterals",
    src: `${base}sheets/double-wall-round-fittings-6.webp`,
    w: 1123,
    h: 1401,
    alt: "Double Wall Round, Laterals. Each branch is at 45 degree, with 2 inch straight on its heel and a 2 inch collar; 2 inch ends on the main. DL45, lateral 45 degree: main A at both ends with branch B on top, L = C x 1.414 + 3 inch as printed. DRL45, reducing lateral 45 degree: A in on the left, branch C on top, reducer R down to B on the right, L = C x 1.414 + 3 inch, R = refer to reducer drawing. DLC45, lateral cross 45 degree: A at both ends, branch B on top and branch C on the bottom, L = B x 1.414 + 3 inch, B greater than C. DRLC45, reducing lateral cross 45 degree: A in, branch C on top and branch D on the bottom, reducer R down to B, L = C x 1.414 + 3 inch, C greater than D, R = refer to reducer drawing. Outer shell in blue, inner liner dashed.",
  },
  {
    n: 7,
    title: "Straight Taps and Conical Taps",
    src: `${base}sheets/double-wall-round-fittings-7.webp`,
    w: 1122,
    h: 1402,
    alt: "Double Wall Round, Straight Taps and Conical Taps. Each tap A sits on top of pipe P, 5 inch tall with a 2 inch collar at the top; to order list B and P (pipe size). DSST90, straight saddle tap 90 degree: a straight collar on a saddle, with a 1 inch dimension at the saddle. DCT90, saddle tap 90 degree: a conical collar on a saddle. DST90, tap 90 degree, saddle not included: a straight collar. DCT90, tap 90 degree, saddle not included: a conical collar. Outer shell in blue, inner liner and pipe dashed in red.",
  },
  {
    n: 8,
    title: "Laterals Taps",
    src: `${base}sheets/double-wall-round-fittings-8.webp`,
    w: 1123,
    h: 1401,
    alt: "Double Wall Round, Laterals Taps. Each tap leans at 45 degree on pipe P, with a 2 inch outer collar and the inner collar 2 inch beyond it; to order list A and P (pipe size); the tap is labelled C on the drawing. DLST45, lateral saddle tap 45 degree: on a saddle plate, L = C x 1.414 + 3 inch. DLT45, lateral tap 45 degree, saddle not included (printed LT45): L = C x 1.414. Outer shell in blue, inner liner and pipe dashed in red.",
  },
  {
    n: 9,
    title: "Concentric and Eccentric Reducer",
    src: `${base}sheets/double-wall-round-fittings-9.webp`,
    w: 1101,
    h: 1429,
    alt: "Double Wall Round, Concentric and Eccentric Reducer. DCR, double wall concentric reducer: side view from the large end A down to the small end B, a 2 inch collar on each end and the reducer length R between. R by reduction A minus B: 1 to 4 inches, R 4; 5 to 8, R 8; 9 to 12, R 12; 13 to 16, R 16. DER, double wall eccentric reducer: the same 2 inch collars, flat along the bottom with the small end B offset down. R by reduction A minus B: 1 to 3 inches, R 6; otherwise R equals A minus B times 1.5. Outer shell in blue, inner liner dashed in red.",
  },
  {
    n: 10,
    title: "Pipe and Fitting Coupling, End Cap, and Start Collar",
    src: `${base}sheets/double-wall-round-fittings-10.webp`,
    w: 1100,
    h: 1430,
    alt: "Double Wall Round, Pipe and Fitting Coupling, End Cap, and Start Collar (no start collar is drawn). DPC, pipe coupling, for pipe to pipe connections: side view of size A, an outer band over a longer inner piece, with a 2 inch dimension from the band's edge to the centre line. DFC, fitting coupling, for fitting to fitting connections: the same, with dashed centre lines. DEC, end cap: a thin disc in side view beside its round end view, both size A.",
  },
  {
    n: 11,
    title: "Wye and Reducing Wye",
    src: `${base}sheets/double-wall-round-fittings-11.webp`,
    w: 1100,
    h: 1430,
    alt: "Double Wall Round, Wye and Reducing Wye. DY45, wye 45 degree: inlet A at the bottom with a 2 inch end, splitting into two branches at 45 degrees, each branch end A with a 2 inch end. DRY45, reducing wye 45 degree: inlet A with a 2 inch end, two branches at 45 degrees, each with a reducer R and a 2 inch end; R = refer to reducer drawing. Outer shell in blue, inner liner dashed in red.",
  },
  {
    n: 12,
    title: "Offset and Square to Round Transition",
    src: `${base}sheets/double-wall-round-fittings-12.webp`,
    w: 1100,
    h: 1430,
    alt: "Double Wall Round, Offset and Square to Round Transition. DOS, offset: round A on both ends with 2 inch ends, the second end raised by the OFFSET; L = A times 2. DSQ2RD, square to round transition: rectangular H by W end to round A with a 2 inch end, length L. Table header: A, largest length H or W minus round diameter, and L in inches, with no rows. Outer shell in blue, inner liner dashed in red.",
  },
] as const;

// Double Wall Fittings · Oval: ordered by printed catalog page. Sheet 1 Brent's "Double Wall Oval · Elbows" (D90HB5 /
// D60HB3 / D45HB3 / D30HB2; printed page 4), with its own 3D model; sheet 2 "DOUBLE WALL OVAL · Mitered Elbows"
// (02PV90 H / 02PV90 E, printed without a D prefix; printed page 5), with its own 3D model; sheet 3 "Double Wall Oval · Tees and Crosses"
// (DT90 / DRT90 / DC180 / DRC180; printed page 7), with its own 3D model; sheet 4 "DOUBLE WALL OVAL · Conical Tees and
// Conical Crosses" (DOCT90 / DORCT90 / DOCC180 / DORCC180; printed page 8), with its own 3D model; sheet 5 "Low-Loss Tees and Crosses"
// (DOT90L / DORT90L / DOT90-L / DORT90-L, the last two drawn as crosses though printed "TEE 90°"; printed page 9, the banner
// prints "DOUBLE WALL ROUND", kept exactly as printed; moved here from Double Wall Round per Brent), with its own 3D model; sheet 6 "Double Wall Oval · Laterals" (DOL45 / DORL45 / DOLC45 / DORLC45; printed page 10), with its own 3D model; sheet 7 "Concentric and Eccentric Reducer" (DCR /
// DER; printed page 11, with the address banner), with its own 3D model; sheet 8 "Double Wall Oval · Wye and Reducing Wye"
// (DY45 / DRY45; printed page 12), with its own 3D model; sheet 9 "Offset and Square to Round Transition"
// (OS / SQ2RD, printed without a D prefix; printed page 13, banner without a subtitle), with its own 3D model; sheet 10 "Pipe and Fitting Coupling,
// End Cap, and Start Collar" (PC / FC / OEC / OF / BM, printed without a D prefix; printed page 14), with its own 3D model. All kept as sent. More oval fitting sheets get added here the same way
// (public/sheets/double-wall-oval-fittings-<n>.webp, listed below, and one page each in the PDF). The PDF is the image on a
// letter page, pixels unchanged (lossless).
export const DWF_OVAL_PDF = {
  href: `${base}docs/Spiral-Systems-Double-Wall-Oval-Fittings.pdf`,
  fileName: "Spiral-Systems-Double-Wall-Oval-Fittings.pdf",
  sizeLabel: "8.5 MB",
};

export const DWF_OVAL_SHEETS = [
  {
    n: 1,
    title: "Elbows",
    src: `${base}sheets/double-wall-oval-fittings-1.webp`,
    w: 1100,
    h: 1430,
    alt: "Double Wall Oval, Elbows (printed page 4). D90HB5, 90 degree 5-piece elbow; D60HB3, 60 degree 3-piece elbow; D45HB3, 45 degree 3-piece elbow; D30HB2, 30 degree 2-piece elbow. Each flat oval A by a on both ends with 2 inch ends, centre line radius R. Standard center line radius equals 1-1/2 times diameter: R = 1.5 x A, hard bend; R = 1.5 x a, easy bend. Available in both hard bend and easy bend. Outer shell in blue, inner liner dashed in red.",
  },
  {
    n: 2,
    title: "Mitered Elbows",
    src: `${base}sheets/double-wall-oval-fittings-2.webp`,
    w: 1100,
    h: 1430,
    alt: "Double Wall Oval, Mitered Elbows (printed page 5). 02PV90 H, 90 degree 2-piece mitered elbow with vanes, hard bend: side view with the section A by a, A upright in the plane of the bend, the end view a tall flat oval a wide and A tall; 2 inch ends and 4 inches at the throat, curved turning vanes along the 45 degree miter seam. 02PV90 E, 90 degree 2-piece mitered elbow with vanes, easy bend: side view with the section a by A, a upright in the plane of the bend, the end view a wide flat oval A across and a tall; 2 inch ends and 4 inches at the throat, curved turning vanes along the 45 degree miter seam. Outer shell in blue, inner liner dashed in red.",
  },
  {
    n: 3,
    title: "Tees and Crosses",
    src: `${base}sheets/double-wall-oval-fittings-3.webp`,
    w: 1100,
    h: 1430,
    alt: "Double Wall Oval, Tees and Crosses (printed page 7). DT90, tee 90 degree: main A on both ends with 2 inch ends, tap B on top with a 2 inch end; L = B + 3 inches. DRT90, reducing tee 90 degree: main A in, tap C on top, reducer R to outlet B; L = B + 3 inches; R = refer to reducer drawing. DC180, cross 180 degree: main A both ends, tap B on top and tap C on the bottom; L = largest tap + 3 inches. DRC180, reducing cross 180 degree: main A in, tap D on top and tap C on the bottom, reducer R to outlet B; L = largest tap + 3 inches; R = refer to reducer drawing. All ends have 2 inch collars. Outer shell in blue, inner liner dashed in red.",
  },
  {
    n: 4,
    title: "Conical Tees and Conical Crosses",
    src: `${base}sheets/double-wall-oval-fittings-4.webp`,
    w: 1100,
    h: 1430,
    alt: "Double Wall Oval, Conical Tees and Conical Crosses (printed page 8). DOCT90, conical tee 90 degree: main A by a on both ends with 2 inch ends, conical tap B by b on top with a 2 inch end, the cone 5 inches tall; L = B + 5 inches. DORCT90, reducing conical tee 90 degree: main A by a in, conical tap C by c on top, reducer R to outlet B by b; L = C + 5 inches; R = refer to reducer drawing. DOCC180, conical cross 180 degree: main A by a both ends, conical tap B by b on top and C by c on the bottom; L = B + 5 inches, B > C. DORCC180, reducing conical cross 180 degree: main A by a in, conical tap C by c on top and D by d on the bottom, reducer R to outlet B by b; L = C + 5 inches, C > D; R = refer to reducer drawing. All ends have 2 inch collars. Outer shell in blue, inner liner dashed in red.",
  },
  {
    n: 5,
    title: "Low-Loss Tees and Crosses",
    src: `${base}sheets/double-wall-oval-fittings-5.webp`,
    w: 1100,
    h: 1430,
    alt: "Double Wall Oval, Low-Loss Tees and Crosses (printed page 9; the banner prints \"DOUBLE WALL ROUND\" as sent). Each tap flares out in a curved low-loss saddle into the main, T = 4 inches from the main up to its 2 inch collar; 2 inch ends on the main. DOT90L, low-loss tee 90 degree: main A by a at both ends with low-loss tap B by b on top, L = B + 7 inches. DORT90L, reducing tee 90 degree: main A by a in, low-loss tap C by c on top, reducer R down to outlet B by b, L = C + 7 inches, T = 4 inches, R = refer to reducer drawing. DOT90-L, printed tee 90 degree but drawn as a cross: main A by a at both ends, low-loss tap B by b on top and C by c on the bottom, L = B + 7 inches, B greater than C, T = 4 inches. DORT90-L, printed reducing tee 90 degree but drawn as a reducing cross: main A by a in, low-loss tap C by c on top and D by d on the bottom, reducer R to outlet B by b, L = C + 7 inches, C greater than D, T = 4 inches, R = refer to reducer drawing. Outer shell in blue, inner liner dashed in red, in blue label boxes.",
  },
  {
    n: 6,
    title: "Laterals",
    src: `${base}sheets/double-wall-oval-fittings-6.webp`,
    w: 1100,
    h: 1430,
    alt: "Double Wall Oval, Laterals (printed page 10). Each branch is an oval 45 degree branch leaning to the outlet, with 2 inch straight on its short side and a 2 inch collar; 2 inch ends on the main. DOL45, lateral 45 degree: main A by a at both ends, branch B by b on top, L = C x 1.414 + 3 inches as printed (no C on the drawing; read as B). DORL45, reducing lateral 45 degree: main A by a in, branch C by c on top, reducer R to outlet B by b, L = C x 1.414 + 3 inches, R = refer to reducer drawing. DOLC45, lateral cross 45 degree: main A by a at both ends, branch B by b on top and C by c on the bottom, L = B x 1.414 + 3 inches, B greater than C. DORLC45, reducing lateral cross 45 degree: main A by a in, branch C by c on top and D by d on the bottom, reducer R to outlet B by b, L = C x 1.414 + 3 inches, C greater than D, R = refer to reducer drawing. Outer shell in blue, inner liner dashed in red.",
  },
  {
    n: 7,
    title: "Concentric and Eccentric Reducer",

    src: `${base}sheets/double-wall-oval-fittings-7.webp`,
    w: 1100,
    h: 1430,
    alt: "Double Wall Oval, Concentric and Eccentric Reducer. DCR, double wall concentric reducer: side view from the large end A by a down to the small end B by b, a 2 inch collar on each end and the reducer length R between; the end view shows the outer flat oval A by a and the inner dashed flat oval B by b. R by reduction A minus B: 1 to 4 inches, R 4; 5 to 8, R 8; 9 to 12, R 12; 13 to 16, R 16. DER, double wall eccentric reducer: the same 2 inch collars, flat along the bottom with the small end B by b offset down. R by reduction A minus B: 1 to 3 inches, R 6; otherwise R equals A minus B times 1.5. Outer shell in blue, inner liner dashed in red.",
  },
  {
    n: 8,
    title: "Wye and Reducing Wye",
    src: `${base}sheets/double-wall-oval-fittings-8.webp`,
    w: 1100,
    h: 1430,
    alt: "Double Wall Oval, Wye and Reducing Wye (printed page 12). DY45, wye 45 degree: inlet A by a at the bottom with a 2 inch end, splitting into two A by a branches at 45 degrees each side, each with a 2 inch end. DRY45, reducing wye 45 degree: inlet A by a with a 2 inch end, left branch B by b and right branch C by c, each with a reducer R and a 2 inch end; R = refer to reducer drawing. Outer shell in blue, inner liner dashed in red.",
  },
  {
    n: 9,
    title: "Offset and Square to Round Transition",
    src: `${base}sheets/double-wall-oval-fittings-9.webp`,
    w: 1100,
    h: 1430,
    alt: "Double Wall Oval, offset and square to round transition (printed page 13, banner with no subtitle). OS, offset: oval A by a at both ends with 2 inch collars, the centreline shifted by the OFFSET, L = A x 2. SQ2RD, square to round transition: rectangular W by H end with a 2 inch end to oval A by a with a 2 inch oval collar; the end view shows W across and H upright around the oval A by a. Table: A minus (largest length H or W minus round diameter): 3 to 8 inches, L 12; 9 to 14, L 18; 15 to 26, L 24; 27 inches and larger, L 36. Outer shell in blue, inner liner dashed in red.",
  },
  {
    n: 10,
    title: "Pipe and Fitting Coupling, End Cap, and Start Collar",
    src: `${base}sheets/double-wall-oval-fittings-10.webp`,
    w: 1100,
    h: 1430,
    alt: "Double Wall Oval, Pipe and Fitting Coupling, End Cap, and Start Collar (printed page 14). PC, pipe coupling, pipe to pipe connections: oval A by a band 2 inches long. FC, fitting coupling, fitting to fitting connections: oval A by a sleeve 2 inches long. OEC, oval end cap: a flat oval A by a disc. OF, oval flange: 1 inch flange, 2 inch deep, 1 inch collar. BM, bell mouth, to order list A: A by a top, 3 inches tall, flared to B by b, B equals A + 4 inches. Outer shell in blue, inner liner dashed in red.",
  },
] as const;

const sheetCount = (n: number) => (n === 1 ? "sheet 1" : `sheets 1-${n}`);

/** What a sheet page shows: Round and Oval use the same page. */
export type SheetDoc = {
  title: string;
  subtitle: string;
  sheets: readonly { n: number; title: string; src: string; w: number; h: number; alt: string }[];
  pdf: { href: string; fileName: string; sizeLabel: string };
  /** Which 3D model "View 3D Model" opens ("fittings": the list of fitting models); null = not built yet ("Coming soon"). */
  model: "round" | "oval" | "fittings" | "dw-round" | "dw-oval" | null;
};

export const SW_ROUND_DOC: SheetDoc = {
  title: "SINGLE WALL ROUND",
  subtitle: "Spiral duct · sheets 1-6",
  sheets: SW_ROUND_SHEETS,
  pdf: SW_ROUND_PDF,
  model: "round",
};

export const SW_OVAL_DOC: SheetDoc = {
  title: "SINGLE WALL OVAL",
  subtitle: "Spiral duct · sheets 1-3",
  sheets: SW_OVAL_SHEETS,
  pdf: SW_OVAL_PDF,
  model: "oval",
};

export const SWF_ROUND_DOC: SheetDoc = {
  title: "SINGLE WALL ROUND",
  subtitle: `Fittings · ${sheetCount(SWF_ROUND_SHEETS.length)}`,
  sheets: SWF_ROUND_SHEETS,
  pdf: SWF_ROUND_PDF,
  model: "fittings",
};

export const SWF_OVAL_DOC: SheetDoc = {
  title: "SINGLE WALL OVAL",
  subtitle: `Fittings · ${sheetCount(SWF_OVAL_SHEETS.length)}`,
  sheets: SWF_OVAL_SHEETS,
  pdf: SWF_OVAL_PDF,
  model: "fittings",
};

export const DW_ROUND_DOC: SheetDoc = {
  title: "DOUBLE WALL ROUND",
  subtitle: `Spiral pipe · ${sheetCount(DW_ROUND_SHEETS.length)}`,
  sheets: DW_ROUND_SHEETS,
  pdf: DW_ROUND_PDF,
  model: "dw-round",
};

export const DW_OVAL_DOC: SheetDoc = {
  title: "DOUBLE WALL OVAL",
  subtitle: `Spiral pipe · ${sheetCount(DW_OVAL_SHEETS.length)}`,
  sheets: DW_OVAL_SHEETS,
  pdf: DW_OVAL_PDF,
  model: "dw-oval",
};

export const DWF_ROUND_DOC: SheetDoc = {
  title: "DOUBLE WALL ROUND",
  subtitle: `Fittings · ${sheetCount(DWF_ROUND_SHEETS.length)}`,
  sheets: DWF_ROUND_SHEETS,
  pdf: DWF_ROUND_PDF,
  model: "fittings",
};

export const DWF_OVAL_DOC: SheetDoc = {
  title: "DOUBLE WALL OVAL",
  subtitle: `Fittings · ${sheetCount(DWF_OVAL_SHEETS.length)}`,
  sheets: DWF_OVAL_SHEETS,
  pdf: DWF_OVAL_PDF,
  model: "fittings",
};

/**
 * Double wall fittings gauges (Double Wall Duct sheet 2, +2" W.G. galvanized, fittings column, by inner diameter): the
 * inner liner (I.D.) and the outer shell (O.D.) are the same gauge up to 60". Used by the double wall gored elbow model.
 */
export function dwFittingGauge(id: number) {
  return id <= 14 ? 26 : id <= 26 ? 24 : id <= 36 ? 22 : id <= 50 ? 20 : 18;
}

/** Stock sizes and gauges from sheet 1 (used by the 3D model's size picker). */
export const STOCK_DIAMETERS = [3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20, 22, 24] as const;

export function stockGauge(diameter: number) {
  if (diameter <= 9) return { pipe: 26, fitting: 22 };
  if (diameter <= 18) return { pipe: 26, fitting: 24 };
  return { pipe: 24, fitting: 22 };
}

/** Downloadable submittal sheets (header button). Not precached, same as the catalog PDF (docs/ is skipped). */
export const SUBMITTAL_SHEETS = [
  {
    id: "single-wall",
    title: "Single Wall Submittal",
    href: `${base}docs/Single-Wall-Submittal.pdf`,
    fileName: "Single Wall Submittal.pdf",
    sizeLabel: "333 KB",
  },
  {
    id: "double-wall",
    title: "Double Wall Submittal",
    href: `${base}docs/Double-Wall-Submittal.pdf`,
    fileName: "Double Wall Submittal.pdf",
    sizeLabel: "320 KB",
  },
] as const;
