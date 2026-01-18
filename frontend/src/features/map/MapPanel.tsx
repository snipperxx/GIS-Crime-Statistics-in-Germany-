import { useState, useEffect, useMemo, useCallback, useRef, memo } from "react";
import "leaflet/dist/leaflet.css";
import DeckGL from '@deck.gl/react';
import { GeoJsonLayer } from '@deck.gl/layers';
import type { Feature, Geometry } from 'geojson';
import type { PickingInfo, MapViewState } from '@deck.gl/core';
import { TileLayer } from '@deck.gl/geo-layers';
import { BitmapLayer } from '@deck.gl/layers';
import { useStats } from "@/api/mapbox";
import { calculateColorScale, toRgbaCss } from "@/features/utils/ColorUtils";
import { CrimeStatsDict, panelState, PropertiesType } from "@/types";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { selectViewState, setViewState } from "./mapSlice";

interface MapPanelProps {
    year: number;
    geoData: any;
    filterValues: panelState;
    showYearLabel?: boolean;
    syncMaps?: boolean;
}

// Memoized basemap - created once and reused
const createBasemap = () => new TileLayer({
    id: 'basemap',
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
});

// Year label component - memoized
const YearLabel = memo(({ year }: { year: number }) => (
    <div className="absolute top-2 left-1/2 transform -translate-x-1/2 z-[1000]">
        <div className="rounded-lg bg-white/95 px-4 py-1.5 shadow-lg backdrop-blur border border-slate-200">
            <span className="text-lg font-bold text-slate-800">{year}</span>
        </div>
    </div>
));

// Loading indicator - memoized
const LoadingIndicator = memo(() => (
    <div className="absolute top-12 left-1/2 transform -translate-x-1/2 z-[1000]">
        <div className="flex items-center gap-2 text-xs text-blue-600 bg-white/95 px-3 py-1.5 rounded-lg shadow-sm border border-blue-100">
            <div className="animate-spin h-3 w-3 border-2 border-blue-600 rounded-full border-t-transparent"></div>
            Loading...
        </div>
    </div>
));

const MapPanel = memo(({
    year,
    geoData,
    filterValues,
    showYearLabel = true,
    syncMaps = true,
}: MapPanelProps) => {
    const dispatch = useAppDispatch();
    const viewState = useAppSelector(selectViewState);
    const [statsData, setStatsData] = useState<CrimeStatsDict | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const isUpdatingRef = useRef(false);
    const basemapRef = useRef(createBasemap());

    // Build filter values for this specific year - memoized
    const yearFilterValues = useMemo((): panelState => ({
        ...filterValues,
        year1: String(year),
        mode: "single",
    }), [filterValues, year]);

    // Fetch stats for this specific year
    const statsQ = useStats(yearFilterValues);

    useEffect(() => {
        setIsLoading(true);
        statsQ.refetch();
    }, [yearFilterValues]);

    useEffect(() => {
        if (statsQ.data) {
            setStatsData(statsQ.data);
            setIsLoading(false);
        }
    }, [statsQ.data]);

    // Calculate color scale - memoized
    const colorScales = useMemo(() => {
        if (!statsData) return null;
        return calculateColorScale(statsData, yearFilterValues);
    }, [statsData, yearFilterValues.metric, yearFilterValues.mode]);

    // Style function for GeoJSON - memoized
    const getColor = useCallback((id: string) => {
        if (!colorScales || !statsData) {
            return "#cbd5e1";
        }
        if (typeof colorScales.scale === 'function') {
            return colorScales.scale(Number(statsData[id]?.value_n ?? 0)) || "#cbd5e1";
        }
        return "#cbd5e1";
    }, [colorScales, statsData]);

    // GeoJSON layer - memoized with stable reference
    const geoJsonLayer = useMemo(() => {
        if (!geoData || !statsData) return null;

        return new GeoJsonLayer({
            id: `geojson-${year}`,
            data: geoData,
            pickable: true,
            autoHighlight: true,
            filled: true,
            stroked: true,
            getLineColor: [255, 255, 255, 200],
            lineWidthMinPixels: 1,
            getFillColor: (feature: Feature<Geometry, PropertiesType>) => {
                const color = getColor(feature.properties.id);
                return toRgbaCss(color);
            },
            updateTriggers: {
                getFillColor: [statsData, colorScales],
            },
        });
    }, [geoData, statsData, colorScales, year, getColor]);

    // Combine layers
    const layers = useMemo((): any[] => {
        const layerList: any[] = [basemapRef.current];
        if (geoJsonLayer) {
            layerList.push(geoJsonLayer);
        }
        return layerList;
    }, [geoJsonLayer]);

    // Handle view state changes for synchronization - throttled
    const handleViewStateChange = useCallback((params: any) => {
        const newViewState = params.viewState as MapViewState;
        if (syncMaps && !isUpdatingRef.current) {
            // Throttle updates to reduce lag
            isUpdatingRef.current = true;
            dispatch(setViewState({
                longitude: newViewState.longitude,
                latitude: newViewState.latitude,
                zoom: newViewState.zoom,
            }));
            setTimeout(() => {
                isUpdatingRef.current = false;
            }, 16); // ~60fps
        }
    }, [syncMaps, dispatch]);

    // Get tooltip - memoized
    const getTooltip = useCallback((info: PickingInfo) => {
        if (!info.object || !statsData || Object.keys(statsData).length === 0) return null;
        const feature = info.object as Feature<Geometry, PropertiesType> | null;
        if (!feature) return null;

        const { id, name } = feature.properties;
        const stat = statsData?.[id];

        const fmt = (v: number) => (v * 100).toFixed(2) + "%";

        let content = `<div style="font-family: sans-serif; font-size: 12px; padding: 8px; min-width: 150px;">`;
        content += `<div style="font-weight: bold; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; margin-bottom: 4px;">${name || id}</div>`;

        if (stat) {
            content += `<div style="display: flex; justify-content: space-between;"><span style="color: #64748b;">${yearFilterValues.metric}:</span><span style="font-weight: bold;">${fmt(stat.value)}</span></div>`;
            content += `<div style="display: flex; justify-content: space-between; font-size: 10px; margin-top: 4px; color: #94a3b8;"><span>Total Cases:</span><span>${stat.cases_total?.toLocaleString() ?? 0}</span></div>`;
        } else {
            content += `<div style="color: #94a3b8; font-size: 10px;">No data</div>`;
        }
        content += `</div>`;

        return {
            html: content,
            style: {
                backgroundColor: 'white',
                borderRadius: '8px',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                border: '1px solid #e2e8f0',
            }
        };
    }, [statsData, yearFilterValues.metric]);

    // Deck view state - memoized
    const deckViewState = useMemo(() => syncMaps ? {
        ...viewState,
        pitch: 0,
        bearing: 0,
    } : undefined, [syncMaps, viewState.longitude, viewState.latitude, viewState.zoom]);

    const initialViewState = useMemo(() => ({
        longitude: 10.4515,
        latitude: 51.1657,
        zoom: 6,
        pitch: 0,
        bearing: 0,
    }), []);

    return (
        <div className="relative h-full w-full">
            {showYearLabel && <YearLabel year={year} />}
            {isLoading && <LoadingIndicator />}

            <DeckGL
                initialViewState={!syncMaps ? initialViewState : undefined}
                viewState={deckViewState}
                onViewStateChange={handleViewStateChange}
                controller={{ dragRotate: false, touchRotate: false }}
                layers={layers}
                getTooltip={getTooltip}
                useDevicePixels={false} // Improves performance on high DPI screens
            />
        </div>
    );
});

export default MapPanel;
