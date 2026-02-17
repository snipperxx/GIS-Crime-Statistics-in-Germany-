import { CrimeStatsDict, LegendColors, panelState } from "@/types";
import * as d3Scale from "d3-scale";
import {
  interpolateReds,
  interpolateBlues,
  interpolateGreens,
} from "d3-scale-chromatic";
import { setPaletteRange, TcolorScale } from "./utilsSlice";
import { rgb } from "d3-color";
type RGBA = { r: number; g: number; b: number; a: number };
export const defaultStyle = {
  fillColor: "#ccc",
  weight: 1,
  opacity: 1,
  color: "white",
  dashArray: "3",
  fillOpacity: 0.9,
};

type Color255 = [number, number, number, number];
// ✅ overload：可传 1 个参数（用 defaultStyle.fillOpacity），也可传 2 个参数
export function toRgbaCss(color: string): Color255;
export function toRgbaCss(color: string, fillOpacity: number): Color255;
export function toRgbaCss(color: string, fillOpacity?: number): Color255 {
  // console.log(color);
  const opacity = clamp01(fillOpacity ?? defaultStyle.fillOpacity);

  const base = parseColorToRgba(color);
  if (!base) return [204, 204, 204, toA255(opacity)];

  const a = clamp01(base.a * opacity);
  return [base.r, base.g, base.b, toA255(a)];
}

function parseColorToRgba(color: string): RGBA | null {
  const s = color.trim().toLowerCase();
  if (!s) return null;

  if (s === "transparent" || s === "none") {
    return { r: 0, g: 0, b: 0, a: 0 };
  }

  // hex: #rgb/#rgba/#rrggbb/#rrggbbaa
  if (s.startsWith("#")) return hexToRgba(s);

  // ✅ hsl()/hsla()
  const hsl = parseHslLike(s);
  if (hsl) return hsl;

  // rgba(r,g,b,a)
  const rgba = s.match(
    /^rgba\(\s*([.\d]+)\s*,\s*([.\d]+)\s*,\s*([.\d]+)\s*,\s*([.\d]+)\s*\)$/,
  );
  if (rgba) {
    const r = clamp255(Number(rgba[1]));
    const g = clamp255(Number(rgba[2]));
    const b = clamp255(Number(rgba[3]));
    const a = clamp01(Number(rgba[4]));
    return { r, g, b, a };
  }

  // rgb(r,g,b)
  const rgb = s.match(/^rgb\(\s*([.\d]+)\s*,\s*([.\d]+)\s*,\s*([.\d]+)\s*\)$/);
  if (rgb) {
    const r = clamp255(Number(rgb[1]));
    const g = clamp255(Number(rgb[2]));
    const b = clamp255(Number(rgb[3]));
    return { r, g, b, a: 1 };
  }

  return null;
}

/* ---------------- hsl/hsla support ---------------- */

function parseHslLike(s: string): RGBA | null {
  // 支持：
  // hsl(120, 100%, 45%)
  // hsl(120 100% 45%)
  // hsla(120, 100%, 45%, 0.5)
  // hsl(120 100% 45% / 50%)
  const m = s.match(/^hsla?\(\s*(.+)\s*\)$/);
  if (!m) return null;

  const body = m[1].trim();

  let parts: string[] = [];
  let alphaPart: string | undefined;

  if (body.includes("/")) {
    const [left, right] = body.split("/").map((x) => x.trim());
    parts = splitArgs(left);
    alphaPart = right;
  } else {
    parts = splitArgs(body);
    if (parts.length === 4) alphaPart = parts.pop();
  }

  if (parts.length !== 3) return null;

  const h = parseHue(parts[0]);
  const s01 = parsePercent(parts[1]);
  const l01 = parsePercent(parts[2]);
  if (h == null || s01 == null || l01 == null) return null;

  const a = alphaPart == null ? 1 : parseAlpha(alphaPart);
  if (a == null) return null;

  const { r, g, b } = hslToRgb(h, s01, l01);
  return { r, g, b, a };
}

function splitArgs(body: string): string[] {
  return body
    .split(/[\s,]+/)
    .map((x) => x.trim())
    .filter(Boolean);
}

function parseHue(x: string): number | null {
  // 支持: 120 / 120deg / 2rad / 0.3turn
  const t = x.trim();
  if (t.endsWith("deg")) {
    const n = Number(t.slice(0, -3));
    return Number.isFinite(n) ? normalizeHue(n) : null;
  }
  if (t.endsWith("turn")) {
    const n = Number(t.slice(0, -4));
    return Number.isFinite(n) ? normalizeHue(n * 360) : null;
  }
  if (t.endsWith("rad")) {
    const n = Number(t.slice(0, -3));
    return Number.isFinite(n) ? normalizeHue((n * 180) / Math.PI) : null;
  }
  const n = Number(t);
  return Number.isFinite(n) ? normalizeHue(n) : null;
}

function normalizeHue(deg: number): number {
  let h = deg % 360;
  if (h < 0) h += 360;
  return h;
}

function parsePercent(x: string): number | null {
  const t = x.trim();
  if (!t.endsWith("%")) return null;
  const n = Number(t.slice(0, -1));
  if (!Number.isFinite(n)) return null;
  return clamp01(n / 100);
}

function parseAlpha(x: string): number | null {
  const t = x.trim();
  if (t.endsWith("%")) {
    const p = Number(t.slice(0, -1));
    if (!Number.isFinite(p)) return null;
    return clamp01(p / 100);
  }
  const n = Number(t);
  if (!Number.isFinite(n)) return null;
  return clamp01(n);
}

function hslToRgb(
  hDeg: number,
  s: number,
  l: number,
): { r: number; g: number; b: number } {
  const h = normalizeHue(hDeg) / 60; // 0..6
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs((h % 2) - 1));
  let r1 = 0,
    g1 = 0,
    b1 = 0;

  if (0 <= h && h < 1) [r1, g1, b1] = [c, x, 0];
  else if (1 <= h && h < 2) [r1, g1, b1] = [x, c, 0];
  else if (2 <= h && h < 3) [r1, g1, b1] = [0, c, x];
  else if (3 <= h && h < 4) [r1, g1, b1] = [0, x, c];
  else if (4 <= h && h < 5) [r1, g1, b1] = [x, 0, c];
  else[r1, g1, b1] = [c, 0, x];

  const m = l - c / 2;
  return {
    r: clamp255((r1 + m) * 255),
    g: clamp255((g1 + m) * 255),
    b: clamp255((b1 + m) * 255),
  };
}

/* ---------------- hex + helpers ---------------- */

function hexToRgba(hex: string): RGBA | null {
  let s = hex.trim().replace(/^#/, "").toLowerCase();

  // #RGB / #RGBA -> #RRGGBB / #RRGGBBAA
  if (s.length === 3 || s.length === 4) {
    s = s
      .split("")
      .map((ch) => ch + ch)
      .join("");
  }

  if (!/^[0-9a-f]{6}([0-9a-f]{2})?$/.test(s)) return null;

  const r = parseInt(s.slice(0, 2), 16);
  const g = parseInt(s.slice(2, 4), 16);
  const b = parseInt(s.slice(4, 6), 16);
  const a = s.length === 8 ? parseInt(s.slice(6, 8), 16) / 255 : 1;

  return { r, g, b, a };
}

function toA255(a01: number): number {
  return clamp255(a01 * 255);
}

function clamp01(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.min(1, Math.max(0, n));
}

function clamp255(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.min(255, Math.max(0, Math.round(n)));
}

// Color scale for legend
// 图例的颜色
export const calculateColorScale = (
  data: CrimeStatsDict | null,
  filterValues: panelState,
) => {
  if (!filterValues || !data) {
    return {
      scale: () => "#cbd5e1",
      legendColors: { min: "#cbd5e1", max: "#cbd5e1", via: "" },
    };
  }
  let mode = filterValues["mode"];
  const metric = filterValues["metric"];

  const values = Object.values(data).map((d: any) => d.value_n);
  // console.log("Color Scale", mode, metric, filterValues);
  if (values.length === 0) {
    return {
      scale: () => "#cbd5e1",
      legendColors: { min: "#cbd5e1", max: "#cbd5e1", via: "" },
    };
  }
  var func: TcolorScale = null;
  var legendColors: LegendColors = { min: "", max: "", via: "" };
  if (mode === "single") {
    // 动态获取最大值，避免硬编码
    // 正常 Crime Rate 可能是 0.15, Clearance Rate 可能是 0.9, Gun Share 可能是 0.005
    const maxVal = Math.max(...values) || 0.1;
    // 不同的key给不同的颜色区间key
    // Give different color ranges for different keys.
    if (metric === "clearance_rate" || metric === "gdp")
      func = d3Scale.scaleSequential(interpolateGreens).domain([0, maxVal]); // 破案率和GDP用绿色
    else if (metric === "suspects_male_share" || metric === "population")
      func = d3Scale.scaleSequential(interpolateBlues).domain([0, maxVal]); // 男性比例和人口用蓝色
    else func = d3Scale.scaleSequential(interpolateReds).domain([0, maxVal]); // 犯罪率等用红色
    legendColors = {
      min: func(0),
      via: "",
      max: func(maxVal),
    };
  } else {
    const maxChange = Math.max(...values.map(Math.abs)) || 0.01;

    func = d3Scale
      .scaleLinear<string>()
      .domain([-maxChange, 0, maxChange])
      .range(["#10b981", "#ffffff", "#ef4444"]);
    legendColors = {
      min: func(-maxChange),
      via: func(0),
      max: func(maxChange),
    };
  }
  return {
    scale: func,
    legendColors: legendColors,
  };
};

export const toRgbaArray = (
  scale: Function | string,
  v: number,
  a = 255,
): [number, number, number, number] => {
  let color = null;
  if (typeof scale == "string") {
    color = rgb(scale);
  } else color = rgb(scale(v)); // c.r c.g c.b c.opacity
  const alpha = Math.round((color.opacity ?? 1) * a);
  return [color.r, color.g, color.b, alpha];
};
