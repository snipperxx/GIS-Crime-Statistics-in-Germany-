import { useState, useEffect, useMemo, useCallback, useRef } from "react";
// import { MapContainer, TileLayer, GeoJSON } from "react-leaflet";
import "leaflet/dist/leaflet.css";

import ControlPanel from "./ControlPanel";
import { CrimeStatsDict, evalVisible, panelState, PropertiesType } from "../../types";
import DeckGL from '@deck.gl/react';
import { GeoJsonLayer, PathLayer } from '@deck.gl/layers';
import type { Feature, Geometry } from 'geojson';
import type { PickingInfo, MapViewState } from '@deck.gl/core';
import { TileLayer } from '@deck.gl/geo-layers';
import { BitmapLayer } from '@deck.gl/layers';
import { useGeoData, useStats } from "@/api/mapbox";
import { calculateColorScale, toRgbaArray, toRgbaCss } from "@/features/utils/ColorUtils";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
// import { selectFilterConfig, selectFilterValues, selectIsLoading, setFilterValues, setIsLoading } from "@/features/map/mapSlice";
import { selectPaletteRange, selectToolTipTemplate, setPaletteRange } from "../utils/utilsSlice";
import { substituteParams } from "../utils/utils";
// Workers
import { wrap } from "comlink";
import type { GeoOutlineWorkerApi } from "@/workers/geoOutline.worker";
// import { selectToolTipTemplate, setPaletteRange } from "../utils/utilsSlice";
// TODO: We need a skeleton page we the first time we load the geo data....
// .
import {
  selectFilterConfig,
  selectFilterValues,
  selectIsLoading,
  setFilterValues,
  setIsLoading,
  selectSideBySideEnabled,
  selectSideBySideYears,
  selectViewState,
  selectSyncMaps,
  setViewState,
  selectComparisonMode,
  selectComparisonYear,
  selectComparisonMetrics,
} from "@/features/map/mapSlice";
// import { setPaletteRange } from "../utils/utilsSlice";
import MapPanel from "./MapPanel";
import TimelinePanel from "./TimelinePanel";
import SideBySideControlPanel from "./SideBySideControlPanel";
import { defaultMetricsValues } from "../utils/constants";
import { selectShowBoundary } from "../config/configSlice";
import Dashboard from "@/features/map/Dashboard";
import { selectCurrentFeatureId, setCurrentFeatureId } from "../utils/session";

export default function GeoMap() {
  // Geo data storage
  const [stateGeoData, setStateGeoData] = useState<any>(null);
  const [kreisGeoData, setKreisGeoData] = useState<any>(null);
  const [statsData, setStatsData] = useState<CrimeStatsDict | null>(null);
  // Geo data lines
  const [stateOutlines, setStateOutlines] = useState<Array<{ id: string; path: number[][] }>>([]);
  const [kreisOutlines, setkreisOutlines] = useState<Array<{ id: string; path: number[][] }>>([]);
  // Redux state
  const dispatch = useAppDispatch();
  const filterValues = useAppSelector(selectFilterValues);
  const filterConfig = useAppSelector(selectFilterConfig);
  const isLoading = useAppSelector(selectIsLoading);
  const toolTipTemplate = useAppSelector(selectToolTipTemplate);
  const paletteRange = useAppSelector(selectPaletteRange);
  const showBoundary = useAppSelector(selectShowBoundary);
  // Current select feature id
  const currentFeatureId = useAppSelector(selectCurrentFeatureId);
  // We need to read it frequently, so I use the useRef here instead of use AppSelector directly.
  const toolTipTemplateRef = useRef(toolTipTemplate);
  // And use Effect to control update
  useEffect(() => {
    toolTipTemplateRef.current = toolTipTemplate;
    // console.log(toolTipTemplate);
  }, [toolTipTemplate]);
  // Workers
  const workerRef = useRef<ReturnType<typeof wrap < GeoOutlineWorkerApi>> | null>(null);
  // Color scales
  // const [colorScales, setColorScales] = useState<d3Scale.ScaleSequential<string, never> | null | d3Scale.ScaleLinear<string, string, never> | Function>(null);
  // Side-by-side state
  const sideBySideEnabled = useAppSelector(selectSideBySideEnabled);
  const sideBySideYears = useAppSelector(selectSideBySideYears);

  // Comparison mode state
  const comparisonMode = useAppSelector(selectComparisonMode);
  const comparisonYear = useAppSelector(selectComparisonYear);
  const comparisonMetrics = useAppSelector(selectComparisonMetrics);

  // Track previous side-by-side state to detect mode switches
  const prevSideBySideRef = useRef(sideBySideEnabled);
  const [singleMapKey, setSingleMapKey] = useState(0);

  // When switching FROM side-by-side back to single, increment key to force remount
  useEffect(() => {
    if (prevSideBySideRef.current && !sideBySideEnabled) {
      // Switching from side-by-side to single mode
      setSingleMapKey(prev => prev + 1);
    }
    prevSideBySideRef.current = sideBySideEnabled;
  }, [sideBySideEnabled]);

  // View sync state
  const viewState = useAppSelector(selectViewState);
  const syncMaps = useAppSelector(selectSyncMaps);

  // Queries
  const geoQ = useGeoData();
  const statsQ = useStats(filterValues);

  // Current geo data based on level
  const geoData = useMemo(() => {
    if (!filterValues || !filterValues.level) return null;
    return filterValues.level === "state" ? stateGeoData : kreisGeoData;
  }, [stateGeoData, kreisGeoData, filterValues?.level]);
  // Outlines
  const outlines = useMemo(() => {
    if (!filterValues || !filterValues.level) return [];
    return filterValues.level === "state" ? stateOutlines : kreisOutlines;
  }, [filterValues?.level, stateOutlines, kreisOutlines])
  // Load workers
  useEffect(() => {
    const w = new Worker(new URL("../../workers/geoOutline.worker.ts", import.meta.url), {
      type: "module"
    })
    workerRef.current = wrap<GeoOutlineWorkerApi>(w);
    // Terminate when close
    return () => w.terminate();
  }, [])
  // Load geo data
  useEffect(() => {
    if (geoQ.data) {
      setStateGeoData(geoQ.data.geoStateRes);
      setKreisGeoData(geoQ.data.geoKreisRes);
      // 获取线
      const run = async () => {
        const outlinet = await workerRef.current?.extractOutlines(geoQ.data.geoStateRes.features);
        const outlineK = await workerRef.current?.extractOutlines(geoQ.data.geoKreisRes.features);
        outlinet && setStateOutlines(outlinet);
        outlineK && setkreisOutlines(outlineK);
      }
      run();
    }
  }, [geoQ.data]);

  // Refetch stats when filter changes
  useEffect(() => {
    statsQ.refetch();
    dispatch(setIsLoading(true));
  }, [filterValues]);

  // Set loading state
  useEffect(() => {
    if (geoData && statsData) {
      dispatch(setIsLoading(false));

    }

  }, [geoData, statsData, dispatch]);

  // Update stats data
  useEffect(() => {
    if (statsQ.data) {
      // console.log("Stats Data", statsQ.data)
      setStatsData(statsQ.data);
    }
  }, [statsQ.data]);

  // Color scale calculation
  const colorScales = useMemo(() => {
    if (!statsData) return null;
    return calculateColorScale(statsData, filterValues);
  }, [statsData, filterValues]);

  // Update palette range
  useEffect(() => {
    colorScales && dispatch(setPaletteRange(colorScales.legendColors));
  }, [colorScales, dispatch]);

  // Style function for GeoJSON
  const styleFunction = useCallback((feature: Feature<Geometry, PropertiesType>) => {
    if (!colorScales || !statsData) {
      return "#cbd5e1";
    }
    if (typeof colorScales.scale === 'function') {
      return colorScales.scale(Number(statsData[feature.properties.id]?.value_n ?? 0)) || "#cbd5e1";
    }
    return "#cbd5e1";
  }, [colorScales, statsData]);

  // GeoJSON layers for single map view - recreated when switching modes
  // const layers = useMemo(() => {
  //   console.log("重新渲染");
  //   if (!geoData) return [];
  //   return [
  //     new GeoJsonLayer({
  //       id: `geojson-single`,
  //       data: geoData,
  //       pickable: true,
  //       autoHighlight: true,
  //       selectedFeatureIndexes: geoData.value?.features?.length ? [0] : [],
  //       filled: true,
  //       stroked: true,
  //       getLineColor: [255, 255, 255, 200],
  //       lineWidthMinPixels: 1,
  //       getFillColor: (feature: Feature<Geometry, PropertiesType>) => {
  //         const s = toRgbaCss(styleFunction(feature));
  //         return s;
  //       },
  //       updateTriggers: {
  //         getFillColor: [geoData, statsData, colorScales],
  //       },
  //     }),
  //   ];
  // }, [geoData, statsData, colorScales, styleFunction, sideBySideEnabled]);

  // Handle filter changes
  const changeFilter = useCallback((nextValues: panelState) => {
    dispatch(setFilterValues(nextValues));
  }, [dispatch]);

  // Deck.gl layers.
  // GeoJSON layers
  const layers = useMemo(() => {
    // console.log("重新渲染");
    if (!geoData) return [];
    const fillLayer = new GeoJsonLayer({
      id: `geojson`,
      data: geoData,
      pickable: true,
      autoHighlight: true,
      selectedFeatureIndexes: geoData.value?.features?.length ? [0] : [],
      filled: true,
      // stroked: true,
      stroked: false,
      getLineColor: [255, 255, 255, 255],
      lineWidthMinPixels: 1,
      getFillColor: (feature: Feature<Geometry, PropertiesType>) => {
        const rawId = feature.properties?.id;
        const fid = rawId == null ? null : (filterValues?.level === "state"
          ? String(rawId).padStart(2, "0")
          : String(rawId).padStart(5, "0"));
        if (currentFeatureId != null && fid != null && String(currentFeatureId) === String(fid)) {
          return [255, 213, 79, 255]; // 选中高亮：琥珀色
        }
        const s = toRgbaArray(styleFunction(feature), 255);
        return s;
      },
      updateTriggers: {
        getFillColor: [statsData, colorScales, currentFeatureId, filterValues?.level],
      },
      onClick: (info: any) => {
        if (info.object) {
          const rawId = info.object.properties?.id;
          const id = rawId == null ? null : (filterValues?.level === "state"
            ? String(rawId).padStart(2, "0")
            : String(rawId).padStart(5, "0"));
          const same = currentFeatureId != null && id != null && String(currentFeatureId) === String(id);
          if (same) {
            dispatch(setCurrentFeatureId(null));
          } else {
            dispatch(setCurrentFeatureId(id));
          }
        } else {
          dispatch(setCurrentFeatureId(null));
        }
      },
    });
    // if (!showBoundary) return [fillLayer];
    const outlineLayer = new PathLayer({
      id: 'geojson-outline',
      data: outlines,
      pickable: false,
      getPath: (d) => {
        return d.path;
      },
      widthMinPixels: 1,
      getColor: [255, 255, 255, 255],
      // getWidth: 1
      widthUnits: "pixels",
      visible: showBoundary,
      updateTriggers: {
        evalVisible: showBoundary
      }

    })
    return [
      fillLayer,
      outlineLayer,
    ];
  }, [geoData, statsData, colorScales, outlines, sideBySideEnabled, showBoundary, currentFeatureId, filterValues?.level, styleFunction]);


  // Handle view state changes for single map
  // 处理视图变化
  const handleViewStateChange = useCallback((params: any) => {
    const newViewState = params.viewState as MapViewState;
    dispatch(setViewState({
      longitude: newViewState.longitude,
      latitude: newViewState.latitude,
      zoom: newViewState.zoom,
      pitch: newViewState.pitch || 0,
      bearing: newViewState.bearing || 0,
    }));
  }, [dispatch]);

  // Basemap layer - recreated when switching between modes to get fresh WebGL resources
  const basemap = useMemo(
    () =>
      new TileLayer({
        id: 'basemap-single',
        data: [
          "https://a.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png",
          "https://b.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png",
          "https://c.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png",
        ],
        minZoom: 0,
        maxZoom: 19,
        tileSize: 256,
        renderSubLayers: (props: any) => {
          const { west, south, east, north } = props.tile.bbox;
          return new BitmapLayer(props, {
            data: undefined,
            image: props.data,
            bounds: [west, south, east, north],
          });
        },
        pickable: false,
        autoHighlight: false,
      }),
    [sideBySideEnabled] // Recreate when switching modes to get fresh WebGL resources
  );
  // Tooltip
  const getTooltip = useCallback((info: PickingInfo) => {
    if (!info.object || !statsData || Object.keys(statsData).length === 0) return null;
    const feature = info.object as Feature<Geometry, PropertiesType> | null;
    if (!feature) return null;

    const { id, name } = feature.properties;
    const stat = statsData?.[id];


    // filterValues["metric"]
    const { mode, metric, year1, year2 } = filterValues;
    let mode_template: { [key: string]: string } = {};
    mode_template = mode == "single" ? toolTipTemplateRef.current.single : toolTipTemplateRef.current.compare;
    // Find it corresponding metric template exists
    const template = mode_template[String(metric)] ?? mode_template.default ?? '';
    // console.log(stat);
    // We use the customized toolTipTemplate here, we have the default template in the constants.ts
    // We need to substitute the params here...
    // console.log("stat", stat);
    const html_template = substituteParams(template, { ...stat, name: name, metric: defaultMetricsValues[metric as string], year1: String(year1), year2: String(year2), legendMax: paletteRange.max, legendMin: paletteRange.min, legendVia: paletteRange.via });
    // console.log(String(metric))
    return {
      html: html_template,
      style: {
        background: `rgba(255, 255, 255, calc(var(--panel-alpha) / 100))`,
        'backdrop-filter': `blur(8px)`,
        color: "black",
        width: '310px',
        boxShadow: `0px 1px 2px #a7a7a7`,
        // transition: "none"
      },
      className: "rounded-xs"

    }

  }, [statsData, filterValues.metric]);

  // Calculate grid columns for side-by-side view
  const getGridCols = useCallback((count: number) => {
    switch (count) {
      case 2: return 'grid-cols-2';
      case 3: return 'grid-cols-3';
      case 4: return 'grid-cols-4';
      case 5: return 'grid-cols-5';
      default: return 'grid-cols-2';
    }
  }, []);

  // Render Side-by-Side Mode
  if (sideBySideEnabled) {
    const isMetricsMode = comparisonMode === "metrics";
    const itemCount = isMetricsMode ? comparisonMetrics.length : sideBySideYears.length;

    return (
      <div className="flex w-full h-screen overflow-hidden">
        {/* Left: Fixed Control Panel */}
        <SideBySideControlPanel isLoading={isLoading} />

        {/* Right: Maps Area */}
        <div className="flex-1 relative">
          {/* Maps Grid */}
          <div className={`grid ${getGridCols(itemCount)} h-full w-full`}>
            {isMetricsMode ? (
              // METRICS MODE: Compare different metrics for the same year
              comparisonMetrics.map((metric, index) => (
                <div
                  key={`map-panel-metric-${metric}`}
                  className="relative h-full border-r border-slate-200 last:border-r-0"
                >
                  <MapPanel
                    year={comparisonYear}
                    geoData={geoData}
                    filterValues={filterValues}
                    showYearLabel={false}
                    syncMaps={syncMaps}
                    mapId={`sbs-metric-${index}`}
                    comparisonMetric={metric}
                  />
                </div>
              ))
            ) : (
              // YEARS MODE: Compare same metric across different years
              sideBySideYears.map((year: number, index: number) => (
                <div
                  key={`map-panel-year-${year}`}
                  className="relative h-full border-r border-slate-200 last:border-r-0"
                >
                  <MapPanel
                    year={year}
                    geoData={geoData}
                    filterValues={filterValues}
                    showYearLabel={true}
                    syncMaps={syncMaps}
                    mapId={`sbs-${index}`}
                  />
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  // Render Single Map Mode
  return (
    <div className="relative w-full h-screen overflow-hidden">
      {/* Control Panel - Floating on the left */}
      <div className="absolute top-4 left-4 z-[50]">
        <ControlPanel
          isLoading={isLoading}
          config={filterConfig}
          values={filterValues}
          onValueChange={changeFilter}
        />
      </div>

      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-[1000] bg-white px-6 py-4 rounded-lg shadow-xl flex items-center gap-3 border border-slate-100">
          <div className="animate-spin h-5 w-5 border-2 border-blue-600 rounded-full border-t-transparent"></div>
          <span className="font-medium text-slate-700">Loading Datasets...</span>
        </div>
      )}

      {/* Timeline Panel - Bottom Center */}
      <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 z-[1000]">
        <TimelinePanel />
      </div>

      {/* Single Map - key includes counter to force remount when switching from side-by-side */}
      <DeckGL
        key={`single-map-view-${singleMapKey}`}
        viewState={{
          ...viewState,
          pitch: 0,
          bearing: 0,
        }}
        onViewStateChange={handleViewStateChange}
        controller={{ dragRotate: false, touchRotate: false }}
        layers={[basemap, ...layers]}
        getTooltip={getTooltip}
        useDevicePixels={false}
      />
      <Dashboard
        stateGeoData={stateGeoData}
        kreisGeoData={kreisGeoData}
        crimeData={statsData}
        metric={filterValues.metric?.toString() ?? ""}
      />
    </div>
  );
}

