import { useState, useEffect, useMemo } from "react";
// import { MapContainer, TileLayer, GeoJSON } from "react-leaflet";
import "leaflet/dist/leaflet.css";

import ControlPanel from "./ControlPanel";
import { AggregationLevel, CrimeStatsDict, CrimeStats } from "../types";
import L from "leaflet";
import DeckGL from '@deck.gl/react';
import { GeoJsonLayer } from '@deck.gl/layers';
import type { Feature, Geometry } from 'geojson';
import type { PickingInfo } from '@deck.gl/core';
import { TileLayer } from '@deck.gl/geo-layers';
import { BitmapLayer } from '@deck.gl/layers';
import { useGeoData, useStats } from "@/api/mapbox";
import { defaultStyle, toRgbaCss } from "@/utils/ColorUtils";
// We need a skeleton page we the first time we load the geo data....
// 在第一次加载地理信息的时候我们需要一个骨架屏，不然太慢了。。
// 怎么弄呢。。。后面再写吧
export default function geoMap() {
  const [level, setLevel] = useState<AggregationLevel>("state");
  // 分开存储速度快点
  const [stateGeoData, setStateGeoData] = useState<any>(null);
  const [kreisGeoData, setKreisGeoData] = useState<any>(null);
  const [statsData, setStatsData] = useState<CrimeStatsDict | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const geoQ = useGeoData();
  const statsQ = useStats(level);
  // Load other data
  // const isStatsLoading = statsQ.isLoading || statsQ.isFetching;
  // Load geoData
  // const isGeoLoading = geoQ.isLoading || geoQ.isFetching;
  // const isLoading = isStatsLoading || isGeoLoading;
  // First time open page
  // 当前层级对应的 geo data（geo 只加载一次，但这里根据 level 选择显示哪个）
  // 若是对比视图的话，我再想想
  const geoData = useMemo(() => {
    return level === "state" ? stateGeoData : kreisGeoData;
  }, [level, stateGeoData, kreisGeoData]);
  // When to set isLoading, include when user change the level,...
  // I think we need to generalize the filter function so that we don't need many parameters here.
  useEffect(() => {
    console.log("Is loading...");
    setIsLoading(true);
  }, [level])
  // 统一的错误管理
  // Uniform error management.
  const showError = (err: string, other: any) => {
    console.log(err, other);
  }
  useEffect(() => {
    if (geoData && statsData)
      setIsLoading(false);
  }, [geoData, statsData])

  // === 0.Request functions ===

  // === 1. 加载数据 ===
  useEffect(() => {
    if (statsQ.data) {
      setStatsData(statsQ.data);
    }
  }, [statsQ.data]);
  // Load geo data at first loading time.
  // 只在首次挂载时候加载地理信息数据
  useEffect(() => {
    if (geoQ.data) {
      setStateGeoData(geoQ.data.geoStateRes);
      setKreisGeoData(geoQ.data.geoKreisRes);
    }
  }, [geoQ.data]);

  // === 辅助函数：统一获取核心指标 (每1万人案件数) ===
  // 数据库给的是 per 100k，我们除以 10 得到 per 10k
  const getDensity = (data: CrimeStats | undefined): number => {
    if (!data || data.hz_per_100k === undefined || data.hz_per_100k === null) return 0;
    return data.hz_per_100k / 10;
  };

  // === 辅助函数：智能获取地区名称 ===
  // 解决 "undefined" 问题：依次查找 kreis_name -> state -> name
  const getRegionName = (data: CrimeStats | undefined, feature?: any): string => {
    if (!data) return feature?.properties?.name || "Unknown";
    return data.kreis_name || data.state || data.name || feature?.properties?.name || "Unknown";
  };

  // === 2. 计算最大值 (基于密度 Density) ===
  const maxDensity = useMemo(() => {
    if (!statsData) return 0;
    // 提取所有区域的 Density，找出最大值
    const values = Object.values(statsData).map((d) => getDensity(d));
    return Math.max(...values);
  }, [statsData]);

  // === 3. 颜色生成 (基于密度 Density) ===
  const getNormalizedColor = (density: number) => {
    if (density === 0 || maxDensity === 0) return "#cccccc"; // 无数据或0用灰色

    const ratio = maxDensity === 0 ? 0 : Math.min(1, density / maxDensity);
    const t = Math.pow(ratio, 0.5); // 0.5=开方(提升低值对比); 也可以 0.6~0.8 试试

    // 颜色算法: 120(绿) -> 0(红)
    // 密度越高 -> ratio越大 -> hue越接近0 (红)
    const hue = (1 - t) * 120;
    return `hsl(${hue}, 100%, 45%)`;
  };
  // deck.gl needs [r,g,b,a]. Convert your CSS hsl(...) (or #cccccc) into RGBA.
  const hslToRgb = (h: number, s: number, l: number): [number, number, number] => {
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const hp = h / 60;
    const x = c * (1 - Math.abs((hp % 2) - 1));
    let r1 = 0, g1 = 0, b1 = 0;

    if (hp >= 0 && hp < 1) [r1, g1, b1] = [c, x, 0];
    else if (hp >= 1 && hp < 2) [r1, g1, b1] = [x, c, 0];
    else if (hp >= 2 && hp < 3) [r1, g1, b1] = [0, c, x];
    else if (hp >= 3 && hp < 4) [r1, g1, b1] = [0, x, c];
    else if (hp >= 4 && hp < 5) [r1, g1, b1] = [x, 0, c];
    else if (hp >= 5 && hp < 6) [r1, g1, b1] = [c, 0, x];

    const m = l - c / 2;
    return [
      Math.round((r1 + m) * 255),
      Math.round((g1 + m) * 255),
      Math.round((b1 + m) * 255),
    ];
  };
  function hexToRgb(hex: string) {
    let r = parseInt(hex.substring(1, 3), 16);
    let g = parseInt(hex.substring(3, 5), 16);
    let b = parseInt(hex.substring(5, 7), 16);
    return { r, g, b };
  }
  const cssHslToRgba = (css: string, alpha01: number): [number, number, number, number] => {
    if (css === "#cccccc") return [204, 204, 204, Math.round(alpha01 * 255)];
    const m = css.match(/hsl\(([-\d.]+),\s*([-\d.]+)%\s*,\s*([-\d.]+)%\s*\)/);
    if (!m) return [204, 204, 204, Math.round(alpha01 * 255)];
    const h = Number(m[1]);
    const s = Number(m[2]) / 100;
    const l = Number(m[3]) / 100;
    const [r, g, b] = hslToRgb(h, s, l);
    return [r, g, b, Math.round(alpha01 * 255)];
  }


  // 选中 Pinneberg 的 feature 再跑
  // === 4. 样式函数 ===
  const styleFunction = (feature: any) => {


    // console.log(feature, statsData);
    // Find Hamburg
    // console.log(feature.properties.name);
    // if (feature.properties.name.indexOf("Hamburg") != -1 && statsData) {
    //   console.log(feature, statsData['02000'], String(feature.properties.id));
    // }
    // let _test = kinks(feature);
    // if (_test.features && _test.features.length > 0) {
    //   console.log(_test, feature.properties.id);
    // }
    if (feature.properties.id == "02000") {
      // const f = geoKreisRes.features.find((x: any) => String(x.properties.id) === "01056");
      // feature
      // console.log(analyzeFeature(feature));
      // const rings = feature.geometry.type === "Polygon" ? feature.geometry.coordinates : feature.geometry.coordinates[0];
      // const outer = rings[0];
      // const ring1 = rings[1];
      // const testPt = ring1[0];          // 取 ring1 的第一个点
      // console.log("ring1 inside outer?", pointInRing(testPt, outer));
      // feature = dropHoles(feature);

      // const rings = feature.geometry.coordinates;
      // const a0 = signedArea(rings[0][0]);
      // const a1 = signedArea(rings[0][1]);
      // console.log({ a0, a1, sameDirection: (a0 > 0) === (a1 > 0) });
      console.log(feature);

    } else {
      // return defaultStyle;
    }
    if (!statsData || !feature.properties) return toRgbaCss(defaultStyle.fillColor, defaultStyle.fillOpacity);

    const regionId = String(feature.properties.id);
    const dataEntry = statsData[regionId];

    if (!dataEntry) return toRgbaCss(defaultStyle.fillColor, defaultStyle.fillOpacity);

    // 使用密度来决定颜色
    const density = getDensity(dataEntry);
    // console.log(density);
    const ret = {
      ...defaultStyle,
      fillColor: getNormalizedColor(density),
    };
    return toRgbaCss(ret.fillColor, ret.fillOpacity);
  };

  const layers = useMemo(() => {
    if (!geoData) return [];

    return [
      new GeoJsonLayer({
        id: `geojson-${level}`,
        data: geoData,
        pickable: true,
        autoHighlight: true,
        selectedFeatureIndexes: geoData.value?.features?.length ? [0] : [],
        filled: true,
        stroked: true,
        getLineColor: [255, 255, 255, 200],
        lineWidthMinPixels: 1,
        // Previous used styleFunction
        getFillColor: (feature: any) => {
          // 复用你原来的 leaflet style 逻辑
          const s = styleFunction(feature);
          // console.log(cssHslToRgba(s.fillColor, s.fillOpacity))
          return s;
        },

        updateTriggers: {
          getFillColor: [statsData, maxDensity, level],
        },
      }),
    ];
  }, [geoData, level, statsData, maxDensity]);
  // === 5. 弹窗信息 (Popup) ===
  const onEachFeature = (feature: any, layer: L.Layer) => {
    if (!statsData) return;

    const regionId = String(feature.properties.id);
    const data = statsData[regionId];
    const regionName = getRegionName(data, feature);

    if (data) {
      const density = getDensity(data); // 每1万人

      // 计算相对强度 (基于密度)
      const percentage = maxDensity > 0 ? ((density / maxDensity) * 100).toFixed(1) : "0";

      // 格式化数字
      const totalCasesStr = data.cases_total ? data.cases_total.toLocaleString() : "N/A";
      // 如果 hz_per_100k 不存在 (比如 State 数据缺失)，则显示 N/A
      const densityStr = (data.hz_per_100k !== undefined) ? density.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : "N/A";

      layer.bindPopup(`
            <div style="font-family: sans-serif; font-size: 13px; min-width: 200px;">
                <h3 style="margin: 0 0 8px 0; font-weight: bold; font-size: 15px; border-bottom: 1px solid #ccc; padding-bottom: 4px;">
                  ${regionName}
                </h3>
                <div style="margin-bottom: 4px; color: #666; font-size: 11px;">
                  ID: ${regionId}
                </div>

                <div style="margin-bottom: 6px; font-size: 14px; color: #d32f2f;">
                  <strong>Cases per 10k: ${densityStr}</strong>
                </div>

                <div style="margin-bottom: 4px;">
                  Total Cases: ${totalCasesStr}
                </div>

                <div style="margin-bottom: 4px;">
                  Clearance Rate: ${data.clearance_rate}%
                </div>

                <div style="margin-top: 8px; font-size: 11px; color: #888; border-top: 1px dashed #eee; padding-top: 4px;">
                  Safety Ranking: Top ${100 - Number(percentage)}% <br/>
                  (Intensity: ${percentage}% of nation's max)
                </div>
            </div>
        `);
    } else {
      layer.bindPopup(`<strong>${feature.properties.name}</strong><br/>No statistics available.`);
    }
  };


  // Memoize the basemap TileLayer
  const basemap = useMemo(
    () =>
      new TileLayer({
        data: [
          "https://a.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png",
          "https://b.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png",
          "https://c.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png",
        ],
        minZoom: 0,
        maxZoom: 19,
        tileSize: 256,
        renderSubLayers: (props: any) => {
          // deck.gl TileLayer exposes bbox as {west, south, east, north}
          const { west, south, east, north } = props.tile.bbox;
          return new BitmapLayer(props, {
            data: null,
            image: props.data,
            bounds: [west, south, east, north],
          });
        },
        // Basemap should not intercept picking (hover/click)
        pickable: false,
        autoHighlight: true
      }),
    []
  );


  return (
    <div className="relative w-full h-screen">
      <div className="absolute top-4 right-4 z-[1000]">
        <ControlPanel
          level={level}
          setLevel={setLevel}
          isLoading={isLoading}
        />

        {/* 动态图例 (Legend) - 显示 Per 10k */}
        {statsData && maxDensity > 0 && (
          <div className="mt-2 bg-white/95 p-3 rounded shadow backdrop-blur-sm text-xs border border-slate-200">
            <div className="font-bold mb-1.5 text-slate-700">Crime Density (per 10k)</div>
            <div className="flex items-center justify-between mb-1 text-[10px] text-slate-500 font-mono">
              <span>Low (0)</span>
              <span>High ({maxDensity.toFixed(1)})</span>
              {/* <!--最大密度值 --> */}
            </div>
            <div
              className="h-3 w-full rounded shadow-inner"
              style={{
                background: "linear-gradient(to right, hsl(120,100%,45%), hsl(60,100%,45%), hsl(0,100%,45%))"
              }}
            ></div>
          </div>
        )}
      </div>

      {isLoading && (
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-[1000] bg-white px-6 py-4 rounded-lg shadow-xl flex items-center gap-3 border border-slate-100">
          <div className="animate-spin h-5 w-5 border-2 border-blue-600 rounded-full border-t-transparent"></div>
          <span className="font-medium text-slate-700">Loading Datasets...</span>
        </div>
      )}

      {/* <MapContainer
        center={[51.1657, 10.4515]}
        zoom={6}
        className="w-full h-full z-0"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
        />

        {geoData && statsData && (
          <GeoJSON
            key={level}
            data={geoData}
            style={styleFunction}
            onEachFeature={onEachFeature}
            eventHandlers={{
              add: () => {
                requestAnimationFrame(() => {
                  console.log("next frame after add (paint should have happened)");
                  setIsLoading(false);
                });
              }
            }}

          />
        )}
      </MapContainer> */}
      {/* try this, deck.gl */}
      <DeckGL
        initialViewState={{
          longitude: 10.4515,
          latitude: 51.1657,
          zoom: 6,
        }}
        controller={{ dragRotate: false, touchRotate: false }}
        layers={[basemap, ...layers]}
      />
    </div>
  );
}