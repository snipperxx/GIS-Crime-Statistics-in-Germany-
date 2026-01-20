// src/workers/geoOutline.worker.ts
import { expose } from "comlink";
import type { Feature, Geometry } from "geojson";
import simplify from "simplify-js";

type OutlinePath = { id: string; path: number[][] };

type LngLat = [number, number];

// WebMercator meters (EPSG:3857). Good enough for simplification tolerances.
function toMercator([lng, lat]: LngLat): {
  x: number;
  y: number;
  lng: number;
  lat: number;
} {
  const x = (lng * 20037508.34) / 180;
  let y = Math.log(Math.tan(((90 + lat) * Math.PI) / 360)) / (Math.PI / 180);
  y = (y * 20037508.34) / 180;
  return { x, y, lng, lat };
}

function metersPerPixel(lat: number, zoom: number): number {
  return (156543.03392 * Math.cos((lat * Math.PI) / 180)) / Math.pow(2, zoom);
}

function avgLat(path: number[][]): number {
  if (!path.length) return 0;
  let s = 0;
  for (const p of path) s += p[1];
  return s / path.length;
}

function simplifyPathLngLat(path: number[][], tolMeters: number): number[][] {
  if (path.length <= 2) return path;

  // simplify-js works in planar space; we run it on WebMercator meters
  const pts = path.map((p) => toMercator([p[0], p[1]] as LngLat));
  const simplified = simplify(pts, tolMeters, true);
  return simplified.map((p) => [p.lng, p.lat]);
}
// Get lines of geometries...
function extractOutlines(
  features: Array<Feature<Geometry, any>>,
): OutlinePath[] {
  //   console.log(features);
  const out: OutlinePath[] = [];

  for (const f of features) {
    const id = String(f.properties?.id ?? f.id ?? Math.random());
    const g = f.geometry;
    if (!g) continue;

    if (g.type === "Polygon") {
      const rings = g.coordinates as number[][][];
      if (rings?.[0]?.length) out.push({ id, path: rings[0] }); // outer ring only
    } else if (g.type === "MultiPolygon") {
      const polys = g.coordinates as number[][][][];
      for (let i = 0; i < polys.length; i++) {
        const rings = polys[i];
        if (rings?.[0]?.length) out.push({ id: `${id}-${i}`, path: rings[0] });
      }
    }
  }

  return out;
}

function extractOutlinesSimplified(
  features: Array<Feature<Geometry, any>>,
  zoom: number,
  pixelTolerance = 2,
): OutlinePath[] {
  const outlines = extractOutlines(features);

  // Convert a pixel tolerance to meters based on latitude & zoom.
  // We simplify each ring independently.
  return outlines.map((o) => {
    const lat = avgLat(o.path);
    const tolMeters = metersPerPixel(lat, zoom) * pixelTolerance;
    return {
      id: o.id,
      path: simplifyPathLngLat(o.path, tolMeters),
    };
  });
}

const api = {
  extractOutlines,
  extractOutlinesSimplified,
};

export type GeoOutlineWorkerApi = typeof api;

expose(api);
