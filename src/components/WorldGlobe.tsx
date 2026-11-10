import { useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import countriesGeo from "@/data/countries-lite.json";
import { getContinent, type Continent } from "@/data/continents";
import {
  type ColorMode,
  type MetricResult,
  NO_DATA_COLOR,
  NON_STATE_ISO3,
  colorForValue,
  fetchMetricWorld,
  getMetric,
  quantileBins,
} from "@/lib/choropleth";

type Props = {
  selectedIso3: string | null;
  onSelect: (iso3: string, name: string) => void;
  flyTo: { lng: number; lat: number; zoom?: number } | null;
  colorMode: ColorMode;
};

type CountryFeature = {
  type: "Feature";
  properties?: Record<string, string | number | null | undefined>;
  geometry: unknown;
};

type Feat = CountryFeature & { __iso3: string; __name: string; __continent: Continent | null };

// Realistic Earth assets shipped with the three-globe demo.
const EARTH_DAY =
  "https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg";
const EARTH_TOPO = "https://unpkg.com/three-globe/example/img/earth-topology.png";
const STARS = "https://unpkg.com/three-globe/example/img/night-sky.png";

// Continent colors tuned for the dark theme (regions mode).
const CONTINENT_HEX: Record<Continent, string> = {
  NA: "#c0463b",
  SA: "#d4a23a",
  EU: "#4a78d8",
  AF: "#3fa872",
  AS: "#8a5cd6",
  OC: "#d4923a",
  AN: "#4a4f57",
};

function featMeta(p: Record<string, string | number | null | undefined> | undefined) {
  const props = p ?? {};
  const iso3 = String(
    props["ISO3166-1-Alpha-3"] ??
      props.ISO_A3 ??
      props.iso_a3 ??
      props.ADM0_A3 ??
      props.adm0_a3 ??
      props.ISO3 ??
      "",
  );
  const name = String(props.ADMIN ?? props.admin ?? props.NAME ?? props.name ?? iso3);
  return { iso3, name };
}

function hexWithAlpha(hex: string, alpha: number) {
  const a = Math.round(Math.max(0, Math.min(1, alpha)) * 255)
    .toString(16)
    .padStart(2, "0");
  return `${hex}${a}`;
}

function darken(hex: string, amount = 0.4) {
  const h = hex.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  const f = 1 - amount;
  const toHex = (n: number) => Math.round(n * f).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function WorldGlobe({ selectedIso3, onSelect, flyTo, colorMode }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const globeRef = useRef<{
    pointOfView: (pov: { lat: number; lng: number; altitude?: number }, ms?: number) => void;
    controls: () => {
      autoRotate: boolean;
      autoRotateSpeed: number;
      enableDamping: boolean;
      dampingFactor: number;
      addEventListener: (ev: string, fn: () => void) => void;
    };
    scene: () => unknown;
  } | null>(null);

  const [size, setSize] = useState({ w: 800, h: 600 });
  const [GlobeComp, setGlobeComp] = useState<ComponentType<Record<string, unknown>> | null>(null);
  const [hoveredIso3, setHoveredIso3] = useState<string | null>(null);

  // Lazy-load react-globe.gl on the client (it depends on WebGL/DOM).
  useEffect(() => {
    let mounted = true;
    import("react-globe.gl").then((m) => {
      if (mounted) setGlobeComp(() => m.default as unknown as ComponentType<Record<string, unknown>>);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Track container size.
  useEffect(() => {
    if (!containerRef.current) return;
    const el = containerRef.current;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      setSize({ w: Math.max(320, r.width), h: Math.max(320, r.height) });
    });
    ro.observe(el);
    const r = el.getBoundingClientRect();
    setSize({ w: Math.max(320, r.width), h: Math.max(320, r.height) });
    return () => ro.disconnect();
  }, [GlobeComp]);

  // Decorated features.
  const features: Feat[] = useMemo(() => {
    const raw = (countriesGeo as { features?: CountryFeature[] }).features ?? [];
    return raw.map((f) => {
      const { iso3, name } = featMeta(f.properties);
      return {
        ...f,
        __iso3: iso3,
        __name: name,
        __continent: getContinent(iso3, name),
      } as Feat;
    });
  }, []);

  // Choropleth data fetch.
  const metric = getMetric(colorMode);
  const [metricResult, setMetricResult] = useState<MetricResult | null>(null);
  useEffect(() => {
    if (!metric) {
      setMetricResult(null);
      return;
    }
    let cancelled = false;
    fetchMetricWorld(metric.indicator).then((r) => {
      if (!cancelled) setMetricResult(r);
    });
    return () => {
      cancelled = true;
    };
  }, [metric]);

  const choropleth = useMemo(() => {
    if (!metric || !metricResult) return null;
    const values: number[] = [];
    for (const f of features) {
      if (NON_STATE_ISO3.has(f.__iso3)) continue;
      const entry = metricResult.values.get(f.__iso3);
      if (entry) values.push(entry.value);
    }
    const bins = quantileBins(values, 5);
    const fill = new Map<string, string>();
    for (const f of features) {
      if (NON_STATE_ISO3.has(f.__iso3)) continue;
      const entry = metricResult.values.get(f.__iso3);
      if (!entry) continue;
      fill.set(f.__iso3, colorForValue(entry.value, bins, metric.palette));
    }
    return { fill, bins, year: metricResult.latestYear };
  }, [metric, metricResult, features]);

  // Set up globe controls once the underlying instance is ready.
  useEffect(() => {
    const id = window.setInterval(() => {
      const g = globeRef.current;
      if (!g) return;
      try {
        const ctrl = g.controls();
        ctrl.autoRotate = true;
        ctrl.autoRotateSpeed = 0.35;
        ctrl.enableDamping = true;
        ctrl.dampingFactor = 0.1;

        // Pause auto-rotation while the user is dragging; resume after idle.
        let idleTimer: number | undefined;
        const stop = () => {
          ctrl.autoRotate = false;
          if (idleTimer) window.clearTimeout(idleTimer);
        };
        const scheduleResume = () => {
          if (idleTimer) window.clearTimeout(idleTimer);
          idleTimer = window.setTimeout(() => {
            ctrl.autoRotate = true;
          }, 4000);
        };
        ctrl.addEventListener("start", stop);
        ctrl.addEventListener("end", scheduleResume);
      } catch {
        /* not ready yet */
      }
      window.clearInterval(id);
    }, 60);
    return () => window.clearInterval(id);
  }, [GlobeComp]);

  // Fly camera to a country.
  useEffect(() => {
    if (!flyTo || !globeRef.current) return;
    const alt = flyTo.zoom ? Math.max(0.6, 2.5 / flyTo.zoom) : 1.4;
    globeRef.current.pointOfView({ lat: flyTo.lat, lng: flyTo.lng, altitude: alt }, 1200);
  }, [flyTo]);

  // Color resolvers.
  const polygonCapColor = (d: object) => {
    const f = d as Feat;
    const isSelected = f.__iso3 === selectedIso3;
    const isHovered = f.__iso3 === hoveredIso3;

    if (choropleth && metric) {
      const base = NON_STATE_ISO3.has(f.__iso3)
        ? NO_DATA_COLOR
        : (choropleth.fill.get(f.__iso3) ?? NO_DATA_COLOR);
      if (isSelected) return hexWithAlpha("#ffffff", 0.9);
      if (isHovered) return hexWithAlpha(base, 0.95);
      return hexWithAlpha(base, 0.78);
    }

    const c = f.__continent;
    const base = c ? CONTINENT_HEX[c] : "#3a3f47";
    if (isSelected) return hexWithAlpha("#fde68a", 0.95);
    if (isHovered) return hexWithAlpha(base, 0.92);
    return hexWithAlpha(base, 0.7);
  };

  const polygonSideColor = (d: object) => {
    const f = d as Feat;
    if (choropleth && metric) {
      const base = choropleth.fill.get(f.__iso3) ?? NO_DATA_COLOR;
      return hexWithAlpha(darken(base, 0.5), 0.6);
    }
    const c = f.__continent;
    const base = c ? CONTINENT_HEX[c] : "#1a1d22";
    return hexWithAlpha(darken(base, 0.55), 0.55);
  };

  const polygonStrokeColor = (d: object) => {
    const f = d as Feat;
    if (f.__iso3 === selectedIso3) return "#ffffff";
    if (f.__iso3 === hoveredIso3) return "#fde68a";
    return "#0a0d11";
  };

  const polygonAltitude = (d: object) => {
    const f = d as Feat;
    if (f.__iso3 === selectedIso3) return 0.028;
    if (f.__iso3 === hoveredIso3) return 0.018;
    return 0.008;
  };

  const polygonLabel = (d: object) => {
    const f = d as Feat;
    if (metric && metricResult) {
      const entry = metricResult.values.get(f.__iso3);
      const val =
        NON_STATE_ISO3.has(f.__iso3) || !entry
          ? "No data"
          : `${metric.format(entry.value)} (${entry.year})`;
      return `<div style="background:rgba(10,12,16,0.92);border:1px solid #2a2f36;color:#f3f4f6;padding:6px 9px;border-radius:6px;font-family:Inter,system-ui;font-size:12px"><b>${f.__name}</b><br/><span style="color:#9ca3af">${metric.label}:</span> ${val}</div>`;
    }
    return `<div style="background:rgba(10,12,16,0.92);border:1px solid #2a2f36;color:#f3f4f6;padding:6px 9px;border-radius:6px;font-family:Inter,system-ui;font-size:12px">${f.__name}</div>`;
  };

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 overflow-hidden"
      style={{
        background:
          "radial-gradient(ellipse at 50% 50%, #060a14 0%, #02040a 60%, #000 100%)",
      }}
      aria-label="Interactive 3D world globe"
    >
      {GlobeComp && (
        <GlobeComp
          ref={globeRef as unknown as React.Ref<unknown>}
          width={size.w}
          height={size.h}
          backgroundColor="rgba(0,0,0,0)"
          backgroundImageUrl={STARS}
          globeImageUrl={EARTH_DAY}
          bumpImageUrl={EARTH_TOPO}
          showAtmosphere={true}
          atmosphereColor="#6ab0ff"
          atmosphereAltitude={0.22}
          polygonsData={features}
          polygonCapColor={polygonCapColor}
          polygonSideColor={polygonSideColor}
          polygonStrokeColor={polygonStrokeColor}
          polygonAltitude={polygonAltitude}
          polygonLabel={polygonLabel}
          polygonsTransitionDuration={300}
          onPolygonClick={(d: object) => {
            const f = d as Feat;
            if (f?.__iso3) onSelect(f.__iso3, f.__name);
          }}
          onPolygonHover={(d: object | null) => {
            const f = d as Feat | null;
            setHoveredIso3(f?.__iso3 ?? null);
            if (containerRef.current) {
              containerRef.current.style.cursor = f ? "pointer" : "grab";
            }
          }}
        />
      )}

      {/* Soft cinematic vignette */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.55) 100%)",
        }}
      />

      {/* Choropleth legend (mirrors map) */}
      {choropleth && metric && (
        <div className="pointer-events-none absolute bottom-6 left-6 z-10 rounded-md border border-border bg-background/80 px-3 py-2 text-[10px] uppercase tracking-widest text-muted-foreground backdrop-blur">
          <div className="mb-1 flex items-center gap-2">
            <span className="font-medium text-foreground">{metric.label}</span>
            {choropleth.year && <span>· {choropleth.year}</span>}
          </div>
          <div className="flex items-center gap-1">
            {metric.palette.map((c, i) => (
              <span
                key={i}
                className="h-2 w-6 rounded-sm"
                style={{ backgroundColor: c }}
              />
            ))}
            <span
              className="ml-2 h-2 w-6 rounded-sm border border-border"
              style={{ backgroundColor: NO_DATA_COLOR }}
            />
            <span className="ml-1 normal-case tracking-normal">no data</span>
          </div>
        </div>
      )}

      {!GlobeComp && (
        <div className="absolute inset-0 grid place-items-center text-xs uppercase tracking-widest text-muted-foreground">
          Loading globe…
        </div>
      )}
    </div>
  );
}
