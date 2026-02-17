
import { useState, useEffect, useMemo, useCallback, useRef } from "react";
// @ts-ignore
import Plot from 'react-plotly.js';
import DeckGL from '@deck.gl/react';
import { GeoJsonLayer, PathLayer } from '@deck.gl/layers';
import { TileLayer } from '@deck.gl/geo-layers';
import { BitmapLayer } from '@deck.gl/layers';
import type { PickingInfo, MapViewState } from '@deck.gl/core';
import type { Feature, Geometry } from 'geojson';
import { wrap } from "comlink";

// Redux
import { useAppDispatch, useAppSelector } from "./app/hooks";
import {
    selectFilterValues,
    selectFilterConfig,
    selectIsLoading,
    setFilterValues,
    setIsLoading,
    selectViewState,
    setViewState,
} from "./features/map/mapSlice";
import {
    selectPaletteRange,
    selectToolTipTemplate,
    setPaletteRange
} from "./features/utils/utilsSlice";

// API & Types
import { useGeoData, useStats } from "./api/mapbox";
import { CrimeStatsDict, PropertiesType, panelState } from "./types";
import { calculateColorScale, toRgbaArray } from "./features/utils/ColorUtils";
import { substituteParams } from "./features/utils/utils";
import { defaultMetricsValues } from "./features/utils/constants";

// Components
import DashboardControlPanel from "./features/map/DashboardControlPanel";
import type { GeoOutlineWorkerApi } from "./workers/geoOutline.worker";


interface DashboardProps {
    onBack?: () => void;
}

export default function Dashboard({ onBack }: DashboardProps) {

    // Redux State
    const dispatch = useAppDispatch();
    const filterValues = useAppSelector(selectFilterValues);
    const filterConfig = useAppSelector(selectFilterConfig);
    const isLoading = useAppSelector(selectIsLoading);
    const toolTipTemplate = useAppSelector(selectToolTipTemplate);
    const paletteRange = useAppSelector(selectPaletteRange);
    const viewState = useAppSelector(selectViewState);

    // Local State for Data
    const [stateGeoData, setStateGeoData] = useState<any>(null);
    const [kreisGeoData, setKreisGeoData] = useState<any>(null);
    const [statsData, setStatsData] = useState<CrimeStatsDict | null>(null);
    const [stateOutlines, setStateOutlines] = useState<Array<{ id: string; path: number[][] }>>([]);
    const [kreisOutlines, setkreisOutlines] = useState<Array<{ id: string; path: number[][] }>>([]);
    const [activeFeatureId, setActiveFeatureId] = useState<string | null>(null);


    // Refs
    const toolTipTemplateRef = useRef(toolTipTemplate);
    const workerRef = useRef<ReturnType<typeof wrap<GeoOutlineWorkerApi>> | null>(null);

    // Queries
    const geoQ = useGeoData();
    const statsQ = useStats(filterValues);

    // Sync Ref
    useEffect(() => {
        toolTipTemplateRef.current = toolTipTemplate;
    }, [toolTipTemplate]);

    // Load Workers
    useEffect(() => {
        const w = new Worker(new URL("./workers/geoOutline.worker.ts", import.meta.url), {
            type: "module"
        })
        workerRef.current = wrap<GeoOutlineWorkerApi>(w);
        return () => w.terminate();
    }, []);

    // Load Geo Data
    useEffect(() => {
        if (geoQ.data) {
            setStateGeoData(geoQ.data.geoStateRes);
            setKreisGeoData(geoQ.data.geoKreisRes);
            const run = async () => {
                const outlinet = await workerRef.current?.extractOutlines(geoQ.data.geoStateRes.features);
                const outlineK = await workerRef.current?.extractOutlines(geoQ.data.geoKreisRes.features);
                outlinet && setStateOutlines(outlinet);
                outlineK && setkreisOutlines(outlineK);
            }
            run();
        }
    }, [geoQ.data]);

    // Refetch/Update Stats
    useEffect(() => {
        statsQ.refetch();
        dispatch(setIsLoading(true));
    }, [filterValues]);

    useEffect(() => {
        if (statsQ.data) {
            setStatsData(statsQ.data);
        }
    }, [statsQ.data]);

    useEffect(() => {
        if ((stateGeoData || kreisGeoData) && statsData) {
            dispatch(setIsLoading(false));
        }
    }, [stateGeoData, kreisGeoData, statsData, dispatch]);

    // Derived Data
    const geoData = useMemo(() => {
        if (!filterValues || !filterValues.level) return null;
        return filterValues.level === "state" ? stateGeoData : kreisGeoData;
    }, [stateGeoData, kreisGeoData, filterValues?.level]);

    const outlines = useMemo(() => {
        if (!filterValues || !filterValues.level) return [];
        return filterValues.level === "state" ? stateOutlines : kreisOutlines;
    }, [filterValues?.level, stateOutlines, kreisOutlines]);

    const colorScales = useMemo(() => {
        if (!statsData) return null;
        return calculateColorScale(statsData, filterValues);
    }, [statsData, filterValues]);

    useEffect(() => {
        colorScales && dispatch(setPaletteRange(colorScales.legendColors));
    }, [colorScales, dispatch]);

    // Name Lookup Map
    const nameMap = useMemo(() => {
        const map: Record<string, string> = {};
        if (stateGeoData?.features) {
            stateGeoData.features.forEach((f: any) => {
                if (f.properties.id && f.properties.name) {
                    map[f.properties.id] = f.properties.name;
                }
            });
        }
        if (kreisGeoData?.features) {
            kreisGeoData.features.forEach((f: any) => {
                if (f.properties.id && f.properties.name) {
                    map[f.properties.id] = f.properties.name;
                }
            });
        }
        return map;
    }, [stateGeoData, kreisGeoData]);

    // Prepare Plotly Data
    // Prepare Plotly Data
    const plotData1 = useMemo(() => {
        if (!statsData) return [];

        // If a feature is selected, show its specific metrics
        // Try multiple ID formats to ensure match
        const stat = activeFeatureId ? (statsData[activeFeatureId] || statsData[activeFeatureId.padStart(2, '0')] || statsData[activeFeatureId.padStart(5, '0')]) : null;

        if (stat) {
            const rate = stat.cases_per_100k !== undefined ? stat.cases_per_100k : (filterValues.metric === 'cases_per_100k' ? stat.value : 0);
            return [{
                x: ['Cases', 'Rate (per 100k)'],
                y: [stat.cases_total || 0, rate || 0],
                type: 'bar' as const,
                marker: { color: ['#1f77b4', '#ff7f0e'] },
                text: [String(stat.cases_total), String(rate)],
                textposition: 'auto' as const,
                hovertemplate: '<b>%{x}</b><br>Value: %{y}<extra></extra>',
            }];
        }

        // Top 10 regions by value
        const sorted = Object.values(statsData)
            .sort((a, b) => b.value - a.value)
            .slice(0, 10);

        return [{
            x: sorted.map(d => d.name || d.state || nameMap[d.id] || d.id), // Ensure name is used with lookup fallback
            y: sorted.map(d => d.value),
            type: 'bar' as const,
            marker: { color: sorted.map(() => '#1f77b4') },
            // Improve interactivity
            hovertemplate: '<b>%{x}</b><br>Value: %{y}<extra></extra>',
        }];
    }, [statsData, activeFeatureId, nameMap]);

    const plotData2 = useMemo(() => {
        // Always show Histogram to differentiate from Top 10
        if (!statsData) return [];

        const values = Object.values(statsData).map(d => d.value);
        return [{
            x: values,
            type: 'histogram' as const,
            marker: { color: '#ff7f0e' },
            opacity: 0.7,
            name: 'Distribution',
            hovertemplate: '<b>Range</b>: %{x}<br><b>Count</b>: %{y}<extra></extra>',
        }];
    }, [statsData]);

    const plotData3 = useMemo(() => {
        if (!statsData) return [];

        const metric = filterValues.metric as string;
        // Helper to format pie chart
        const createPie = (val: number, label1: string, label2: string, colors: string[], hoverTitle: string) => {
            // Handle 0 or missing values gracefully to avoid "100% Unsolved" if data is missing
            // BUT if val is truly 0, 0% Solved is correct.
            // If key is missing, val is undefined -> 0.
            // We'll trust the value but ensure labels are short.
            return [{
                values: [val, 100 - val],
                labels: [label1, label2],
                type: 'pie' as const,
                hole: 0.6,
                marker: { colors: colors },
                textinfo: 'label+percent' as const,
                textposition: 'inside' as const,
                hoverinfo: 'label+percent' as const,
                hovertemplate: `<b>${hoverTitle}</b><br>%{label}: %{percent}<extra></extra>`,
            }];
        };

        // Check specifically for the feature
        // Try multiple ID formats to ensure match
        const stat = activeFeatureId ? (statsData[activeFeatureId] || statsData[activeFeatureId.padStart(2, '0')] || statsData[activeFeatureId.padStart(5, '0')]) : null;

        if (stat) {
            // Adapt based on Metric
            // In Compare mode, 'value' is the difference. We want the actual value of the target year (value_current).
            // In Single mode, 'value' is the actual value.
            const val = (stat.value_current !== undefined && stat.value_current !== null) ? stat.value_current : (stat.value || 0);

            if (metric === 'suspects_male_share') {
                return createPie(val, 'Male', 'Female', ['#1f77b4', '#e377c2'], 'Suspects');
            } else if (metric === 'non_german_share') {
                return createPie(val, 'Non-DE', 'German', ['#d62728', '#2ca02c'], 'Nationality');
            } else if (metric === 'gun_share') {
                return createPie(val, 'Gun', 'Other', ['#d62728', '#7f7f7f'], 'Weapon Use');
            } else {
                // Default to Clearance Rate breakdown for Cases/Rate metrics
                // Ensure we use distinct clearance_rate field, not 'value' (which might be Rate)
                const cleared = stat.clearance_rate || 0;
                return createPie(cleared, 'Solved', 'Unsolved', ['#2ca02c', '#d62728'], 'Clearance');
            }
        }

        // Global stats (if no feature selected) - Keep simplistic or adapt same way?
        // User asked for "Single view" adaptation. Global adaptation is good too.
        // Use value_current for sorting if available
        const sortedByAbs = Object.values(statsData).sort((a, b) => (b.value_current ?? b.value) - (a.value_current ?? a.value));



        // For shares, we need weighted avg properly, but simple avg of values is rough proxy.
        // Better: use the metric logic.
        // For simplicity, we will just use the same logic as single feature but aggregated.
        // But we don't have "population" easily accessible to weight shares perfectly.
        // We will default to a Pie of Top 5 vs Others for "Counts", and Avg Pie for "Shares".

        if (metric === 'cases_per_100k' || filterValues.level === 'state') {
            // For State Level or Count Metrics -> Pie chart of Top 5 vs Others
            const top5 = sortedByAbs.slice(0, 5);
            // Sum of others... using current values
            const others = sortedByAbs.slice(5).reduce((acc, curr) => acc + (curr.value_current ?? curr.value), 0);

            return [{
                values: [...top5.map(d => d.value_current ?? d.value), others],
                labels: [...top5.map(d => d.name || d.state || nameMap[d.id] || d.id), 'Others'],
                type: 'pie' as const,
                hole: 0.4,
                textposition: 'inside' as const,
                hovertemplate: '<b>%{label}</b><br>Value: %{value}<br>Percent: %{percent}<extra></extra>',
            }];
        } else {
            // For Kreis Level Shares -> Aggregate Average
            // This is rough but fits the "Global" view
            let sum = 0;
            let count = 0;
            Object.values(statsData).forEach((d: any) => {
                let v = 0;
                if (metric === 'suspects_male_share' || metric === 'non_german_share' || metric === 'gun_share') {
                    // Use current value
                    v = (d.value_current !== undefined && d.value_current !== null) ? d.value_current : (d.value || 0);
                } else {
                    v = d.clearance_rate || 0;
                }
                sum += v;
                count++;
            });
            const avg = count > 0 ? sum / count : 0;

            if (metric === 'suspects_male_share') {
                return createPie(avg, 'Male (Avg)', 'Female (Avg)', ['#1f77b4', '#e377c2'], 'Suspects');
            } else if (metric === 'non_german_share') {
                return createPie(avg, 'Non-DE (Avg)', 'German (Avg)', ['#d62728', '#2ca02c'], 'Nationality');
            } else if (metric === 'gun_share') {
                return createPie(avg, 'Gun (Avg)', 'Other (Avg)', ['#d62728', '#7f7f7f'], 'Weapon Use');
            } else {
                return createPie(avg, 'Solved (Avg)', 'Unsolved (Avg)', ['#2ca02c', '#d62728'], 'Clearance');
            }
        }
    }, [statsData, activeFeatureId, filterValues.level, nameMap, filterValues.metric]);


    // Map Layers
    const styleFunction = useCallback((feature: Feature<Geometry, PropertiesType>) => {
        // Highlight active feature
        if (activeFeatureId === feature.properties.id) {
            return "#f59e0b"; // Amber/Orange for selection
        }

        if (!colorScales || !statsData) return "#cbd5e1";
        if (typeof colorScales.scale === 'function') {
            return colorScales.scale(Number(statsData[feature.properties.id]?.value_n ?? 0)) || "#cbd5e1";
        }
        return "#cbd5e1";
    }, [colorScales, statsData, activeFeatureId]);

    const layers = useMemo(() => {
        if (!geoData) return [];
        const fillLayer = new GeoJsonLayer({
            id: `geojson`,
            data: geoData,
            pickable: true,
            autoHighlight: true,
            selectedFeatureIndexes: geoData.value?.features?.length ? [0] : [],
            filled: true,
            stroked: false,
            getLineColor: [255, 255, 255, 255],
            lineWidthMinPixels: 1,
            getFillColor: (feature: Feature<Geometry, PropertiesType>) => {
                const s = toRgbaArray(styleFunction(feature), 255);
                return s;
            },
            onClick: (info: any) => {
                if (info.object) {
                    const clickedId = info.object.properties.id;
                    // Toggle selection
                    setActiveFeatureId(prev => (prev === clickedId ? null : clickedId));
                } else {
                    setActiveFeatureId(null);
                }
            },
            updateTriggers: {
                getFillColor: [statsData, colorScales, activeFeatureId],
            },
        });
        const outlineLayer = new PathLayer({
            id: 'geojson-outline',
            data: outlines,
            pickable: false,
            getPath: (d: any) => d.path,
            widthMinPixels: 1,
            getColor: [255, 255, 255, 255],
            widthUnits: "pixels",
            visible: true
        });
        return [fillLayer, outlineLayer];
    }, [geoData, statsData, colorScales, outlines, styleFunction]);

    const basemap = useMemo(() => new TileLayer({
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
    }), []);

    const getTooltip = useCallback((info: PickingInfo) => {
        if (!info.object || !statsData || Object.keys(statsData).length === 0) return null;
        const feature = info.object as Feature<Geometry, PropertiesType> | null;
        if (!feature) return null;

        const { id, name } = feature.properties;
        const stat = statsData?.[id];
        if (!stat) return null;

        const { mode, metric, year1, year2 } = filterValues;
        let mode_template = mode == "single" ? toolTipTemplateRef.current.single : toolTipTemplateRef.current.compare;
        const template = mode_template[String(metric)] ?? mode_template.default ?? '';

        const html_template = substituteParams(template, {
            ...stat,
            name: name,
            metric: defaultMetricsValues[metric as string],
            year1: String(year1),
            year2: String(year2),
            legendMax: paletteRange.max,
            legendMin: paletteRange.min,
            legendVia: paletteRange.via
        });

        return {
            html: html_template,
            style: {
                background: `rgba(255, 255, 255, 0.9)`, // Hardcoded alpha for dashboard
                'backdrop-filter': `blur(8px)`,
                color: "black",
                width: '310px',
                boxShadow: `0px 1px 2px #a7a7a7`,
            },
            className: "rounded-xs"
        };
    }, [statsData, filterValues, paletteRange]);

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

    const changeFilter = useCallback((nextValues: panelState) => {
        dispatch(setFilterValues(nextValues));
    }, [dispatch]);

    return (
        <div className="w-screen h-screen bg-slate-100 overflow-hidden font-sans flex flex-col relative">
            {/* Back Button */}
            {onBack && (
                <button
                    onClick={onBack}
                    className="absolute top-4 right-4 z-[1000] bg-white hover:bg-slate-50 text-slate-700 px-3 py-1 rounded shadow text-sm font-semibold border border-slate-200"
                >
                    Back to Map
                </button>
            )}
            {/* Top Row: Plots (30% height?) */}
            <div className="flex h-[35vh] gap-4 p-4">
                <div className="flex-1 bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden relative">
                    <div className="absolute top-2 left-4 z-10 font-bold text-slate-700">
                        {activeFeatureId ? `Stats: ${nameMap[activeFeatureId] || statsData?.[activeFeatureId]?.name || activeFeatureId}` : 'Top 10 Regions'}
                    </div>
                    <Plot
                        data={plotData1}
                        layout={{
                            autosize: true,
                            margin: { t: 40, r: 20, b: 40, l: 40 },
                            xaxis: { automargin: true },
                            yaxis: { automargin: true },
                            font: { family: 'Inter, sans-serif' },
                            paper_bgcolor: 'rgba(0,0,0,0)',   // 整张图（含边距）的背景
                            plot_bgcolor: 'rgba(0,0,0,0)',

                        }}
                        useResizeHandler={true}
                        style={{ width: "100%", height: "100%" }}
                        config={{ displayModeBar: false }}
                    />
                </div>
                <div className="flex-1 bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden relative">
                    <div className="absolute top-2 left-4 z-10 font-bold text-slate-700">Distribution</div>
                    <Plot
                        data={plotData2}
                        layout={{
                            autosize: true,
                            margin: { t: 40, r: 20, b: 40, l: 40 },
                            xaxis: { automargin: true },
                            yaxis: { automargin: true },
                            font: { family: 'Inter, sans-serif' }
                        }}
                        useResizeHandler={true}
                        style={{ width: "100%", height: "100%" }}
                        config={{ displayModeBar: false }}
                    />
                </div>
            </div>

            {/* Bottom Row: Settings | Map | Charts */}
            <div className="flex-1 flex gap-4 px-4 pb-4 min-h-0">
                {/* Left Panel: Settings */}
                <div className="w-[320px] bg-white rounded-lg shadow-sm border border-slate-200 overflow-y-auto p-4 flex flex-col shrink-0 h-full">
                    <DashboardControlPanel
                        isLoading={isLoading}
                        config={filterConfig}
                        values={filterValues}
                        onValueChange={changeFilter}
                    />
                </div>

                {/* Center: Map */}
                <div className="flex-1 bg-slate-200 rounded-lg shadow-inner border border-slate-300 relative overflow-hidden">
                    <DeckGL
                        viewState={{ ...viewState, pitch: 0, bearing: 0 }}
                        onViewStateChange={handleViewStateChange}
                        controller={{ dragRotate: false, touchRotate: false }}
                        layers={[basemap, ...layers]}
                        getTooltip={getTooltip}
                        useDevicePixels={false}
                        style={{ position: 'absolute' }} // Ensure it fits the container
                    />
                    {/* Loading Overlay */}
                    {isLoading && (
                        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-[1000] bg-white px-6 py-4 rounded-lg shadow-xl flex items-center gap-3 border border-slate-100">
                            <div className="animate-spin h-5 w-5 border-2 border-blue-600 rounded-full border-t-transparent"></div>
                            <span className="font-medium text-slate-700">Loading Datasets...</span>
                        </div>
                    )}
                </div>

                {/* Right Panel: Charts */}
                <div className="w-[320px] flex flex-col gap-4 shrink-0">
                    <div className="flex-1 bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden relative">
                        <div className="absolute top-2 left-4 z-10 font-bold text-slate-700">
                            {/* Dynamic Title based on selected metric */}
                            {activeFeatureId
                                ? (filterValues.metric === 'cases_per_100k' || filterValues.metric === 'cases_total' ? 'Clearance Rate' : defaultMetricsValues[filterValues.metric as string])
                                : 'Detailed Breakdown'}
                        </div>
                        <Plot
                            data={plotData3}
                            layout={{
                                autosize: true,
                                margin: { t: 40, r: 20, b: 40, l: 20 },
                                showlegend: false,
                                font: { family: 'Inter, sans-serif' }
                            }}
                            useResizeHandler={true}
                            style={{ width: "100%", height: "100%" }}
                            config={{ displayModeBar: false }}
                        />
                    </div>
                    <div className="flex-1 bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden relative flex flex-col">
                        <div className="p-3 border-b border-slate-100 font-bold text-slate-700 bg-slate-50">
                            Scenarios
                        </div>
                        <div className="flex-1 overflow-y-auto p-2 flex flex-col gap-2">
                            <button
                                onClick={() => {
                                    dispatch(setFilterValues({ level: 'kreis', year1: '2023', metric: 'cases_per_100k', mode: 'single' }));
                                    setActiveFeatureId('01004'); // Neumünster
                                    dispatch(setViewState({ longitude: 9.9937, latitude: 54.0713, zoom: 8, pitch: 0, bearing: 0 }));
                                }}
                                className="text-left px-3 py-2 rounded hover:bg-blue-50 border border-transparent hover:border-blue-100 transition-colors text-sm group"
                            >
                                <div className="font-semibold text-slate-800 group-hover:text-blue-700">1. Neumünster - The Outlier</div>
                                <div className="text-xs text-slate-500">How policy impacts local crime stats</div>
                            </button>

                            <button
                                onClick={() => {
                                    dispatch(setFilterValues({ level: 'kreis', mode: 'compare', year1: '2023', year2: '2016', metric: 'cases_per_100k' }));
                                    setActiveFeatureId(null);
                                    dispatch(setViewState({ longitude: 10.4515, latitude: 51.1657, zoom: 6, pitch: 0, bearing: 0 }));
                                }}
                                className="text-left px-3 py-2 rounded hover:bg-blue-50 border border-transparent hover:border-blue-100 transition-colors text-sm group"
                            >
                                <div className="font-semibold text-slate-800 group-hover:text-blue-700">2. East-West Persistence</div>
                                <div className="text-xs text-slate-500">The invisible border after 35 years</div>
                            </button>

                            <button
                                onClick={() => {
                                    dispatch(setFilterValues({ level: 'kreis', year: '2023', metric: 'cases_per_100k', mode: 'single' }));
                                    setActiveFeatureId('03103'); // Wolfsburg
                                    dispatch(setViewState({ longitude: 10.7930, latitude: 52.4227, zoom: 9, pitch: 0, bearing: 0 }));
                                }}
                                className="text-left px-3 py-2 rounded hover:bg-blue-50 border border-transparent hover:border-blue-100 transition-colors text-sm group"
                            >
                                <div className="font-semibold text-slate-800 group-hover:text-blue-700">3. Wolfsburg Paradox</div>
                                <div className="text-xs text-slate-500">Wealthy region with high crime rates</div>
                            </button>

                            <button
                                onClick={() => {
                                    dispatch(setFilterValues({ level: 'state', year: '2023', metric: 'cases_per_100k', mode: 'single' }));
                                    setActiveFeatureId(null); // Visual comparison
                                    dispatch(setViewState({ longitude: 10.4515, latitude: 51.1657, zoom: 5.5, pitch: 0, bearing: 0 }));
                                }}
                                className="text-left px-3 py-2 rounded hover:bg-blue-50 border border-transparent hover:border-blue-100 transition-colors text-sm group"
                            >
                                <div className="font-semibold text-slate-800 group-hover:text-blue-700">4. Bavaria vs Berlin</div>
                                <div className="text-xs text-slate-500">Governance & culture impact</div>
                            </button>

                            <button
                                onClick={() => {
                                    dispatch(setFilterValues({ level: 'kreis', year: '2023', metric: 'gun_share', mode: 'single' }));
                                    setActiveFeatureId(null);
                                    dispatch(setViewState({ longitude: 10.4515, latitude: 51.1657, zoom: 6, pitch: 0, bearing: 0 }));
                                }}
                                className="text-left px-3 py-2 rounded hover:bg-blue-50 border border-transparent hover:border-blue-100 transition-colors text-sm group"
                            >
                                <div className="font-semibold text-slate-800 group-hover:text-blue-700">5. The Rural Gun Belt</div>
                                <div className="text-xs text-slate-500">Firearm distribution analysis</div>
                            </button>

                            <button
                                onClick={() => {
                                    dispatch(setFilterValues({
                                        level: 'state',
                                        mode: 'compare',
                                        year1: '2020',
                                        year2: '2019',
                                        metric: 'cases_per_100k',
                                        crime: '899000'
                                    }));
                                    setActiveFeatureId(null);
                                    dispatch(setViewState({ longitude: 10.4515, latitude: 51.1657, zoom: 5.5, pitch: 0, bearing: 0 }));
                                }}
                                className="text-left px-3 py-2 rounded hover:bg-blue-50 border border-transparent hover:border-blue-100 transition-colors text-sm group">
                                <div className="font-semibold text-slate-800 group-hover:text-blue-700">6. COVID Crime Collapse</div>
                                <div className="text-xs text-slate-500">How lockdowns reshaped crime across states</div>
                            </button>

                            <button
                                onClick={() => {
                                    dispatch(setFilterValues({ level: 'kreis', mode: 'compare', year1: '2016', year2: '2014', metric: 'cases_per_100k', crime: '725000' }));
                                    setActiveFeatureId(null);
                                    dispatch(setViewState({ longitude: 10.4515, latitude: 51.1657, zoom: 5.5, pitch: 0, bearing: 0 }));
                                }}
                                className="text-left px-3 py-2 rounded hover:bg-blue-50 border border-transparent hover:border-blue-100 transition-colors text-sm group">
                                <div className="font-semibold text-slate-800 group-hover:text-blue-700">7. The Refugee Crisis Effect</div>
                                <div className="text-xs text-slate-500">Immigration offences before & after 2015</div>
                            </button>

                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
