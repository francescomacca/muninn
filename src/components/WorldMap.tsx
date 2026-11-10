import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  id?: string | number;
  properties?: Record<string, string | number | null | undefined>;
  geometry:
    | { type: "Polygon"; coordinates: number[][][] }
    | { type: "MultiPolygon"; coordinates: number[][][][] };
};

const WIDTH = 1000;
const HEIGHT = 520;
const DEFAULT_VIEWBOX = { x: 0, y: 0, width: WIDTH, height: HEIGHT };
const MIN_ZOOM = 1;
const MAX_ZOOM = 40;

const OCEAN = "#070b0e";
const BORDER_SELECTED = "rgba(245,245,245,0.95)";

const CONTINENT_KEY: Record<Continent, string> = {
  NA: "na", SA: "sa", EU: "eu", AF: "af", AS: "as", OC: "oc", AN: "oc",
};

function gradientId(continent: Continent | null, state: "base" | "hover" | "selected") {
  const k = continent ? CONTINENT_KEY[continent] : "unknown";
  return `cgrad-${k}-${state}`;
}

function fillFor(continent: Continent | null, state: "base" | "hover" | "selected") {
  return `url(#${gradientId(continent, state)})`;
}

function borderColor(continent: Continent | null, selected: boolean) {
  if (selected) return BORDER_SELECTED;
  const k = continent ? CONTINENT_KEY[continent] : "unknown";
  return `color-mix(in oklab, var(--continent-${k}-to) 55%, black 45%)`;
}

function labelColor(continent: Continent | null) {
  const base = continent ? `var(--continent-${CONTINENT_KEY[continent]}-to)` : "var(--continent-unknown-to)";
  return `color-mix(in oklab, ${base} 70%, black 30%)`;
}

function project([lng, lat]: number[]) {
  return [(lng + 180) * (WIDTH / 360), (90 - lat) * (HEIGHT / 180)] as const;
}

function polygonPath(rings: number[][][]) {
  return rings
    .map((ring) =>
      ring
        .map((point, index) => {
          const [x, y] = project(point);
          return `${index === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`;
        })
        .join(" ") + " Z",
    )
    .join(" ");
}

function featurePath(feature: CountryFeature) {
  if (feature.geometry.type === "Polygon") return polygonPath(feature.geometry.coordinates);
  return feature.geometry.coordinates.map(polygonPath).join(" ");
}

function ringArea(ring: number[][]) {
  let a = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = project(ring[i]);
    const [xj, yj] = project(ring[j]);
    a += xj * yi - xi * yj;
  }
  return Math.abs(a) / 2;
}

function ringBBox(ring: number[][]) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const pt of ring) {
    const [x, y] = project(pt);
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  return { cx: (minX + maxX) / 2, cy: (minY + maxY) / 2, w: maxX - minX, h: maxY - minY };
}

function featureLabelAnchor(feature: CountryFeature) {
  const rings: number[][][] =
    feature.geometry.type === "Polygon"
      ? [feature.geometry.coordinates[0]]
      : feature.geometry.coordinates.map((p) => p[0]);
  let best = rings[0];
  let bestArea = -1;
  for (const r of rings) {
    const a = ringArea(r);
    if (a > bestArea) {
      bestArea = a;
      best = r;
    }
  }
  return ringBBox(best);
}

function featureMeta(feature: CountryFeature, index: number) {
  const p = feature.properties ?? {};
  const iso3 = String(
    p["ISO3166-1-Alpha-3"] ?? p.ISO_A3 ?? p.iso_a3 ?? p.ADM0_A3 ?? p.adm0_a3 ?? p.ISO3 ?? index,
  );
  const name = String(p.ADMIN ?? p.admin ?? p.NAME ?? p.name ?? iso3);
  return { iso3, name };
}

function viewBoxFor(lng: number, lat: number, zoom = 4) {
  const [cx, cy] = project([lng, lat]);
  const z = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom));
  const width = WIDTH / z;
  const height = HEIGHT / z;
  return clampViewBox({ x: cx - width / 2, y: cy - height / 2, width, height });
}

function clampViewBox(vb: { x: number; y: number; width: number; height: number }) {
  const width = Math.min(WIDTH, Math.max(WIDTH / MAX_ZOOM, vb.width));
  const height = Math.min(HEIGHT, Math.max(HEIGHT / MAX_ZOOM, vb.height));
  const x = Math.max(0, Math.min(WIDTH - width, vb.x));
  const y = Math.max(0, Math.min(HEIGHT - height, vb.y));
  return { x, y, width, height };
}

export function WorldMap({ selectedIso3, onSelect, flyTo, colorMode }: Props) {
  const [features] = useState<CountryFeature[]>(
    () => ((countriesGeo as { features?: CountryFeature[] }).features ?? []) as CountryFeature[],
  );
  const [hoveredIso3, setHoveredIso3] = useState<string | null>(null);
  const [viewBox, setViewBox] = useState(DEFAULT_VIEWBOX);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const panState = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startVB: typeof DEFAULT_VIEWBOX;
    moved: boolean;
  } | null>(null);

  useEffect(() => {
    if (!flyTo) return;
    setViewBox(viewBoxFor(flyTo.lng, flyTo.lat, flyTo.zoom));
  }, [flyTo]);

  const countries = useMemo(
    () =>
      features.map((feature, index) => {
        const meta = featureMeta(feature, index);
        return {
          ...meta,
          continent: getContinent(meta.iso3, meta.name),
          path: featurePath(feature),
          anchor: featureLabelAnchor(feature),
        };
      }),
    [features],
  );

  // Choropleth data — fetched on demand, cached module-wide.
  const [metricResult, setMetricResult] = useState<MetricResult | null>(null);
  const metric = getMetric(colorMode);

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
    for (const c of countries) {
      if (NON_STATE_ISO3.has(c.iso3)) continue;
      const entry = metricResult.values.get(c.iso3);
      if (entry) values.push(entry.value);
    }
    const bins = quantileBins(values, 5);
    const fill = new Map<string, string>();
    for (const c of countries) {
      if (NON_STATE_ISO3.has(c.iso3)) continue;
      const entry = metricResult.values.get(c.iso3);
      if (!entry) continue;
      fill.set(c.iso3, colorForValue(entry.value, bins, metric.palette));
    }
    return { fill, bins, year: metricResult.latestYear };
  }, [metric, metricResult, countries]);

  const zoom = WIDTH / viewBox.width;


  const visibleLabels = useMemo(() => {
    if (zoom < 4) return [] as Array<{
      iso3: string; name: string; cx: number; cy: number;
      fontSvg: number; opacity: number; color: string;
    }>;

    const LARGE = new Set(["RUS", "CAN", "USA", "BRA", "CHN", "AUS", "IND"]);
    const minTier = zoom >= 6 ? 3 : zoom >= 5 ? 2 : 1;

    const candidates = countries
      .map((c) => {
        const area = c.anchor.w * c.anchor.h;
        const tier = LARGE.has(c.iso3) ? 1 : area > 400 ? 2 : 3;
        return { c, area, tier };
      })
      .filter(({ c, tier }) => {
        if (tier > minTier) return false;
        // viewport cull
        const a = c.anchor;
        return (
          a.cx + a.w / 2 >= viewBox.x &&
          a.cx - a.w / 2 <= viewBox.x + viewBox.width &&
          a.cy + a.h / 2 >= viewBox.y &&
          a.cy - a.h / 2 <= viewBox.y + viewBox.height
        );
      })
      .sort((a, b) => a.tier - b.tier || b.area - a.area);

    const placed: Array<{ x: number; y: number; w: number; h: number }> = [];
    const out: Array<{
      iso3: string; name: string; cx: number; cy: number;
      fontSvg: number; opacity: number; color: string;
    }> = [];

    for (const { c } of candidates) {
      const { cx, cy, w, h } = c.anchor;
      const screenW = w * zoom;
      const screenH = h * zoom;
      const name = c.name;
      const fitW = screenW / Math.max(1, name.length * 0.55);
      const fontPx = Math.min(fitW, screenH * 0.6, 18);
      if (fontPx < 9) continue;

      // label bbox in svg units
      const labelWsvg = (name.length * 0.55 * fontPx) / zoom;
      const labelHsvg = fontPx / zoom;
      const box = { x: cx - labelWsvg / 2, y: cy - labelHsvg / 2, w: labelWsvg, h: labelHsvg };
      const overlaps = placed.some(
        (p) => !(box.x + box.w < p.x || p.x + p.w < box.x || box.y + box.h < p.y || p.y + p.h < box.y),
      );
      if (overlaps) continue;
      placed.push(box);

      const opacity = Math.min(0.9, Math.max(0, (fontPx - 9) / 4) * 0.9);
      out.push({
        iso3: c.iso3,
        name,
        cx,
        cy,
        fontSvg: fontPx / zoom,
        opacity,
        color: labelColor(c.continent),
      });
    }
    return out;
  }, [countries, zoom, viewBox]);

  const clientToSvg = useCallback((clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    const px = (clientX - rect.left) / rect.width;
    const py = (clientY - rect.top) / rect.height;
    return { x: viewBox.x + px * viewBox.width, y: viewBox.y + py * viewBox.height };
  }, [viewBox]);

  const zoomAt = useCallback(
    (svgX: number, svgY: number, factor: number) => {
      setViewBox((prev) => {
        const newWidth = prev.width / factor;
        const newHeight = prev.height / factor;
        const px = (svgX - prev.x) / prev.width;
        const py = (svgY - prev.y) / prev.height;
        return clampViewBox({
          x: svgX - px * newWidth,
          y: svgY - py * newHeight,
          width: newWidth,
          height: newHeight,
        });
      });
    },
    [],
  );

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const { x, y } = clientToSvg(e.clientX, e.clientY);
    const factor = Math.pow(1.0015, -e.deltaY);
    zoomAt(x, y, factor);
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    panState.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startVB: viewBox,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const s = panState.current;
    if (!s || s.pointerId !== e.pointerId) return;
    const svg = svgRef.current;
    if (!svg) return;
    if (!s.moved && Math.abs(e.clientX - s.startClientX) + Math.abs(e.clientY - s.startClientY) > 3) {
      s.moved = true;
      try {
        (e.currentTarget as SVGSVGElement).setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    }
    if (!s.moved) return;
    const rect = svg.getBoundingClientRect();
    const dx = ((e.clientX - s.startClientX) / rect.width) * s.startVB.width;
    const dy = ((e.clientY - s.startClientY) / rect.height) * s.startVB.height;
    setViewBox(clampViewBox({ x: s.startVB.x - dx, y: s.startVB.y - dy, width: s.startVB.width, height: s.startVB.height }));
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    const s = panState.current;
    if (s && s.pointerId === e.pointerId) {
      try {
        (e.currentTarget as SVGSVGElement).releasePointerCapture?.(e.pointerId);
      } catch {
        /* ignore */
      }
      panState.current = null;
    }
  };

  const handleDoubleClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const { x, y } = clientToSvg(e.clientX, e.clientY);
    zoomAt(x, y, 2);
  };

  const zoomByButton = (factor: number) => {
    const cx = viewBox.x + viewBox.width / 2;
    const cy = viewBox.y + viewBox.height / 2;
    zoomAt(cx, cy, factor);
  };

  const isPanning = panState.current !== null;

  return (
    <div className="absolute inset-0 overflow-hidden bg-background" aria-label="Mappa mondiale interattiva">
      <svg
        ref={svgRef}
        className="h-full w-full select-none"
        role="img"
        viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}`}
        preserveAspectRatio="xMidYMid meet"
        style={{ touchAction: "none", cursor: isPanning ? "grabbing" : "grab" }}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={handleDoubleClick}
      >
        <defs>
          {/* Atmospheric ocean: subtle radial gradient with a faint glow center */}
          <radialGradient id="ocean-bg" cx="50%" cy="48%" r="75%">
            <stop offset="0%" stopColor="#0d161c" />
            <stop offset="55%" stopColor="#080d11" />
            <stop offset="100%" stopColor="#04070a" />
          </radialGradient>

          {/* Very subtle film-grain noise overlay */}
          <filter id="noise" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" />
            <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.06 0" />
          </filter>

          {/* Soft outer glow for selected/hovered countries */}
          <filter id="country-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="1.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Per-continent gradients (base / hover / selected) */}
          {(["na", "sa", "eu", "af", "as", "oc", "unknown"] as const).flatMap((k) =>
            (["base", "hover", "selected"] as const).map((state) => {
              const fromVar =
                state === "base"
                  ? `var(--continent-${k})`
                  : `var(--continent-${k}-${state})`;
              const toVar =
                state === "base"
                  ? `var(--continent-${k}-to)`
                  : `var(--continent-${k}-${state}-to)`;
              return (
                <linearGradient
                  key={`cgrad-${k}-${state}`}
                  id={`cgrad-${k}-${state}`}
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor={fromVar} />
                  <stop offset="100%" stopColor={toVar} />
                </linearGradient>
              );
            }),
          )}
        </defs>

        <rect x="0" y="0" width={WIDTH} height={HEIGHT} fill={OCEAN} />
        <rect x="0" y="0" width={WIDTH} height={HEIGHT} fill="url(#ocean-bg)" />
        <rect x="0" y="0" width={WIDTH} height={HEIGHT} filter="url(#noise)" pointerEvents="none" />




        {countries.map((country) => {
          const isSelected = country.iso3 === selectedIso3;
          const isHovered = country.iso3 === hoveredIso3;
          const state = isSelected ? "selected" : isHovered ? "hover" : "base";
          const elevated = isSelected || isHovered;

          let fill: string;
          let tooltip = country.name;
          if (choropleth && metric) {
            const base =
              NON_STATE_ISO3.has(country.iso3)
                ? NO_DATA_COLOR
                : (choropleth.fill.get(country.iso3) ?? NO_DATA_COLOR);
            fill = isHovered
              ? `color-mix(in oklab, ${base} 75%, white 25%)`
              : base;
            const entry = metricResult?.values.get(country.iso3);
            if (NON_STATE_ISO3.has(country.iso3) || !entry) {
              tooltip = `${country.name}\n${metric.label}: No data`;
            } else {
              tooltip = `${country.name}\n${metric.label}: ${metric.format(entry.value)} (${entry.year})`;
            }
          } else {
            fill = fillFor(country.continent, state);
          }

          return (
            <path
              key={`${country.iso3}-${country.name}`}
              d={country.path}
              fill={fill}
              fillOpacity={1}
              stroke={borderColor(country.continent, isSelected)}
              strokeOpacity={isSelected ? 1 : isHovered ? 0.8 : 0.55}
              strokeWidth={isSelected ? 1.4 : isHovered ? 0.9 : 0.5}
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              filter={elevated ? "url(#country-glow)" : undefined}
              className="cursor-pointer outline-none"
              style={{
                transition:
                  "fill 220ms ease, stroke 220ms ease, stroke-opacity 220ms ease, stroke-width 220ms ease, filter 220ms ease",
                shapeRendering: "geometricPrecision",
              }}
              tabIndex={0}
              onMouseEnter={() => setHoveredIso3(country.iso3)}
              onMouseLeave={() => setHoveredIso3(null)}
              onClick={(e) => {
                if (panState.current?.moved) {
                  e.preventDefault();
                  return;
                }
                onSelect(country.iso3, country.name);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") onSelect(country.iso3, country.name);
              }}
            >
              <title>{tooltip}</title>
            </path>
          );
        })}
        {visibleLabels.map((l) => (
          <text
            key={`label-${l.iso3}`}
            x={l.cx}
            y={l.cy}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={l.fontSvg}
            fontWeight={600}
            fill={l.color}
            fillOpacity={l.opacity}
            pointerEvents="none"
            style={{
              fontFamily: "ui-sans-serif, system-ui, sans-serif",
              letterSpacing: "0.02em",
              transition: "fill-opacity 150ms ease",
            }}
          >
            {l.name}
          </text>
        ))}
      </svg>
      <div className="absolute right-3 top-3 z-10 flex flex-col gap-1 rounded-md border border-border bg-background/80 p-1 backdrop-blur">
        <button
          type="button"
          onClick={() => zoomByButton(1.5)}
          className="h-7 w-7 rounded text-sm font-medium text-foreground hover:bg-muted"
          aria-label="Zoom in"
        >
          +
        </button>
        <button
          type="button"
          onClick={() => zoomByButton(1 / 1.5)}
          className="h-7 w-7 rounded text-sm font-medium text-foreground hover:bg-muted"
          aria-label="Zoom out"
        >
          −
        </button>
        <button
          type="button"
          onClick={() => setViewBox(DEFAULT_VIEWBOX)}
          className="h-7 w-7 rounded text-[10px] font-medium text-foreground hover:bg-muted"
          aria-label="Reset zoom"
        >
          ⟳
        </button>
      </div>
      {metric && choropleth && (
        <div className="absolute bottom-3 left-3 z-10 rounded-md border border-border bg-background/85 px-3 py-2 text-[10px] text-foreground shadow-lg backdrop-blur">
          <div className="mb-1.5 flex items-baseline justify-between gap-3">
            <span className="font-semibold uppercase tracking-wider">{metric.label}</span>
            {choropleth.year != null && (
              <span className="font-mono text-muted-foreground">{choropleth.year}</span>
            )}
          </div>
          <div className="flex flex-col gap-0.5">
            {metric.palette.map((color, i) => {
              const lo = i === 0 ? null : choropleth.bins[i - 1];
              const hi = i === metric.palette.length - 1 ? null : choropleth.bins[i];
              const label =
                lo == null
                  ? `≤ ${metric.format(hi as number)}`
                  : hi == null
                    ? `> ${metric.format(lo)}`
                    : `${metric.format(lo)} – ${metric.format(hi)}`;
              return (
                <div key={i} className="flex items-center gap-2">
                  <span
                    className="inline-block size-3 rounded-sm"
                    style={{ backgroundColor: color }}
                  />
                  <span className="font-mono text-[10px] text-muted-foreground">{label}</span>
                </div>
              );
            })}
            <div className="mt-1 flex items-center gap-2">
              <span
                className="inline-block size-3 rounded-sm"
                style={{ backgroundColor: NO_DATA_COLOR }}
              />
              <span className="font-mono text-[10px] text-muted-foreground">No data</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
