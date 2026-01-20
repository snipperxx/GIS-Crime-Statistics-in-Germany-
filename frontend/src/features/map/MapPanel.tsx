import { useState, useEffect, useMemo, useCallback, useRef, memo } from "react";
import "leaflet/dist/leaflet.css";
import DeckGL from '@deck.gl/react';
import { GeoJsonLayer } from '@deck.gl/layers';
import type { Feature, Geometry } from 'geojson';
import type { PickingInfo, MapViewState } from '@deck.gl/core';
import { TileLayer } from '@deck.gl/geo-layers';
import { BitmapLayer } from '@deck.gl/layers';
import { useStats, useGdp, usePopulation } from "@/api/mapbox";
import { calculateColorScale, toRgbaCss } from "@/features/utils/ColorUtils";
import { CrimeStatsDict, panelState, PropertiesType } from "@/types";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { selectViewState, setViewState, ComparisonMetric } from "./mapSlice";

interface MapPanelProps {
    year: number;
    geoData: any;
    filterValues: panelState;
    showYearLabel?: boolean;
    syncMaps?: boolean;
    mapId?: string;
    comparisonMetric?: ComparisonMetric; // For metrics comparison mode
}

// Static basemap configuration - reused across instances
const BASEMAP_CONFIG = {
    data: [
        "https://a.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png",
        "https://b.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png",
        "https://c.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png",
    ],
    minZoom: 0,
    maxZoom: 19,
    tileSize: 256,
    pickable: false,
    autoHighlight: false,
};

// Create basemap with unique ID
const createBasemap = (uniqueId: string) => new TileLayer({
    id: `basemap-${uniqueId}`,
    ...BASEMAP_CONFIG,
    renderSubLayers: (props: any) => {
        const { west, south, east, north } = props.tile.bbox;
        return new BitmapLayer(props, {
            data: undefined,
            image: props.data,
            bounds: [west, south, east, north],
        });
    },
});

// Year label component - memoized
const YearLabel = memo(({ year }: { year: number }) => (
    <div className="absolute top-2 left-1/2 transform -translate-x-1/2 z-[1000]">
        <div className="rounded-lg bg-white/95 px-4 py-1.5 shadow-lg backdrop-blur border border-slate-200">
            <span className="text-lg font-bold text-slate-800">{year}</span>
        </div>
    </div>
));

// Metric label component - memoized (for metrics comparison mode)
const MetricLabel = memo(({ metric, year }: { metric: ComparisonMetric; year: number }) => {
    const getMetricInfo = (m: ComparisonMetric) => {
        switch (m) {
            case "crime": return { icon: "🔴", label: "Crime Rate", color: "bg-red-500" };
            case "gdp": return { icon: "💰", label: "GDP", color: "bg-green-500" };
            case "population": return { icon: "👥", label: "Population", color: "bg-blue-500" };
        }
    };
    const info = getMetricInfo(metric);

    return (
        <div className="absolute top-2 left-1/2 transform -translate-x-1/2 z-[1000]">
            <div className="rounded-lg bg-white/95 px-4 py-2 shadow-lg backdrop-blur border border-slate-200">
                <div className="flex items-center gap-2">
                    <span className="text-xl">{info.icon}</span>
                    <div className="flex flex-col">
                        <span className="text-sm font-bold text-slate-800">{info.label}</span>
                        <span className="text-xs text-slate-500">{year}</span>
                    </div>
                </div>
            </div>
        </div>
    );
});

// Loading indicator - memoized
const LoadingIndicator = memo(() => (
    <div className="absolute top-12 left-1/2 transform -translate-x-1/2 z-[1000]">
        <div className="flex items-center gap-2 text-xs text-blue-600 bg-white/95 px-3 py-1.5 rounded-lg shadow-sm border border-blue-100">
            <div className="animate-spin h-3 w-3 border-2 border-blue-600 rounded-full border-t-transparent"></div>
            Loading...
        </div>
    </div>
));

// Throttle interval in ms - higher value = less updates = smoother but less responsive
const THROTTLE_MS = 32; // ~30fps for view sync

const MapPanel = memo(({
    year,
    geoData,
    filterValues,
    showYearLabel = true,
    syncMaps = true,
    mapId = 'default',
    comparisonMetric,
}: MapPanelProps) => {
    const dispatch = useAppDispatch();
    const viewState = useAppSelector(selectViewState);
    const [statsData, setStatsData] = useState<CrimeStatsDict | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);

    // Refs for throttling and tracking
    const isUpdatingRef = useRef(false);
    const lastUpdateTimeRef = useRef(0);
    const pendingViewStateRef = useRef<MapViewState | null>(null);

    // Create unique basemap for this instance - only recreate when mapId changes
    const basemap = useMemo(() => createBasemap(mapId), [mapId]);

    // Build filter values for this specific year - memoized with minimal deps
    const yearFilterValues = useMemo((): panelState => ({
        ...filterValues,
        year1: String(year),
        mode: "single",
    }), [filterValues.level, filterValues.crime, filterValues.metric, year]);

    // Get level for API calls
    const level = filterValues.level as string || 'kreis';

    // Fetch crime stats (only used when not in metrics comparison mode or when comparing crime)
    const statsQ = useStats(yearFilterValues);

    // Fetch GDP data (only when comparing GDP metric)
    const gdpQ = useGdp(level, year, comparisonMetric === 'gdp');

    // Fetch Population data (only when comparing population metric)
    const populationQ = usePopulation(level, year, comparisonMetric === 'population');

    // Determine which query to use based on comparison metric
    useEffect(() => {
        setIsLoading(true);

        if (comparisonMetric === 'gdp') {
            gdpQ.refetch();
        } else if (comparisonMetric === 'population') {
            populationQ.refetch();
        } else {
            // Crime or years mode
            statsQ.refetch();
        }
    }, [level, year, comparisonMetric, yearFilterValues.crime, yearFilterValues.metric]);

    // Update statsData based on which data source is being used
    useEffect(() => {
        let newData: CrimeStatsDict | null = null;

        if (comparisonMetric === 'gdp' && gdpQ.data) {
            newData = gdpQ.data;
        } else if (comparisonMetric === 'population' && populationQ.data) {
            newData = populationQ.data;
        } else if (statsQ.data) {
            newData = statsQ.data;
        }

        if (newData) {
            setStatsData(newData);
            setIsLoading(false);
        }
    }, [statsQ.data, gdpQ.data, populationQ.data, comparisonMetric]);

    // Calculate color scale - use different colors for different metrics
    const colorScales = useMemo(() => {
        if (!statsData) return null;

        // For comparison mode, use specific metric colors
        let filterForColor = yearFilterValues;
        if (comparisonMetric) {
            filterForColor = {
                ...yearFilterValues,
                metric: comparisonMetric === 'gdp' ? 'clearance_rate' : // greens for GDP
                    comparisonMetric === 'population' ? 'suspects_male_share' : // blues for population
                        yearFilterValues.metric, // reds for crime
            };
        }

        return calculateColorScale(statsData, filterForColor);
    }, [statsData, yearFilterValues.metric, comparisonMetric]);

    // Pre-compute color map for all features once - major optimization
    const colorMap = useMemo(() => {
        if (!colorScales || !statsData) return null;

        const map: Record<string, [number, number, number, number]> = {};
        const defaultColor: [number, number, number, number] = [203, 213, 225, 255]; // #cbd5e1

        for (const id of Object.keys(statsData)) {
            if (typeof colorScales.scale === 'function') {
                const colorStr = colorScales.scale(Number(statsData[id]?.value_n ?? 0));
                if (colorStr) {
                    map[id] = toRgbaCss(colorStr);
                } else {
                    map[id] = defaultColor;
                }
            } else {
                map[id] = defaultColor;
            }
        }
        return map;
    }, [colorScales, statsData]);

    // GeoJSON layer - optimized with pre-computed color map
    const geoJsonLayer = useMemo(() => {
        if (!geoData || !colorMap) return null;

        const defaultColor: [number, number, number, number] = [203, 213, 225, 255];

        return new GeoJsonLayer({
            id: `geojson-${mapId}-${year}`,
            data: geoData,
            pickable: true,
            autoHighlight: true,
            filled: true,
            stroked: true,
            getLineColor: [255, 255, 255, 200],
            lineWidthMinPixels: 1,
            getFillColor: (feature: Feature<Geometry, PropertiesType>) => {
                return colorMap[feature.properties.id] || defaultColor;
            },
            updateTriggers: {
                getFillColor: [colorMap],
            },
        });
    }, [geoData, colorMap, mapId, year]);

    // Combine layers - stable array reference
    const layers = useMemo((): any[] => {
        if (!geoJsonLayer) return [basemap];
        return [basemap, geoJsonLayer];
    }, [basemap, geoJsonLayer]);

    // Throttled view state dispatch - reduces Redux updates
    const dispatchViewState = useCallback((newViewState: MapViewState) => {
        const now = Date.now();
        if (now - lastUpdateTimeRef.current >= THROTTLE_MS) {
            dispatch(setViewState({
                longitude: newViewState.longitude,
                latitude: newViewState.latitude,
                zoom: newViewState.zoom,
            }));
            lastUpdateTimeRef.current = now;
            pendingViewStateRef.current = null;
        } else {
            // Store for later dispatch
            pendingViewStateRef.current = newViewState;
            if (!isUpdatingRef.current) {
                isUpdatingRef.current = true;
                setTimeout(() => {
                    if (pendingViewStateRef.current) {
                        dispatch(setViewState({
                            longitude: pendingViewStateRef.current.longitude,
                            latitude: pendingViewStateRef.current.latitude,
                            zoom: pendingViewStateRef.current.zoom,
                        }));
                        lastUpdateTimeRef.current = Date.now();
                    }
                    pendingViewStateRef.current = null;
                    isUpdatingRef.current = false;
                }, THROTTLE_MS);
            }
        }
    }, [dispatch]);

    // Handle view state changes for synchronization
    const handleViewStateChange = useCallback((params: any) => {
        if (syncMaps) {
            dispatchViewState(params.viewState as MapViewState);
        }
    }, [syncMaps, dispatchViewState]);

    // Get tooltip - memoized
    const getTooltip = useCallback((info: PickingInfo) => {
        if (!info.object || !statsData) return null;
        const feature = info.object as Feature<Geometry, PropertiesType> | null;
        if (!feature) return null;

        const { id, name } = feature.properties;
        const stat = statsData?.[id];
        if (!stat) return null;

        let label = yearFilterValues.metric;
        let valueStr = "";
        let subLabel = "Total Cases:";
        let subValue = stat.cases_total?.toLocaleString() ?? "0";

        if (comparisonMetric === 'gdp') {
            label = "GDP";
            // GDP is in millions
            valueStr = `€${stat.value?.toLocaleString()}m`;
            subLabel = ""; // No sub-label for GDP
            subValue = "";
        } else if (comparisonMetric === 'population') {
            label = "Population";
            valueStr = stat.value?.toLocaleString();
            subLabel = ""; // No sub-label for Population
            subValue = "";
        } else {
            // Crime metric
            // Assume percentage for existing crime metrics if they are ratios
            valueStr = (stat.value * 100).toFixed(2) + "%";
        }

        const subContent = subLabel ?
            `<div style="display: flex; justify-content: space-between; font-size: 10px; margin-top: 4px; color: #94a3b8;"><span>${subLabel}</span><span>${subValue}</span></div>`
            : "";

        return {
            html: `<div style="font-family: sans-serif; font-size: 12px; padding: 8px; min-width: 150px;">
                <div style="font-weight: bold; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; margin-bottom: 4px;">${name || id}</div>
                <div style="display: flex; justify-content: space-between;"><span style="color: #64748b;">${label}:</span><span style="font-weight: bold;">${valueStr}</span></div>
                ${subContent}
            </div>`,
            style: {
                backgroundColor: 'white',
                borderRadius: '8px',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                border: '1px solid #e2e8f0',
            }
        };
    }, [statsData, yearFilterValues.metric, comparisonMetric]);

    // Deck view state - memoized with shallow comparison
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

    // Initial view state - static
    const initialViewState = useMemo(() => ({
        longitude: 10.4515,
        latitude: 51.1657,
        zoom: 6,
        pitch: 0,
        bearing: 0,
    }), []);

    // Controller config - static
    const controller = useMemo(() => ({
        dragRotate: false,
        touchRotate: false,
    }), []);

    return (
        <div className="relative h-full w-full">
            {/* Show appropriate label based on mode */}
            {comparisonMetric ? (
                <MetricLabel metric={comparisonMetric} year={year} />
            ) : (
                showYearLabel && <YearLabel year={year} />
            )}
            {isLoading && <LoadingIndicator />}

            <DeckGL
                initialViewState={!syncMaps ? initialViewState : undefined}
                viewState={deckViewState}
                onViewStateChange={handleViewStateChange}
                controller={controller}
                layers={layers}
                getTooltip={getTooltip}
                useDevicePixels={false}
            />
        </div>
    );
}, (prevProps, nextProps) => {
    // Custom comparison for memo - only re-render when these change
    return (
        prevProps.year === nextProps.year &&
        prevProps.geoData === nextProps.geoData &&
        prevProps.syncMaps === nextProps.syncMaps &&
        prevProps.mapId === nextProps.mapId &&
        prevProps.filterValues.level === nextProps.filterValues.level &&
        prevProps.filterValues.crime === nextProps.filterValues.crime &&
        prevProps.filterValues.metric === nextProps.filterValues.metric
    );
});

export default MapPanel;
