import { useEffect, useRef, useState } from "react";
import { House } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { InstallButton } from "@/components/install-button";
import { SubmittalSheetsButton } from "@/components/submittal-sheets";
import { DoubleWallDuctIcon } from "@/components/double-wall-duct-icon";
import { DuctElbowIcon } from "@/components/duct-elbow-icon";
import { SpiralDuctIcon } from "@/components/spiral-duct-icon";
import { SheetPage } from "@/components/sheet-page";
import { HomePage } from "@/home/home-page";
import { DoubleWallFittingsPage, DoubleWallOvalFittingsPage, FittingsPage, OvalFittingsPage } from "@/components/fittings-page";
import { HOME_BUTTONS, SHAPES, type HomeButtonId, type Shape } from "@/lib/catalog";
import { CATALOG_HASH, goBack, goHomepage, navigate, dwOvalHash, SWF_BT90_3D_HASH, SWF_CAP_3D_HASH, SWF_CTEE_3D_HASH, SWF_DS90_3D_HASH, SWF_E90_3D_HASH, SWF_LAT_3D_HASH, SWF_LTAP_3D_HASH, SWF_ME90_3D_HASH, SWF_RED_3D_HASH, SWF_MODELS_HASH, SWF_ROUND_HASH, SWF_TAP_3D_HASH, SWF_TEE_3D_HASH, DW_OVAL_HASH, SW_OVAL_3D_HASH, SW_OVAL_HASH, SW_ROUND_3D_HASH, SW_ROUND_HASH, SWF_WYE_3D_HASH, SWF_OS_3D_HASH, SWF_HANGER_3D_HASH, SWF_GRILLE_3D_HASH, SWF_OVAL_HASH, SWFO_MODELS_HASH, DW_ROUND_HASH, dwRoundHash, DWF_ROUND_HASH, DWF_ROUND_3D_HASH, DWF_OVAL_HASH, DWF_OVAL_3D_HASH, dwOredHash, dwOelbowHash, dwOmiterHash, dwOteeHash, dwOconHash, dwOllHash, dwOlatHash, dwOwyeHash, dwOosHash, dwOcapHash, dwRedHash, dwCapHash, dwWyeHash, dwOsHash, dwBullHash, dwElbowHash, dwMiterHash, dwConeHash, dwLatHash, dwLtapHash, dwLlHash, dwTapHash, dwTeeHash, ovalElbowHash, ovalCteeHash, ovalLatHash, ovalLlteeHash, ovalRedHash, ovalWyeHash, ovalCapHash, ovalOsHash, ovalMiterHash, ovalTeeHash, useHashRoute } from "@/lib/route";
import { DW_OVAL_DOC, DW_ROUND_DOC, DWF_OVAL_DOC, DWF_ROUND_DOC, SW_OVAL_DOC, SW_ROUND_DOC, SWF_OVAL_DOC, SWF_ROUND_DOC } from "@/lib/sheets";

function SingleWallElbowIcon({ className }: { className?: string }) {
  return <DuctElbowIcon className={className} innerWall={false} />;
}

const HOME_ICONS = {
  "single-duct": SpiralDuctIcon,
  "single-fitting": SingleWallElbowIcon,
  "double-duct": DoubleWallDuctIcon,
  "double-fitting": DuctElbowIcon,
} as const;

/** Pages that exist so far. Everything else in the drop-downs just shows its selection for now. */
function pageFor(group: HomeButtonId, shape: Shape) {
  if (group === "single-duct" && shape === "Round") return SW_ROUND_HASH;
  if (group === "single-duct" && shape === "Oval") return SW_OVAL_HASH;
  if (group === "single-fitting" && shape === "Round") return SWF_ROUND_HASH;
  if (group === "single-fitting" && shape === "Oval") return SWF_OVAL_HASH;
  if (group === "double-duct" && shape === "Round") return DW_ROUND_HASH;
  if (group === "double-duct" && shape === "Oval") return DW_OVAL_HASH;
  if (group === "double-fitting" && shape === "Round") return DWF_ROUND_HASH;
  if (group === "double-fitting" && shape === "Oval") return DWF_OVAL_HASH;
  return null;
}

export default function App() {
  const route = useHashRoute();
  // Tab + Round/Oval choice live here so they are still shown when coming back from a sheet page.
  const [group, setGroup] = useState<HomeButtonId | null>(null);
  const [shape, setShape] = useState<Shape | null>(null);

  const siteKey = route.page === "site" ? route.site : "";
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route.page, siteKey]);

  if (route.page === "sw-round") {
    return (
      <SheetPage
        doc={SW_ROUND_DOC}
        model3d={route.model3d}
        onBack={() => goBack(CATALOG_HASH)}
        onOpen3d={() => navigate(SW_ROUND_3D_HASH)}
        onClose3d={() => goBack(SW_ROUND_HASH)}
      />
    );
  }
  if (route.page === "sw-oval") {
    return (
      <SheetPage
        key="sw-oval"
        doc={SW_OVAL_DOC}
        model3d={route.model3d}
        onBack={() => goBack(CATALOG_HASH)}
        onOpen3d={() => navigate(SW_OVAL_3D_HASH)}
        onClose3d={() => goBack(SW_OVAL_HASH)}
      />
    );
  }
  if (route.page === "dw-round") {
    // Double Wall Duct · Round: same sheet page as Single Wall Round; View 3D Model opens the double wall pipe.
    return (
      <SheetPage
        key="dw-round"
        doc={DW_ROUND_DOC}
        model3d={route.model3d}
        dw={{ type: route.dwType, ins: route.dwIns, conn: route.dwConn }}
        onBack={() => goBack(CATALOG_HASH)}
        onOpen3d={() => navigate(dwRoundHash())}
        onClose3d={() => goBack(DW_ROUND_HASH)}
      />
    );
  }
  if (route.page === "dw-oval") {
    // Double Wall Duct · Oval: same sheet page as Double Wall Round; View 3D Model opens the double wall oval duct.
    return (
      <SheetPage
        key="dw-oval"
        doc={DW_OVAL_DOC}
        model3d={route.model3d}
        dw={{ type: route.dwType, ins: route.dwIns, conn: route.dwConn }}
        dwoPipe={route.dwPipe}
        onBack={() => goBack(CATALOG_HASH)}
        onOpen3d={() => navigate(dwOvalHash())}
        onClose3d={() => goBack(DW_OVAL_HASH)}
      />
    );
  }
  if (route.page === "dwf-round") {
    // Double Wall Fittings · Round: same sheet page as the other fittings; View 3D Model opens the list of models.
    return (
      <SheetPage
        key="dwf-round"
        doc={DWF_ROUND_DOC}
        model3d={false}
        onBack={() => goBack(CATALOG_HASH)}
        onOpen3d={() => navigate(DWF_ROUND_3D_HASH)}
        onClose3d={() => {}}
      />
    );
  }
  if (route.page === "dwf-models") {
    return (
      <DoubleWallFittingsPage
        model3d={route.model3d}
        dwElbow={route.dwElbow}
        dwMiter={route.dwMiter}
        dwBull={route.dwBull}
        dwTee={route.dwTee}
        dwCone={route.dwCone}
        dwLat={route.dwLat}
        dwTap={route.dwTap}
        dwLtap={route.dwLtap}
        dwLl={route.dwLl}
        dwRed={route.dwRed}
        dwCap={route.dwCap}
        dwWye={route.dwWye}
        dwOs={route.dwOs}
        onBack={() => goBack(DWF_ROUND_HASH)}
        onOpen3d={(id) => navigate(id === "miter" ? dwMiterHash() : id === "bullhead" ? dwBullHash() : id === "tee" ? dwTeeHash() : id === "conical" ? dwConeHash() : id === "lateral" ? dwLatHash() : id === "tap" ? dwTapHash() : id === "ltap" ? dwLtapHash() : id === "lowloss" ? dwLlHash() : id === "reducer" ? dwRedHash() : id === "couplings" ? dwCapHash() : id === "wye" ? dwWyeHash() : id === "offset" ? dwOsHash() : dwElbowHash())}
        onClose3d={() => goBack(DWF_ROUND_3D_HASH)}
      />
    );
  }
  if (route.page === "dwf-oval") {
    // Double Wall Fittings · Oval: same sheet page as the other fittings; View 3D Model opens the list of models.
    return (
      <SheetPage
        key="dwf-oval"
        doc={DWF_OVAL_DOC}
        model3d={false}
        onBack={() => goBack(CATALOG_HASH)}
        onOpen3d={() => navigate(DWF_OVAL_3D_HASH)}
        onClose3d={() => {}}
      />
    );
  }
  if (route.page === "dwfo-models") {
    return (
      <DoubleWallOvalFittingsPage
        model3d={route.model3d}
        dwRed={route.dwRed}
        dwOelbow={route.dwOelbow}
        dwOmiter={route.dwOmiter}
        dwOtee={route.dwOtee}
        dwOcon={route.dwOcon}
        dwOll={route.dwOll}
        dwOlat={route.dwOlat}
        dwOwye={route.dwOwye}
        dwOos={route.dwOos}
        dwOcap={route.dwOcap}
        onBack={() => goBack(DWF_OVAL_HASH)}
        onOpen3d={(id) => navigate(id === "elbow" ? dwOelbowHash() : id === "miter" ? dwOmiterHash() : id === "tee" ? dwOteeHash() : id === "con" ? dwOconHash() : id === "ll" ? dwOllHash() : id === "lat" ? dwOlatHash() : id === "wye" ? dwOwyeHash() : id === "os" ? dwOosHash() : id === "couplings" ? dwOcapHash() : dwOredHash())}
        onClose3d={() => goBack(DWF_OVAL_3D_HASH)}
      />
    );
  }
  if (route.page === "swf-round") {
    // Fittings sheets, same page as the duct sheets; View 3D Model opens the list of fitting models.
    return (
      <SheetPage
        key="swf-round"
        doc={SWF_ROUND_DOC}
        model3d={false}
        onBack={() => goBack(CATALOG_HASH)}
        onOpen3d={() => navigate(SWF_MODELS_HASH)}
        onClose3d={() => {}}
      />
    );
  }
  if (route.page === "swf-oval") {
    // Oval fittings sheets: same page as the round fittings; View 3D Model opens the list of oval fitting models.
    return (
      <SheetPage
        key="swf-oval"
        doc={SWF_OVAL_DOC}
        model3d={false}
        onBack={() => goBack(CATALOG_HASH)}
        onOpen3d={() => navigate(SWFO_MODELS_HASH)}
        onClose3d={() => {}}
      />
    );
  }
  if (route.page === "swfo-models") {
    return (
      <OvalFittingsPage
        model3d={route.model3d}
        elbowType={route.ovalElbowType}
        bend={route.bend}
        teeType={route.ovalTeeType}
        cteeType={route.ovalCteeType}
        llteeType={route.ovalLlteeType}
        latType={route.ovalLatType}
        redType={route.ovalRedType}
        wyeType={route.ovalWyeType}
        capType={route.ovalCapType}
        osType={route.ovalOsType}
        onBack={() => goBack(SWF_OVAL_HASH)}
        onOpen3d={(id) => navigate(id === "miter" ? ovalMiterHash() : id === "tee" ? ovalTeeHash() : id === "ctee" ? ovalCteeHash() : id === "lltee" ? ovalLlteeHash() : id === "lat" ? ovalLatHash() : id === "red" ? ovalRedHash() : id === "wye" ? ovalWyeHash() : id === "cap" ? ovalCapHash() : id === "offset" ? ovalOsHash() : ovalElbowHash("90hb5"))}
        onClose3d={() => goBack(SWFO_MODELS_HASH)}
      />
    );
  }
  if (route.page === "swf-models") {
    return (
      <FittingsPage
        model3d={route.model3d}
        teeType={route.teeType}
        cteeType={route.cteeType}
        latType={route.latType}
        tapType={route.tapType}
        ltapType={route.ltapType}
        redType={route.redType}
        capType={route.capType}
        wyeType={route.wyeType}
        osType={route.osType}
        hangerType={route.hangerType}
        grilleType={route.grilleType}
        onBack={() => goBack(SWF_ROUND_HASH)}
        onOpen3d={(id) => navigate(id === "ds90" ? SWF_DS90_3D_HASH : id === "me90" ? SWF_ME90_3D_HASH : id === "bt90" ? SWF_BT90_3D_HASH : id === "tee" ? SWF_TEE_3D_HASH : id === "ctee" ? SWF_CTEE_3D_HASH : id === "lat" ? SWF_LAT_3D_HASH : id === "tap" ? SWF_TAP_3D_HASH : id === "ltap" ? SWF_LTAP_3D_HASH : id === "red" ? SWF_RED_3D_HASH : id === "cap" ? SWF_CAP_3D_HASH : id === "wye" ? SWF_WYE_3D_HASH : id === "os" ? SWF_OS_3D_HASH : id === "hanger" ? SWF_HANGER_3D_HASH : id === "grille" ? SWF_GRILLE_3D_HASH : SWF_E90_3D_HASH)}
        onClose3d={() => goBack(SWF_MODELS_HASH)}
      />
    );
  }
  if (route.page === "home") return <HomePage />;
  if (route.page === "site") return <HomePage key={route.site} page={route.site} />;
  return <CatalogPage group={group} setGroup={setGroup} shape={shape} setShape={setShape} />;
}

function CatalogPage({
  group,
  setGroup,
  shape,
  setShape,
}: {
  group: HomeButtonId | null;
  setGroup: (g: HomeButtonId | null) => void;
  shape: Shape | null;
  setShape: (s: Shape | null) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const tabRow = useRef<HTMLDivElement>(null);

  // Closing the drop-down keeps the tab selected only if a shape was picked for it.
  const closeMenu = () => {
    setMenuOpen(false);
    if (!shape) setGroup(null);
  };

  const onTab = (id: HomeButtonId) => {
    if (group === id) {
      if (menuOpen) closeMenu();
      else setMenuOpen(true);
    } else {
      setGroup(id);
      setShape(null);
      setMenuOpen(true);
    }
  };

  // Tap anywhere outside the tab row (or press Escape) to close the drop-down.
  useEffect(() => {
    if (!menuOpen) return;
    const onPointer = (e: PointerEvent) => {
      if (!tabRow.current?.contains(e.target as Node)) closeMenu();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeMenu();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  });

  return (
    <main className="flex min-h-svh flex-col bg-paper text-ink">
      <header className="bg-surface">
        <div className="relative flex justify-center overflow-hidden bg-surface px-4 pt-4 pb-3">
          <img
            src={`${import.meta.env.BASE_URL}blueprint.png`}
            alt=""
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-70"
          />
          {/* Logo: back to the homepage (the website front page). */}
          <button type="button" onClick={goHomepage} aria-label="Spiral Systems homepage" className="relative">
            <BrandLogo className="h-auto w-48 max-w-full sm:w-56" />
          </button>
          {/* Header buttons on the blueprint, either side of the logo (Brent's sketch): install left, submittals right. */}
          <div className="absolute top-3 left-2 sm:top-4 sm:left-4">
            <InstallButton />
          </div>
          <div className="absolute top-3 right-2 sm:top-4 sm:right-4">
            <SubmittalSheetsButton />
          </div>
        </div>
        <div className="relative bg-accent px-4 py-2.5 text-center">
          {/* Home: back to the homepage, on the left of the banner (same look as the sheet pages' Back / Home pills;
              just the house below 400px wide, like theirs, so PRODUCT CATALOG keeps its room on a 360 phone). */}
          <button
            type="button"
            onClick={goHomepage}
            className="absolute top-1/2 left-2 flex size-9 -translate-y-1/2 items-center justify-center gap-1 rounded-full bg-white/15 font-display text-base leading-none text-accent-ink active:bg-white/25 min-[400px]:h-8 min-[400px]:w-auto min-[400px]:pr-2.5 min-[400px]:pl-2 sm:left-4"
            aria-label="Home: back to the Spiral Systems homepage"
          >
            <House className="size-5 shrink-0 min-[400px]:size-4" />
            <span className="hidden min-[400px]:inline">Home</span>
          </button>
          <p className="font-display text-3xl leading-none tracking-wide text-accent-ink">PRODUCT CATALOG</p>
        </div>
        <p className="py-2 text-center text-xs font-medium tracking-widest text-accent">
          ROUND · OVAL · FITTINGS · ACCESSORIES
        </p>
      </header>
      <div ref={tabRow} className="grid grid-cols-4 gap-2 px-3 pt-1 pb-4 sm:gap-3 sm:px-6">
        {HOME_BUTTONS.map((button) => {
          const on = group === button.id;
          const open = on && menuOpen;
          const Icon = HOME_ICONS[button.id];
          const menuId = `shape-menu-${button.id}`;
          return (
            <div key={button.id} className="relative flex">
              <button
                type="button"
                aria-pressed={on}
                aria-haspopup="menu"
                aria-expanded={open}
                aria-controls={open ? menuId : undefined}
                onClick={() => onTab(button.id)}
                className="btn-raised flex min-h-24 w-full flex-col items-center justify-center gap-1 rounded-card px-1 py-2 text-center"
              >
                <span className="flex h-8 items-center justify-center" aria-hidden="true">
                  <Icon className="h-8 w-auto shrink-0" />
                </span>
                <span className="font-display text-sm leading-none sm:text-base">
                  {button.label.map((line) => (
                    <span key={line} className="block whitespace-nowrap">
                      {line}
                    </span>
                  ))}
                </span>
              </button>
              {open && (
                // Drop-down under the tab (Brent's sketch): a short connector line, then Round / Oval stacked.
                // Absolutely positioned, same width as the tab, so the tab row never shifts.
                <div className="shape-menu absolute inset-x-0 top-full z-20 flex flex-col items-center">
                  <span className="mt-1.5 h-3 w-0.5 rounded-full bg-accent" aria-hidden="true" />
                  <div
                    id={menuId}
                    role="menu"
                    aria-label={`${button.label.join(" ")}: shape`}
                    className="flex w-full flex-col gap-3"
                  >
                    {SHAPES.map((s) => (
                      <button
                        key={s}
                        type="button"
                        role="menuitemradio"
                        aria-checked={shape === s}
                        onClick={() => {
                          setShape(s);
                          const page = pageFor(button.id, s);
                          if (page) {
                            setMenuOpen(false);
                            navigate(page);
                          }
                        }}
                        className="btn-raised btn-raised-sm flex min-h-11 w-full items-center justify-center rounded-[0.65rem] px-1 font-display text-base leading-none whitespace-nowrap sm:text-lg"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </main>
  );
}
