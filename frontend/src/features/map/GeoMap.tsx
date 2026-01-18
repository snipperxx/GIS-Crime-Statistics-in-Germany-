import { useState, useEffect, useMemo, useCallback, useRef } from "react";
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
import { calculateColorScale, defaultStyle, toRgbaCss } from "@/features/utils/ColorUtils";
import { defaultPanelValues } from "@/features/utils/constants";
import * as d3Scale from "d3-scale";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { selectFilterConfig, selectFilterValues, selectIsLoading, setFilterValues, setIsLoading } from "@/features/map/mapSlice";
import { selectPaletteRange, selectToolTipTemplate, setPaletteRange } from "../utils/utilsSlice";
import { substituteParams } from "../utils/utils";
// TODO: We need a skeleton page we the first time we load the geo data....
// .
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
  const toolTipTemplate = useAppSelector(selectToolTipTemplate);
  // We need to read it frequently, so I use the useRef here instead of use AppSelector directly.
  const toolTipTemplateRef = useRef(toolTipTemplate);
  // And use Effect to control update
  useEffect(() => {
    toolTipTemplateRef.current = toolTipTemplate;
    // console.log(toolTipTemplate);
  }, [toolTipTemplate]);
  // Color scales
  // const [colorScales, setColorScales] = useState<d3Scale.ScaleSequential<string, never> | null | d3Scale.ScaleLinear<string, string, never> | Function>(null);
  const geoQ = useGeoData();
  const statsQ = useStats(filterValues);
  // Crime codes
  // const crimeQ = useCrime();
  // 当前层级对应的 geo data（geo 只加载一次，但这里根据 level 选择显示哪个）
  // 若是对比视图的话，我再想想
  const geoData = useMemo(() => {
    // Filter values为空
    if (!filterValues || !filterValues.level) return null;
    return filterValues.level === "state" ? stateGeoData : kreisGeoData;
  }, [stateGeoData, kreisGeoData, filterValues?.level]);

  // When to set isLoading, include when user change the level,...
  // I think we need to generalize the filter function so that we don't need many parameters here.
  // Filter value changed
  // 过滤器值变化了
  useEffect(() => {
    console.log("Is loading...");
    statsQ.refetch();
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
  // Change filterValue will triger loading status again, and the statsData will changed after filterValue change
  // So set loading when filterValue changed, and turn off it when statsData changed.
  useEffect(() => {
    if (geoData && statsData)
      dispatch(setIsLoading(false));
  }, [geoData, statsData, dispatch])

  useEffect(() => {
    if (statsQ.data) {
      setStatsData(statsQ.data);
    }
  }, [statsQ.data]);
  // Crime codes
  // Now it been put into frontend.
  // useEffect(() => {
  //   if (crimeQ.data) {
  //     console.log("Crime codes loaded.");
  //     const options = crimeQ.data.map((d: Option) => ({
  //       code: d.value,
  //       label: d.label,
  //     }));
  //     setCrimeCodesData(options);
  //   }
  // }, [crimeQ.data]);
  // Load geo data at first loading time.
  // 只在首次挂载时候加载地理信息数据
  useEffect(() => {
    if (geoQ.data) {
      setStateGeoData(geoQ.data.geoStateRes);
      setKreisGeoData(geoQ.data.geoKreisRes);
    }
  }, [geoQ.data]);
  // === Calculate color ranges ===
  const colorScales = useMemo(() => {
    if (!statsData) return;
    // console.log(statsData, "Loading statsData");
    return calculateColorScale(statsData, filterValues);
    // 过滤器或数据变化时都需要重新计算色阶
  }, [statsData, filterValues]);
  useEffect(() => {
    // 调色盘变化时改变legend colors
    colorScales && dispatch(setPaletteRange(colorScales.legendColors))
  }, [colorScales])

  // === Map settings ==
  // Returns deck.gl color as [r,g,b,a]
  const styleFunction = (feature: Feature<Geometry, PropertiesType>) => {
    // console.log(typeof colorScales, colorScales);
    // console.log("sample id", feature.properties.id, colorScales, colorScales(feature.properties.id));
    if (!colorScales || !statsData || !isLoading) { return "#cbd5e1" }
    if (typeof colorScales.scale == 'function') {
      // Be careful that statsData might be empty.
      return colorScales.scale(Number(statsData[feature.properties.id]?.value_n ?? 0)) || "#cbd5e1";
    } else {
      return colorScales;
    }
    // return colorScales && colorScales(Number(feature.properties.id)) || "#cbd5e1";
  };

  const layers = useMemo(() => {
    console.log("重新渲染");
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
          // console.log(styleFunction(feature), feature, "Style Function")
          const s = toRgbaCss(styleFunction(feature));
          // console.log(cssHslToRgba(s.fillColor, s.fillOpacity))
          return s;
        },


        updateTriggers: {
          // Recompute colors when data, filters, or scale changes
          getFillColor: [geoData, statsData, colorScales],
        },
      }),
    ];
  }, [geoData, statsData]);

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
  // Tooltip
  const getTooltip = useCallback((info: PickingInfo) => {
    // When hover on the invalid area
    if (!info.object || statsData == null || Object.keys(statsData).length == 0) return null;
    const feature = info.object as Feature<Geometry, PropertiesType> | null;
    if (!feature) return null;
    // console.log(object, typeof object);
    // Here we can get object like {type: "Feature", geometry: {}, properties: {id: '06535', name: "xxxx"}}
    const { id, name } = feature?.properties;
    const stat = statsData?.[id];
    // filterValues["metric"]
    const { mode, metric } = filterValues;
    let mode_template: { [key: string]: string } = {};
    mode_template = mode == "single" ? toolTipTemplateRef.current.single : toolTipTemplateRef.current.compare;
    // Find it corresponding metric template exists
    const template = mode_template[String(metric)] ?? mode_template.default ?? '';
    // console.log(stat);
    // We use the customized toolTipTemplate here, we have the default template in the constants.ts
    // We need to substitute the params here...
    console.log("stat", stat);
    const html_template = substituteParams(template, { ...stat, name: name });
    return {
      html: html_template
    };
  }, [statsData, geoData]);
  return (
    <div className="relative w-full h-screen">
      <div className="absolute top-4 left-4 z-[1000]">
        <ControlPanel
          isLoading={isLoading}
          config={filterConfig}
          values={filterValues}
          onValueChange={changeFilter}
        />
      </div>

      {isLoading && (
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-[1000] bg-white px-6 py-4 rounded-lg shadow-xl flex items-center gap-3 border border-slate-100">
          <div className="animate-spin h-5 w-5 border-2 border-blue-600 rounded-full border-t-transparent"></div>
          <span className="font-medium text-slate-700">Loading Datasets...</span>
        </div>
      )}
      {/* try this, deck.gl */}
      <DeckGL
        initialViewState={{
          longitude: 10.4515,
          latitude: 51.1657,
          zoom: 6,
        }}
        controller={{ dragRotate: false, touchRotate: false }}
        layers={[basemap, ...layers]}
        getTooltip={getTooltip}
      />
    </div>
  );
}