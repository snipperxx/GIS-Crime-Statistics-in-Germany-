import { useState, useEffect, useMemo } from "react";
// import { MapContainer, TileLayer, GeoJSON } from "react-leaflet";
import "leaflet/dist/leaflet.css";

import ControlPanel from "./ControlPanel";
import { AggregationLevel, CrimeStatsDict, CrimeStats, Option, PanelFilterConfig, panelState, PropertiesType } from "../../types";
import L from "leaflet";
import DeckGL from '@deck.gl/react';
import { GeoJsonLayer } from '@deck.gl/layers';
import type { Feature, Geometry } from 'geojson';
import type { PickingInfo } from '@deck.gl/core';
import { TileLayer } from '@deck.gl/geo-layers';
import { BitmapLayer } from '@deck.gl/layers';
import { useCrime, useGeoData, useStats } from "@/api/mapbox";
import { calculateColorScale, defaultStyle, toRgbaCss } from "@/utils/ColorUtils";
import { defaultPanelValues } from "@/utils/constants";
import * as d3Scale from "d3-scale";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { selectFilterConfig, selectFilterValues, selectIsLoading, setFilterValues, setIsLoading } from "@/features/map/mapSlice";
// We need a skeleton page we the first time we load the geo data....
// 在第一次加载地理信息的时候我们需要一个骨架屏，不然太慢了。。
// 怎么弄呢。。。后面再写吧
export default function GeoMap() {
  // 分开存储速度快点
  const [stateGeoData, setStateGeoData] = useState<any>(null);
  const [kreisGeoData, setKreisGeoData] = useState<any>(null);
  const [statsData, setStatsData] = useState<CrimeStatsDict | null>(null);
  // Crime codes
  const [crimeCodesData, setCrimeCodesData] = useState<Option[]>([]);


  // react dux
  const dispatch = useAppDispatch();
  const filterValues = useAppSelector(selectFilterValues);
  const filterConfig = useAppSelector(selectFilterConfig);
  const isLoading = useAppSelector(selectIsLoading);
  // Color scales
  const [colorScales, setColorScales] = useState<d3Scale.ScaleSequential<string, never> | null | d3Scale.ScaleLinear<string, string, never> | Function>(null);
  const geoQ = useGeoData();
  const statsQ = useStats(filterValues);
  // Crime codes
  const crimeQ = useCrime();
  // Load other data
  // const isStatsLoading = statsQ.isLoading || statsQ.isFetching;
  // Load geoData
  // const isGeoLoading = geoQ.isLoading || geoQ.isFetching;
  // const isLoading = isStatsLoading || isGeoLoading;
  // First time open page
  // 当前层级对应的 geo data（geo 只加载一次，但这里根据 level 选择显示哪个）
  // 若是对比视图的话，我再想想
  const geoData = useMemo(() => {
    // Filter values为空
    if (!filterValues || !filterValues.level) return null;
    return filterValues.level === "state" ? stateGeoData : kreisGeoData;
  }, [stateGeoData, kreisGeoData]);

  // When to set isLoading, include when user change the level,...
  // I think we need to generalize the filter function so that we don't need many parameters here.
  useEffect(() => {
    console.log("Is loading...");
    statsQ.refetch(filterValues);
    dispatch(setIsLoading(true));
    // console.log(filterValues);
  }, [filterValues])
  // 统一的错误管理
  // Uniform error management.
  // Use it later.
  const showError = (err: string, other: any) => {
    console.log(err, other);
  }


  // Load data 加载数据
  useEffect(() => {
    if (geoData && statsData)
      dispatch(setIsLoading(false));
  }, [geoData, statsData])

  useEffect(() => {
    if (statsQ.data) {
      setStatsData(statsQ.data);
    }
  }, [statsQ.data]);
  // Crime codes
  useEffect(() => {
    if (crimeQ.data) {
      console.log("Crime codes loaded.");
      const options = crimeQ.data.map((d: Option) => ({
        code: d.value,
        label: d.label,
      }));
      setCrimeCodesData(options);
    }
  }, [crimeQ.data]);
  // Load geo data at first loading time.
  // 只在首次挂载时候加载地理信息数据
  useEffect(() => {
    if (geoQ.data) {
      setStateGeoData(geoQ.data.geoStateRes);
      setKreisGeoData(geoQ.data.geoKreisRes);
    }
  }, [geoQ.data]);
  // === Calculate color ranges ===
  useEffect(() => {
    if (!statsData) return;
    setColorScales(calculateColorScale(statsData, filterValues));
    // 过滤器或数据变化时都需要重新计算色阶
  }, [statsData, filterValues]);

  // === Map settings ==
  // Returns deck.gl color as [r,g,b,a]
  const styleFunction = (feature: Feature<Geometry, PropertiesType>) => {
    return colorScales && colorScales(Number(feature.properties.id)) || "#cbd5e1";
  };

  const layers = useMemo(() => {
    if (!geoData) return [];
    return [
      new GeoJsonLayer({
        id: `geojson`,
        data: geoData,
        pickable: true,
        autoHighlight: true,
        selectedFeatureIndexes: geoData.value?.features?.length ? [0] : [],
        filled: true,
        stroked: true,
        getLineColor: [255, 255, 255, 200],
        lineWidthMinPixels: 1,
        // Previous used styleFunction
        getFillColor: (feature: Feature<Geometry, PropertiesType>) => {
          // 复用你原来的 leaflet style 逻辑
          const s = toRgbaCss(styleFunction(feature));
          // console.log(cssHslToRgba(s.fillColor, s.fillOpacity))
          return s;
        },

        updateTriggers: {
          // Recompute colors when data, filters, or scale changes
          getFillColor: [statsData, filterValues, colorScales],
        },
      }),
    ];
  }, [geoData, statsData]);
  // === 5. 弹窗信息 (Popup) ===
  // const onEachFeature = (feature: any, layer: L.Layer) => {
  //   if (!statsData) return;

  //   const regionId = String(feature.properties.id);
  //   const data = statsData[regionId];
  //   const regionName = getRegionName(data, feature);

  //   if (data) {
  //     const density = getDensity(data); // 每1万人

  //     // 计算相对强度 (基于密度)
  //     const percentage = maxDensity > 0 ? ((density / maxDensity) * 100).toFixed(1) : "0";

  //     // 格式化数字
  //     const totalCasesStr = data.cases_total ? data.cases_total.toLocaleString() : "N/A";
  //     // 如果 hz_per_100k 不存在 (比如 State 数据缺失)，则显示 N/A
  //     const densityStr = (data.hz_per_100k !== undefined) ? density.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : "N/A";

  //     layer.bindPopup(`
  //           <div style="font-family: sans-serif; font-size: 13px; min-width: 200px;">
  //               <h3 style="margin: 0 0 8px 0; font-weight: bold; font-size: 15px; border-bottom: 1px solid #ccc; padding-bottom: 4px;">
  //                 ${regionName}
  //               </h3>
  //               <div style="margin-bottom: 4px; color: #666; font-size: 11px;">
  //                 ID: ${regionId}
  //               </div>

  //               <div style="margin-bottom: 6px; font-size: 14px; color: #d32f2f;">
  //                 <strong>Cases per 10k: ${densityStr}</strong>
  //               </div>

  //               <div style="margin-bottom: 4px;">
  //                 Total Cases: ${totalCasesStr}
  //               </div>

  //               <div style="margin-bottom: 4px;">
  //                 Clearance Rate: ${data.clearance_rate}%
  //               </div>

  //               <div style="margin-top: 8px; font-size: 11px; color: #888; border-top: 1px dashed #eee; padding-top: 4px;">
  //                 Safety Ranking: Top ${100 - Number(percentage)}% <br/>
  //                 (Intensity: ${percentage}% of nation's max)
  //               </div>
  //           </div>
  //       `);
  //   } else {
  //     layer.bindPopup(`<strong>${feature.properties.name}</strong><br/>No statistics available.`);
  //   }
  // };

  // 改变Filter
  // To Do
  const changeFilter = (nextValues: panelState) => {
    dispatch(setFilterValues(nextValues));
  }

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
            data: undefined,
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
      <div className="absolute top-4 left-4 z-[1000]">
        <ControlPanel
          isLoading={isLoading}
          config={filterConfig}
          values={filterValues}
          onValueChange={changeFilter}
        />

        {/* 动态图例 (Legend) - 显示 Per 10k */}
        {/*statsData && maxDensity > 0 && (
          <div className="mt-2 bg-white/95 p-3 rounded shadow backdrop-blur-sm text-xs border border-slate-200">
            <div className="font-bold mb-1.5 text-slate-700">Crime Density (per 10k)</div>
            <div className="flex items-center justify-between mb-1 text-[10px] text-slate-500 font-mono">
              <span>Low (0)</span>
              <span>High ({maxDensity.toFixed(1)})</span>
            </div>
            <div
              className="h-3 w-full rounded shadow-inner"
              style={{
                background: "linear-gradient(to right, hsl(120,100%,45%), hsl(60,100%,45%), hsl(0,100%,45%))"
              }}
            ></div>
          </div>
        )*/}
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