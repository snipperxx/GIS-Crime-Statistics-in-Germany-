import { useState, useEffect, useMemo, useCallback, useRef } from "react";
// import { MapContainer, TileLayer, GeoJSON } from "react-leaflet";
import "leaflet/dist/leaflet.css";

import ControlPanel from "./ControlPanel";
import { CrimeStatsDict, panelState, PropertiesType } from "../../types";
import DeckGL from '@deck.gl/react';
import { GeoJsonLayer, PathLayer } from '@deck.gl/layers';
import type { Feature, Geometry } from 'geojson';
import type { PickingInfo, MapViewState } from '@deck.gl/core';
import { TileLayer } from '@deck.gl/geo-layers';
import { BitmapLayer } from '@deck.gl/layers';
import { useGeoData, useStats, useGdp, usePopulation } from "@/api/mapbox";
import { calculateColorScale, toRgbaArray } from "@/features/utils/ColorUtils";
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
  ComparisonMetric,
  selectHoveredFeatureId,
  selectHoveredFeatureCoordinates,
  selectHoveredMapId,
  setHoveredFeature,
  clearHoveredFeature,
} from "@/features/map/mapSlice";
// import { setPaletteRange } from "../utils/utilsSlice";
import TimelinePanel from "./TimelinePanel";
import { defaultMetricsValues } from "../utils/constants";
import { selectShowBoundary } from "../config/configSlice";
import Dashboard from "@/features/map/Dashboard";
import { selectCurrentFeatureId, setCurrentFeatureId } from "../utils/session";

type SingleMapInSideBySideProps = {
  year: number;
  metric: ComparisonMetric | string | null;
  mapId: string;
  showLabel: boolean;
  filterValues: panelState;
  geoData: any;
  syncMaps: boolean;
  viewState: { longitude: number; latitude: number; zoom: number };
  dispatch: any;
  createLayersForYearAndMetric: (
    year: number,
    metric: ComparisonMetric | string | null,
    geoData: any,
    statsDataForYear: CrimeStatsDict | null,
    colorScalesForYear: any,
    mapId: string
  ) => any[];
  createTooltipForYearAndMetric: (
    year: number,
    metric: ComparisonMetric | string | null,
    statsDataForYear: CrimeStatsDict | null
  ) => (info: PickingInfo) => any;
};

const DEFAULT_INITIAL_VIEW_STATE = {
  longitude: 10.4515,
  latitude: 51.1657,
  zoom: 6,
  pitch: 0,
  bearing: 0,
} as const;

// NOTE: Defined at module scope to avoid remounting on each GeoMap render.
function SingleMapInSideBySide({
  year,
  metric,
  mapId,
  showLabel,
  filterValues,
  geoData,
  syncMaps,
  viewState,
  dispatch,
  createLayersForYearAndMetric,
  createTooltipForYearAndMetric,
}: SingleMapInSideBySideProps) {
  const level = (filterValues.level as string) || "kreis";
  const hoveredFeatureId = useAppSelector(selectHoveredFeatureId);
  const hoveredFeatureCoordinates = useAppSelector(selectHoveredFeatureCoordinates);
  const hoveredMapId = useAppSelector(selectHoveredMapId);
  const sideBySideEnabled = useAppSelector(selectSideBySideEnabled);
  const comparisonMode = useAppSelector(selectComparisonMode);
  const paletteRange = useAppSelector(selectPaletteRange);
  const toolTipTemplate = useAppSelector(selectToolTipTemplate);

  // Keep the query key stable & minimal (react-query uses deep queryKey identity).
  const yearFilterValues = useMemo(
    (): panelState => ({
      level: filterValues.level,
      crime: filterValues.crime,
      metric: (metric || filterValues.metric) as any,
      year1: String(year),
      mode: "single",
    }),
    [filterValues.level, filterValues.crime, filterValues.metric, metric, year],
  );

  // Fetch data based on metric type
  const statsQ = useStats(yearFilterValues);
  const gdpQ = useGdp(level, year, metric === "gdp");
  const populationQ = usePopulation(level, year, metric === "population");

  // Determine which data to use
  const statsDataForYear = useMemo(() => {
    if (metric === "gdp" && gdpQ.data) return gdpQ.data;
    if (metric === "population" && populationQ.data) return populationQ.data;
    if (statsQ.data) return statsQ.data;
    return null;
  }, [metric, statsQ.data, gdpQ.data, populationQ.data]);

  // Calculate color scales for this year/metric
  const colorScalesForYear = useMemo(() => {
    if (!statsDataForYear) return null;
    const filterForYear = {
      level: filterValues.level,
      crime: filterValues.crime,
      metric: metric || filterValues.metric,
      year1: String(year),
      mode: "single",
    };
    return calculateColorScale(statsDataForYear, filterForYear as any);
  }, [statsDataForYear, year, metric, filterValues.level, filterValues.crime, filterValues.metric]);

  // Create basemap for this map instance
  const basemapForMap = useMemo(
    () =>
      new TileLayer({
        id: `basemap-${mapId}`,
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
    [mapId],
  );

  // Create layers for this map
  const layersForMap = useMemo(() => {
    return createLayersForYearAndMetric(
      year,
      metric,
      geoData,
      statsDataForYear,
      colorScalesForYear,
      mapId,
    );
  }, [
    year,
    metric,
    geoData,
    statsDataForYear,
    colorScalesForYear,
    mapId,
    createLayersForYearAndMetric,
  ]);

  // Handle hover events to sync tooltip across maps
  const handleHover = useCallback(
    (info: PickingInfo) => {
      if (!syncMaps) return;
      
      if (info.object) {
        const feature = info.object as Feature<Geometry, PropertiesType> | null;
        if (feature) {
          const { id } = feature.properties;
          const normalizedId = id == null ? null : (level === "state"
            ? String(id).padStart(2, "0")
            : String(id).padStart(5, "0"));
          
          if (normalizedId) {
            dispatch(
              setHoveredFeature({
                id: normalizedId,
                coordinates: info.x !== undefined && info.y !== undefined
                  ? { x: info.x, y: info.y }
                  : null,
                mapId: mapId,
              }),
            );
          }
        }
      } else {
        dispatch(clearHoveredFeature());
      }
    },
    [syncMaps, dispatch, level],
  );

  // Helper function to create tooltip content from a feature
  const createTooltipContent = useCallback((feature: Feature<Geometry, PropertiesType> | null) => {
    if (!feature || !statsDataForYear || Object.keys(statsDataForYear).length === 0) return null;
    
    const { id, name } = feature.properties;
    const stat = statsDataForYear?.[id];
    if (!stat) return null;

    const { mode, year2 } = filterValues;
    let mode_template: { [key: string]: string } = {};
    const templateMode = sideBySideEnabled ? "single" : mode;
    mode_template = templateMode == "single" ? toolTipTemplate.single : toolTipTemplate.compare;
    let template = mode_template[String(metric)] ?? mode_template.default ?? '';
    
    // In metrics mode, replace percent formatter with a custom formatter that multiplies by 100 but doesn't add %
    let customFormatters: Record<string, any> = {};
    if (sideBySideEnabled && comparisonMode === "metrics" && metric === "crime") {
      // Replace {value_n|percent} with a custom formatter that multiplies by 100 but doesn't add %
      template = template.replace(/\{value_n\|percent\}/g, '{value_n|metricsRate:2}');
      customFormatters.metricsRate = (v: number, digits = 2) => {
        const n = Number(v) * 100;
        return Math.abs(n).toFixed(digits);
      };
    }
    
    const metricLabel = metric ? (defaultMetricsValues[metric as string] || metric) : '';
    const html_template = substituteParams(template, {
      ...stat,
      name: name,
      metric: metricLabel,
      year1: String(year),
      year2: String(year2 || year),
      legendMax: paletteRange.max,
      legendMin: paletteRange.min,
      legendVia: paletteRange.via
    }, customFormatters);

    return {
      html: html_template,
      style: {
        background: `rgba(255, 255, 255, calc(var(--panel-alpha) / 100))`,
        'backdrop-filter': `blur(8px)`,
        color: "black",
        width: '310px',
        boxShadow: `0px 1px 2px #a7a7a7`,
        padding: '12px',
      },
      className: "rounded-xs"
    };
  }, [year, metric, statsDataForYear, filterValues, paletteRange, sideBySideEnabled, comparisonMode, toolTipTemplate]);

  // Create tooltip for this map - enhanced to show tooltip for synced hover
  const getTooltipForMap = useMemo(() => {
    const baseTooltip = createTooltipForYearAndMetric(year, metric, statsDataForYear);
    
    return (info: PickingInfo) => {
      // First, check if there's a direct hover on this map
      if (info.object) {
        const result = baseTooltip(info);
        if (result) return result;
      }
      
      // If this map is not the hovered map and there's no direct hover,
      // don't show DeckGL's native tooltip (let the custom tooltip component handle it)
      // This prevents duplicate tooltips when mouse moves to another map
      if (hoveredMapId && hoveredMapId !== mapId && !info.object) {
        return null;
      }
      
      // If sync is enabled and there's a hovered feature from another map,
      // and this map is the hovered map, find the corresponding feature and show tooltip
      // Note: For non-hovered maps, we use the custom tooltip component instead
      if (syncMaps && hoveredFeatureId && hoveredMapId === mapId && geoData && statsDataForYear && statsDataForYear[hoveredFeatureId]) {
        // Find the feature in geoData that matches hoveredFeatureId
        const features = geoData?.features || geoData?.value?.features || [];
        const matchingFeature = features.find((f: Feature<Geometry, PropertiesType>) => {
          const { id } = f.properties;
          const normalizedId = id == null ? null : (level === "state"
            ? String(id).padStart(2, "0")
            : String(id).padStart(5, "0"));
          return normalizedId === hoveredFeatureId;
        });
        
        if (matchingFeature) {
          // Create a synthetic PickingInfo with the matching feature
          // Use current mouse position if available, otherwise use stored coordinates
          const syntheticInfo: PickingInfo = {
            ...info,
            object: matchingFeature,
            x: info.x !== undefined ? info.x : (hoveredFeatureCoordinates?.x ?? 0),
            y: info.y !== undefined ? info.y : (hoveredFeatureCoordinates?.y ?? 0),
          };
          const result = baseTooltip(syntheticInfo);
          if (result) return result;
        }
      }
      
      return null;
    };
  }, [year, metric, statsDataForYear, createTooltipForYearAndMetric, syncMaps, hoveredFeatureId, hoveredFeatureCoordinates, hoveredMapId, mapId, geoData, level]);

  // Find matching feature for synced tooltip
  const syncedTooltipFeature = useMemo(() => {
    if (!syncMaps || !hoveredFeatureId || !geoData) return null;
    const features = geoData?.features || geoData?.value?.features || [];
    return features.find((f: Feature<Geometry, PropertiesType>) => {
      const { id } = f.properties;
      const normalizedId = id == null ? null : (level === "state"
        ? String(id).padStart(2, "0")
        : String(id).padStart(5, "0"));
      return normalizedId === hoveredFeatureId;
    }) || null;
  }, [syncMaps, hoveredFeatureId, geoData, level]);

  // Get tooltip content for synced feature
  const syncedTooltipContent = useMemo(() => {
    if (!syncedTooltipFeature || !statsDataForYear || !statsDataForYear[hoveredFeatureId || '']) return null;
    return createTooltipContent(syncedTooltipFeature);
  }, [syncedTooltipFeature, statsDataForYear, hoveredFeatureId, createTooltipContent]);

  // View state - sync if enabled
  const deckViewState = useMemo(() => {
    if (!syncMaps) return undefined;
    return {
      longitude: viewState.longitude,
      latitude: viewState.latitude,
      zoom: viewState.zoom,
      pitch: 0,
      bearing: 0,
    };
  }, [syncMaps, viewState.longitude, viewState.latitude, viewState.zoom]);

  const handleViewStateChangeForMap = useCallback(
    (params: any) => {
      if (!syncMaps) return;

      // Only sync on user interaction; avoids mount/update feedback loops.
      const interaction = params?.interactionState;
      const isInteracting =
        interaction?.isDragging ||
        interaction?.isPanning ||
        interaction?.isZooming ||
        interaction?.isRotating;
      if (!isInteracting) return;

      const newViewState = params.viewState as MapViewState;
      dispatch(
        setViewState({
          longitude: newViewState.longitude,
          latitude: newViewState.latitude,
          zoom: newViewState.zoom,
          pitch: 0,
          bearing: 0,
        }),
      );
    },
    [syncMaps, dispatch],
  );

  return (
    <div className="relative h-full w-full">
      {/* Year/Metric Label */}
      {showLabel && (
        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-[1000]">
          <div className="bg-white/95 px-4 py-2 rounded-lg shadow-sm border border-slate-200 text-sm font-medium text-slate-700">
            {metric === "gdp"
              ? `GDP ${year}`
              : metric === "population"
                ? `Population ${year}`
                : `${year}`}
          </div>
        </div>
      )}
      {metric && !showLabel && (
        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-[1000]">
          <div className="bg-white/95 px-4 py-2 rounded-lg shadow-sm border border-slate-200 text-sm font-medium text-slate-700">
            {metric === "gdp" ? "GDP" : metric === "population" ? "Population" : metric}
          </div>
        </div>
      )}

      {/* Custom tooltip for synced hover - only show on non-hovered maps */}
      {syncMaps && hoveredFeatureId && hoveredMapId !== mapId && syncedTooltipContent && hoveredFeatureCoordinates && (
        <div
          className="absolute z-[1000] pointer-events-none"
          style={{
            left: `${hoveredFeatureCoordinates.x + 10}px`,
            top: `${hoveredFeatureCoordinates.y + 10}px`,
          }}
        >
          <div
            className="rounded-xs"
            style={{
              ...syncedTooltipContent.style,
              padding: '12px', // Add padding to match DeckGL's default tooltip
            }}
            dangerouslySetInnerHTML={{ __html: syncedTooltipContent.html }}
          />
        </div>
      )}

      <DeckGL
        initialViewState={!syncMaps ? DEFAULT_INITIAL_VIEW_STATE : undefined}
        viewState={deckViewState}
        onViewStateChange={handleViewStateChangeForMap}
        onHover={handleHover}
        controller={{ dragRotate: false, touchRotate: false }}
        layers={[basemapForMap, ...layersForMap]}
        getTooltip={getTooltipForMap}
        useDevicePixels={false}
      />
    </div>
  );
}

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

  // Unified function to create layers for a specific year and metric
  const createLayersForYearAndMetric = useCallback((
    _year: number,
    _metric: ComparisonMetric | string | null,
    geoData: any,
    statsDataForYear: CrimeStatsDict | null,
    colorScalesForYear: any,
    mapId: string
  ) => {
    if (!geoData) return [];

    const fillLayer = new GeoJsonLayer({
      id: `geojson-${mapId}`,
      data: geoData,
      pickable: true,
      autoHighlight: true,
      selectedFeatureIndexes: geoData.value?.features?.length ? [0] : [],
      filled: true,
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
        if (!colorScalesForYear || !statsDataForYear) {
          return [203, 213, 225, 255]; // #cbd5e1
        }
        if (typeof colorScalesForYear.scale === 'function') {
          const color = colorScalesForYear.scale(Number(statsDataForYear[fid || '']?.value_n ?? 0));
          return color ? toRgbaArray(color, 255) : [203, 213, 225, 255];
        }
        return [203, 213, 225, 255];
      },
      updateTriggers: {
        getFillColor: [statsDataForYear, colorScalesForYear, currentFeatureId, filterValues?.level],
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

    const outlineLayer = new PathLayer({
      id: `geojson-outline-${mapId}`,
      data: outlines,
      pickable: false,
      getPath: (d) => d.path,
      widthMinPixels: 1,
      getColor: [255, 255, 255, 255],
      widthUnits: "pixels",
      visible: showBoundary,
      updateTriggers: {
        evalVisible: showBoundary
      }
    });

    return [fillLayer, outlineLayer];
  }, [filterValues?.level, currentFeatureId, outlines, showBoundary, dispatch]);

  // Unified function to create tooltip for a specific year and metric
  const createTooltipForYearAndMetric = useCallback((
    year: number,
    metric: ComparisonMetric | string | null,
    statsDataForYear: CrimeStatsDict | null
  ) => {
    return (info: PickingInfo) => {
      if (!info.object || !statsDataForYear || Object.keys(statsDataForYear).length === 0) return null;
      const feature = info.object as Feature<Geometry, PropertiesType> | null;
      if (!feature) return null;

      const { id, name } = feature.properties;
      const stat = statsDataForYear?.[id];

      // In side-by-side mode, always use single mode template since each map is displayed independently
      // Otherwise, use the mode from filterValues
      const { mode, year2 } = filterValues;
      let mode_template: { [key: string]: string } = {};
      // Always use single mode template in side-by-side mode
      const templateMode = sideBySideEnabled ? "single" : mode;
      mode_template = templateMode == "single" ? toolTipTemplateRef.current.single : toolTipTemplateRef.current.compare;
      let template = mode_template[String(metric)] ?? mode_template.default ?? '';
      
      // In metrics mode, replace percent formatter with a custom formatter that multiplies by 100 but doesn't add %
      let customFormatters: Record<string, any> = {};
      if (sideBySideEnabled && comparisonMode === "metrics" && metric === "crime") {
        // Replace {value_n|percent} with a custom formatter that multiplies by 100 but doesn't add %
        template = template.replace(/\{value_n\|percent\}/g, '{value_n|metricsRate:2}');
        customFormatters.metricsRate = (v: number, digits = 2) => {
          const n = Number(v) * 100;
          return Math.abs(n).toFixed(digits);
        };
      }
      
      const metricLabel = metric ? (defaultMetricsValues[metric as string] || metric) : '';
      const html_template = substituteParams(template, {
        ...stat,
        name: name,
        metric: metricLabel,
        year1: String(year),
        year2: String(year2 || year),
        legendMax: paletteRange.max,
        legendMin: paletteRange.min,
        legendVia: paletteRange.via
      }, customFormatters);

      return {
        html: html_template,
        style: {
          background: `rgba(255, 255, 255, calc(var(--panel-alpha) / 100))`,
          'backdrop-filter': `blur(8px)`,
          color: "black",
          width: '310px',
          boxShadow: `0px 1px 2px #a7a7a7`,
          padding: '12px',
        },
        className: "rounded-xs"
      };
    };
  }, [filterValues, paletteRange, sideBySideEnabled, comparisonMode]);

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
        padding: '12px',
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

  // Unified render - both modes use ControlPanel
  const isMetricsMode = comparisonMode === "metrics";
  const itemCount = isMetricsMode ? comparisonMetrics.length : sideBySideYears.length;
  // console.log(comparisonMetrics.length);
  // Side-by-side layout: sidebar + maps grid (avoid overlay)
  if (sideBySideEnabled) {
    return (
      <div className="flex w-full h-screen overflow-hidden">
        {/* Left sidebar (no background; uses panel styles inside) */}
        <div className="shrink-0 w-[380px] h-full overflow-y-auto">
          <ControlPanel
            isLoading={isLoading}
            config={filterConfig}
            values={filterValues}
            onValueChange={changeFilter}
          />
        </div>

        {/* Right: Maps Area */}
        <div className="flex-1 relative">
          <div className={`grid ${getGridCols(itemCount)} h-full w-full`}>
            {isMetricsMode ? (
              comparisonMetrics.map((metric, index) => (
                <div
                  key={`map-panel-metric-${metric}`}
                  className="relative h-full border-r border-slate-200 last:border-r-0"
                >
                  <SingleMapInSideBySide
                    year={comparisonYear}
                    metric={metric}
                    mapId={`sbs-metric-${index}`}
                    showLabel={false}
                    filterValues={filterValues}
                    geoData={geoData}
                    syncMaps={syncMaps}
                    viewState={viewState}
                    dispatch={dispatch}
                    createLayersForYearAndMetric={createLayersForYearAndMetric}
                    createTooltipForYearAndMetric={createTooltipForYearAndMetric}
                  />
                </div>
              ))
            ) : (
              sideBySideYears.map((year: number, index: number) => (
                <div
                  key={`map-panel-year-${year}`}
                  className="relative h-full border-r border-slate-200 last:border-r-0"
                >
                  <SingleMapInSideBySide
                    year={year}
                    metric={filterValues.metric as string}
                    mapId={`sbs-${index}`}
                    showLabel={true}
                    filterValues={filterValues}
                    geoData={geoData}
                    syncMaps={syncMaps}
                    viewState={viewState}
                    dispatch={dispatch}
                    createLayersForYearAndMetric={createLayersForYearAndMetric}
                    createTooltipForYearAndMetric={createTooltipForYearAndMetric}
                  />
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-screen overflow-hidden">
      {/* Control Panel - floating on top in single mode */}
      <div className="absolute top-4 left-4 z-[50]">
        <ControlPanel
          isLoading={isLoading}
          config={filterConfig}
          values={filterValues}
          onValueChange={changeFilter}
        />
      </div>

      {/* Maps Area */}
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

