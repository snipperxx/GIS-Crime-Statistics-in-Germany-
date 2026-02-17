import { useAppDispatch, useAppSelector } from '@/app/hooks'
import React, { useMemo } from 'react'
import { selectCurrentFeatureId, selectDashboardState, setShowDashboard, setCurrentFeatureId } from '../utils/session';
import { setFilterValues, setViewState } from './mapSlice';
import clsx from 'clsx';
import Plot from 'react-plotly.js';
import PanelButton from '../comps/PanelButton';
import { CrimeStatsDict } from '@/types';
import { getPlotlyKdeTraces } from '../utils/kdeExample';
import { defaultMetricsValues } from '../utils/constants';
interface DashboardProps {
    stateGeoData: any;
    kreisGeoData: any;
    crimeData: CrimeStatsDict | null;
    metric: string;
}
export default function Dashboard({ stateGeoData, kreisGeoData, crimeData, metric }: DashboardProps) {
    const dispatch = useAppDispatch();
    const showDashBoard = useAppSelector(selectDashboardState);
    const selectedFeature = useAppSelector(selectCurrentFeatureId);
    // 把数据存一起，方便查找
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

    // cases_per_100k 横轴用原始数值（每10万人案件数）；其余指标用比例并显示为百分比
    const isRatePer100k = metric === 'cases_per_100k';
    const isGunShare = metric === 'gun_share';
    const toAxisValue = (v: number) => {
        if (isRatePer100k) return v; // 保持原始数值
        if (isGunShare) return v / 100; // 0.25 -> 0.0025，轴显示 0.25%
        return v > 1 ? v / 100 : v;
    };

    const metricName = defaultMetricsValues[metric] ?? metric;
    const regionName = selectedFeature
        ? (nameMap[selectedFeature] || crimeData?.[selectedFeature]?.name || selectedFeature)
        : null;
    const title = regionName ? `${metricName} · ${regionName}` : metricName;

    const stat = selectedFeature && crimeData
        ? (crimeData[selectedFeature] ?? crimeData[selectedFeature.padStart(2, '0')] ?? crimeData[selectedFeature.padStart(5, '0')])
        : null;
    const selectedAxisValue = stat != null ? toAxisValue(Number(stat.value)) : null;
    const selectedValueLabel = (() => {
        if (stat == null || !Number.isFinite(Number(stat.value))) return null;
        if (isGunShare) return `${Number(stat.value).toFixed(2)}%`;
        if (isRatePer100k) return Number(stat.value).toLocaleString(undefined, { maximumFractionDigits: 0 });
        if (selectedAxisValue == null || !Number.isFinite(selectedAxisValue)) return null;
        return `${(selectedAxisValue * 100).toFixed(1)}%`;
    })();

    // KDE: distribution and selected-region line
    const plotData1 = useMemo(() => {
        if (!crimeData) return [];
        const rawValues = Object.values(crimeData).map((d) => Number(d.value)).filter((v) => Number.isFinite(v));
        if (rawValues.length < 2) return [];
        const allValues = rawValues.map(toAxisValue);
        return getPlotlyKdeTraces(allValues, Number.isFinite(selectedAxisValue) ? selectedAxisValue : null, {
            nPoints: 150,
            xHoverFormat: isRatePer100k ? undefined : '.1%',
        });
    }, [crimeData, selectedFeature, metric]);

    // Second block: Top 10 (no selection) or Cases total KDE + region details (with selection)
    const secondChart = useMemo(() => {
        if (!crimeData) return null;
        if (!selectedFeature) {
            const sorted = Object.values(crimeData)
                .sort((a, b) => Number(b.value) - Number(a.value))
                .slice(0, 10);
            const yValues = sorted.map((d) => Number(d.value));
            const yForAxis = isRatePer100k ? yValues : yValues.map((v) => (v > 1 ? v : v * 100));
            const all = Object.values(crimeData);
            const sumTotal = all.reduce((a, d) => a + (Number(d.cases_total) || 0), 0);
            const mean = (key: keyof typeof all[0]) => {
                const vals = all.map((d) => Number((d as any)[key])).filter((v) => Number.isFinite(v));
                return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
            };
            const aggregateDetails = {
                cases_total: sumTotal,
                cases_per_100k: mean('cases_per_100k'),
                clearance_rate: mean('clearance_rate'),
                gun_share: mean('gun_share'),
                value: mean('value'),
            };
            return {
                kind: 'top10' as const,
                data: {
                    type: 'bar' as const,
                    x: sorted.map((d) => d.name || nameMap[d.id] || d.id),
                    y: yForAxis,
                    marker: { color: '#1e40af' },
                    hovertemplate: '%{x}<br>%{y}<extra></extra>',
                },
                yAxisPercent: !isRatePer100k,
                aggregateDetails,
            };
        }
        const s = crimeData[selectedFeature] ?? crimeData[selectedFeature.padStart(2, '0')] ?? crimeData[selectedFeature.padStart(5, '0')];
        if (!s) return null;
        const selNorm = selectedFeature.length <= 2 ? selectedFeature.padStart(2, '0') : selectedFeature.padStart(5, '0');
        const entries = Object.entries(crimeData).filter(
            ([_, d]) => Number.isFinite(Number(d.cases_total)) && Number.isFinite(Number(d.cases_per_100k))
        );
        if (entries.length < 2) return { kind: 'region' as const, scatterData: null, details: s };
        const other = entries.filter(([id]) => (id.length <= 2 ? id.padStart(2, '0') : id.padStart(5, '0')) !== selNorm);
        const selectedEntry = entries.find(([id]) => (id.length <= 2 ? id.padStart(2, '0') : id.padStart(5, '0')) === selNorm);
        const scatterData = {
            other: other.length > 0 ? {
                x: other.map(([, d]) => Number(d.cases_total)),
                y: other.map(([, d]) => Number(d.cases_per_100k)),
                text: other.map(([id, d]) => d.name || nameMap[id] || id),
                type: 'scatter' as const,
                mode: 'markers' as const,
                marker: { size: 8, color: '#64748b', opacity: 0.7 },
                name: 'Regions',
                hovertemplate: '%{text}<br>Cases total: %{x}<br>Cases per 100k: %{y}<extra></extra>',
            } : null,
            selected: selectedEntry ? {
                x: [Number(selectedEntry[1].cases_total)],
                y: [Number(selectedEntry[1].cases_per_100k)],
                text: [selectedEntry[1].name || nameMap[selectedEntry[0]] || selectedEntry[0]],
                type: 'scatter' as const,
                mode: 'markers' as const,
                marker: { size: 14, color: '#b91c1c', line: { width: 2, color: '#fff' } },
                name: 'Selected',
                hovertemplate: '%{text}<br>Cases total: %{x}<br>Cases per 100k: %{y}<extra></extra>',
            } : null,
        };
        return { kind: 'region' as const, scatterData, details: s };
    }, [crimeData, selectedFeature, nameMap, isRatePer100k]);

    // Pie chart (percentage breakdown): right of Details; except cases_per_100k we use clearance, others use current metric share
    const createPieTrace = (val: number, label1: string, label2: string, colors: string[], hoverTitle: string) => ({
        values: [val, 100 - val],
        labels: [label1, label2],
        type: 'pie' as const,
        hole: 0.5,
        marker: { colors },
        textinfo: 'label+percent' as const,
        textposition: 'inside' as const,
        hovertemplate: `<b>${hoverTitle}</b><br>%{label}: %{percent}<extra></extra>`,
    });
    const toPct100 = (v: number | null | undefined) => {
        if (v == null || !Number.isFinite(Number(v))) return null;
        const n = Number(v);
        return n > 1 ? n : n * 100;
    };
    const pieData = useMemo(() => {
        if (!crimeData) return null;
        const list = Object.values(crimeData);
        if (!stat) {
            // 未选中：Top 5 + Others 当前指标排名饼图
            const sorted = [...list].sort((a, b) => Number(b.value) - Number(a.value));
            if (sorted.length === 0) return null;
            const top5 = sorted.slice(0, 5);
            const othersSum = sorted.slice(5).reduce((a, d) => a + Number(d.value), 0);
            const values = [...top5.map((d) => Number(d.value)), othersSum].filter((v) => Number.isFinite(v));
            const labels = [...top5.map((d) => d.name || nameMap[d.id] || d.id), 'Others'];
            if (values.length === 0) return null;
            return [{
                values,
                labels,
                type: 'pie' as const,
                hole: 0.4,
                textinfo: 'label+percent' as const,
                textposition: 'inside' as const,
                hovertemplate: '<b>%{label}</b><br>Value: %{value}<br>Percent: %{percent}<extra></extra>',
            }];
        }
        const avg = (key: string) => {
            const vals = list.map((d: any) => Number(d[key])).filter((v) => Number.isFinite(v));
            return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
        };
        const s = { clearance_rate: stat.clearance_rate, gun_share: stat.gun_share, value: stat.value } as Record<string, unknown>;
        if (metric === 'suspects_male_share') {
            const v = toPct100(s.value);
            return v != null ? [createPieTrace(v, 'Male', 'Female', ['#1f77b4', '#e377c2'], 'Suspects')] : null;
        }
        if (metric === 'non_german_share') {
            const v = toPct100(s.value);
            return v != null ? [createPieTrace(v, 'Non-DE', 'German', ['#d62728', '#2ca02c'], 'Nationality')] : null;
        }
        if (metric === 'gun_share') {
            const raw = Number(s.gun_share);
            const v = raw > 1 ? raw : raw * 100;
            return Number.isFinite(v) ? [createPieTrace(v, 'Gun', 'Other', ['#d62728', '#7f7f7f'], 'Weapon Use')] : null;
        }
        const cleared = toPct100(s.clearance_rate);
        return cleared != null ? [createPieTrace(cleared, 'Solved', 'Unsolved', ['#2ca02c', '#d62728'], 'Clearance')] : null;
    }, [crimeData, metric, stat, nameMap]);
    return (
        <div className={clsx('absolute flex flex-col panel top-4 right-4 z-[50] group items-end justify-between gap-0.5 panel-hover-self rounded-sm', "py-1 px-2")}>
            {/* Button */}
            {/* <div> */}
            <PanelButton
                type="menu"
                hoverShadow={false}
                // svg={
                //     showDashBoard ? (<svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px"><path d="M480-528 296-344l-56-56 240-240 240 240-56 56-184-184Z" /></svg>) : <svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px"><path d="M480-344 240-584l56-56 184 184 184-184 56 56-240 240Z" /></svg>
                // }
                text={showDashBoard ? "Close Dashboard" : "Open Dashboard"}
                onClick={() => {
                    dispatch(setShowDashboard(!showDashBoard))
                }}
                ariaLabel={showDashBoard ? "Close Dashboard" : "Open Dashboard"}
            />


            {/* </div> */}
            <div className={clsx(showDashBoard ? "block" : "hidden", "flex flex-col justify-between items-stretch max-w-xl px-4")}>
                <div className="flex-1 overflow-hidden flex flex-col justify-between gap-2">
                    <div className="top-2 left-4 z-10 text-slate-700">
                        <div className="font-bold">{title}</div>
                    </div>
                    {plotData1.length > 0 ? (
                        <Plot
                            data={plotData1}
                            layout={{
                                autosize: true,
                                margin: { t: 4, r: 8, b: 32, l: 32 },
                                xaxis: {
                                    title: isRatePer100k ? 'Cases per 100k' : 'Percentage',
                                    automargin: true,
                                    ...(isRatePer100k ? {} : { tickformat: '.1%' }),
                                },
                                yaxis: {
                                    title: 'Relative proportion',
                                    automargin: true,
                                    tickformat: '0%',
                                    range: [0, 1.05],
                                },
                                font: { family: 'Inter, sans-serif' },
                                paper_bgcolor: 'rgba(0,0,0,0)',
                                plot_bgcolor: 'rgba(0,0,0,0)',
                                showlegend: true,
                                legend: { x: 1, y: 1, xanchor: 'right' },
                                annotations:
                                    selectedValueLabel != null && selectedAxisValue != null
                                        ? [{
                                            x: selectedAxisValue,
                                            y: 1.035,
                                            yref: 'y',
                                            text: selectedValueLabel,
                                            showarrow: false,
                                            xanchor: 'center',
                                            font: { size: 12, color: '#b91c1c' },
                                        }]
                                        : undefined,
                            }}
                            useResizeHandler={true}
                            style={{ width: "100%", height: "250px" }}
                            config={{ displayModeBar: false }}
                        />
                    ) : (
                        <div className="text-slate-500 text-sm py-4">Not enough data to plot distribution</div>
                    )}
                    {secondChart && secondChart.kind === 'top10' && (
                        <>
                            <div className="top-2 left-4 z-10 text-slate-700 font-bold">Top 10 regions</div>
                            <Plot
                                data={[secondChart.data]}
                                layout={{
                                    autosize: true,
                                    margin: { t: 4, r: 8, b: 32, l: 44 },
                                    xaxis: { automargin: true },
                                    yaxis: {
                                        automargin: true,
                                        ...(secondChart.yAxisPercent
                                            ? { title: 'Value (%)', tickformat: ',.0f', tickprefix: '%' }
                                            : { title: 'Cases per 100k' }),
                                    },
                                    font: { family: 'Inter, sans-serif' },
                                    paper_bgcolor: 'rgba(0,0,0,0)',
                                    plot_bgcolor: 'rgba(0,0,0,0)',
                                    showlegend: false,
                                }}
                                useResizeHandler={true}
                                style={{ width: '100%', height: 220 }}
                                config={{ displayModeBar: false }}
                            />
                            <div className="top-2 left-4 z-10 text-slate-700 font-bold">Details (all regions)</div>
                            <div className="flex gap-3 items-start pb-2">
                                <div className="text-xs text-slate-600 space-y-1 flex-1 min-w-0">
                                    {secondChart.aggregateDetails.cases_total != null && secondChart.aggregateDetails.cases_total > 0 && (
                                        <div>Cases total (sum): <span className="font-medium">{Number(secondChart.aggregateDetails.cases_total).toLocaleString(undefined, { maximumFractionDigits: 0 })}</span></div>
                                    )}
                                    {secondChart.aggregateDetails.cases_per_100k != null && (
                                        <div>Cases per 100k (avg): <span className="font-medium">{Number(secondChart.aggregateDetails.cases_per_100k).toLocaleString(undefined, { maximumFractionDigits: 1 })}</span></div>
                                    )}
                                    {secondChart.aggregateDetails.clearance_rate != null && (
                                        <div>Clearance rate (avg): <span className="font-medium">
                                            {(Number(secondChart.aggregateDetails.clearance_rate) > 1 ? Number(secondChart.aggregateDetails.clearance_rate) : Number(secondChart.aggregateDetails.clearance_rate) * 100).toFixed(1)}%
                                        </span></div>
                                    )}
                                    {secondChart.aggregateDetails.gun_share != null && (
                                        <div>Gun share (avg): <span className="font-medium">
                                            {(Number(secondChart.aggregateDetails.gun_share) > 1 ? Number(secondChart.aggregateDetails.gun_share) : Number(secondChart.aggregateDetails.gun_share) * 100).toFixed(2)}%
                                        </span></div>
                                    )}
                                </div>
                                {pieData && pieData.length > 0 && (
                                    <div className="shrink-0" style={{ width: 150, height: 150 }}>
                                        <Plot
                                            data={pieData}
                                            layout={{ margin: { t: 0, r: 0, b: 0, l: 0 }, showlegend: false, paper_bgcolor: 'rgba(0,0,0,0)', plot_bgcolor: 'rgba(0,0,0,0)' }}
                                            config={{ displayModeBar: false }}
                                            style={{ width: '90%', height: '90%' }}
                                            useResizeHandler={true}
                                        />
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                    {secondChart && secondChart.kind === 'region' && (
                        <>
                            <div className="top-2 left-4 z-10 text-slate-700"> <div className="font-bold">Cases total vs Cases per 100k</div></div>
                            {secondChart.scatterData ? (
                                <Plot
                                    data={[
                                        ...(secondChart.scatterData.other ? [secondChart.scatterData.other] : []),
                                        ...(secondChart.scatterData.selected ? [secondChart.scatterData.selected] : []),
                                    ]}
                                    layout={{
                                        autosize: true,
                                        margin: { t: 4, r: 8, b: 32, l: 44 },
                                        xaxis: { title: 'Cases total', automargin: true },
                                        yaxis: { title: 'Cases per 100k', automargin: true },
                                        font: { family: 'Inter, sans-serif' },
                                        paper_bgcolor: 'rgba(0,0,0,0)',
                                        plot_bgcolor: 'rgba(0,0,0,0)',
                                        showlegend: true,
                                        legend: { x: 1, y: 1, xanchor: 'right' },
                                    }}
                                    useResizeHandler={true}
                                    style={{ width: '100%', height: 220 }}
                                    config={{ displayModeBar: false }}
                                />
                            ) : (
                                <div className="text-slate-500 text-xs py-2">Not enough data for scatter</div>
                            )}
                            <div className="font-semibold text-slate-700 mt-2 text-bold">Details</div>
                            <div className="flex gap-3 items-start pb-2">
                                <div className="text-xs text-slate-600 space-y-1 flex-1 min-w-0">
                                    {secondChart.details.cases_total != null && (
                                        <div>Cases total: <span className="font-medium">{Number(secondChart.details.cases_total).toLocaleString()}</span></div>
                                    )}
                                    {secondChart.details.cases_per_100k != null && (
                                        <div>Cases per 100k: <span className="font-medium">{Number(secondChart.details.cases_per_100k).toLocaleString(undefined, { maximumFractionDigits: 1 })}</span></div>
                                    )}
                                    {secondChart.details.clearance_rate != null && (
                                        <div>Clearance rate: <span className="font-medium">
                                            {(Number(secondChart.details.clearance_rate) > 1 ? Number(secondChart.details.clearance_rate) : Number(secondChart.details.clearance_rate) * 100).toFixed(1)}%
                                        </span></div>
                                    )}
                                    {secondChart.details.gun_share != null && (
                                        <div>Gun share: <span className="font-medium">
                                            {(Number(secondChart.details.gun_share) > 1 ? Number(secondChart.details.gun_share) : Number(secondChart.details.gun_share) * 100).toFixed(2)}%
                                        </span></div>
                                    )}
                                </div>
                                {pieData && pieData.length > 0 && (
                                    <div className="shrink-0" style={{ width: 150, height: 150 }}>
                                        <Plot
                                            data={pieData}
                                            layout={{ margin: { t: 0, r: 0, b: 0, l: 0 }, showlegend: false, paper_bgcolor: 'rgba(0,0,0,0)', plot_bgcolor: 'rgba(0,0,0,0)' }}
                                            config={{ displayModeBar: false }}
                                            style={{ width: '90%', height: '90%' }}
                                            useResizeHandler={true}
                                        />
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                    <div className="border-t border-slate-200 mt-2 pt-2">
                        <div className="top-2 left-4 z-10 text-slate-700 font-bold">Scenarios</div>
                        <div className="flex flex-col gap-1.5 mt-1 max-h-48 overflow-y-auto">
                            <button
                                type="button"
                                onClick={() => {
                                    dispatch(setFilterValues({ level: 'kreis', year1: '2023', metric: 'cases_per_100k', mode: 'single', crime: 'All' }));
                                    dispatch(setCurrentFeatureId('01004'));
                                    dispatch(setViewState({ longitude: 9.9937, latitude: 54.0713, zoom: 8, pitch: 0, bearing: 0 }));
                                }}
                                className="text-left px-2 py-1.5 rounded hover:bg-blue-50 border border-transparent hover:border-blue-100 transition-colors text-sm group"
                            >
                                <div className="font-semibold text-slate-800 group-hover:text-blue-700">1. Neumünster - The Outlier</div>
                                <div className="text-xs text-slate-500">How policy impacts local crime stats</div>
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    dispatch(setFilterValues({ level: 'kreis', mode: 'compare', year1: '2023', year2: '2016', metric: 'cases_per_100k', crime: 'All' }));
                                    dispatch(setCurrentFeatureId(null));
                                    dispatch(setViewState({ longitude: 10.4515, latitude: 51.1657, zoom: 6, pitch: 0, bearing: 0 }));
                                }}
                                className="text-left px-2 py-1.5 rounded hover:bg-blue-50 border border-transparent hover:border-blue-100 transition-colors text-sm group"
                            >
                                <div className="font-semibold text-slate-800 group-hover:text-blue-700">2. East-West Persistence</div>
                                <div className="text-xs text-slate-500">The invisible border after 35 years</div>
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    dispatch(setFilterValues({ level: 'kreis', year1: '2023', metric: 'cases_per_100k', mode: 'single', crime: 'All' }));
                                    dispatch(setCurrentFeatureId('03103'));
                                    dispatch(setViewState({ longitude: 10.7930, latitude: 52.4227, zoom: 9, pitch: 0, bearing: 0 }));
                                }}
                                className="text-left px-2 py-1.5 rounded hover:bg-blue-50 border border-transparent hover:border-blue-100 transition-colors text-sm group"
                            >
                                <div className="font-semibold text-slate-800 group-hover:text-blue-700">3. Wolfsburg Paradox</div>
                                <div className="text-xs text-slate-500">Wealthy region with high crime rates</div>
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    dispatch(setFilterValues({ level: 'state', year1: '2023', metric: 'cases_per_100k', mode: 'single', crime: 'All' }));
                                    dispatch(setCurrentFeatureId(null));
                                    dispatch(setViewState({ longitude: 10.4515, latitude: 51.1657, zoom: 5.5, pitch: 0, bearing: 0 }));
                                }}
                                className="text-left px-2 py-1.5 rounded hover:bg-blue-50 border border-transparent hover:border-blue-100 transition-colors text-sm group"
                            >
                                <div className="font-semibold text-slate-800 group-hover:text-blue-700">4. Bavaria vs Berlin</div>
                                <div className="text-xs text-slate-500">Governance & culture impact</div>
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    dispatch(setFilterValues({ level: 'kreis', year1: '2023', metric: 'gun_share', mode: 'single', crime: 'All' }));
                                    dispatch(setCurrentFeatureId(null));
                                    dispatch(setViewState({ longitude: 10.4515, latitude: 51.1657, zoom: 6, pitch: 0, bearing: 0 }));
                                }}
                                className="text-left px-2 py-1.5 rounded hover:bg-blue-50 border border-transparent hover:border-blue-100 transition-colors text-sm group"
                            >
                                <div className="font-semibold text-slate-800 group-hover:text-blue-700">5. The Rural Gun Belt</div>
                                <div className="text-xs text-slate-500">Firearm distribution analysis</div>
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    dispatch(setFilterValues({ level: 'state', mode: 'compare', year1: '2020', year2: '2019', metric: 'cases_per_100k', crime: '899000' }));
                                    dispatch(setCurrentFeatureId(null));
                                    dispatch(setViewState({ longitude: 10.4515, latitude: 51.1657, zoom: 5.5, pitch: 0, bearing: 0 }));
                                }}
                                className="text-left px-2 py-1.5 rounded hover:bg-blue-50 border border-transparent hover:border-blue-100 transition-colors text-sm group"
                            >
                                <div className="font-semibold text-slate-800 group-hover:text-blue-700">6. COVID Crime Collapse</div>
                                <div className="text-xs text-slate-500">How lockdowns reshaped crime across states</div>
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    dispatch(setFilterValues({ level: 'kreis', mode: 'compare', year1: '2016', year2: '2014', metric: 'cases_per_100k', crime: '725000' }));
                                    dispatch(setCurrentFeatureId(null));
                                    dispatch(setViewState({ longitude: 10.4515, latitude: 51.1657, zoom: 5.5, pitch: 0, bearing: 0 }));
                                }}
                                className="text-left px-2 py-1.5 rounded hover:bg-blue-50 border border-transparent hover:border-blue-100 transition-colors text-sm group"
                            >
                                <div className="font-semibold text-slate-800 group-hover:text-blue-700">7. The Refugee Crisis Effect</div>
                                <div className="text-xs text-slate-500">Immigration offences before & after 2015</div>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>

    )
}
