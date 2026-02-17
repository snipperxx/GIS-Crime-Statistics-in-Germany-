import { useAppDispatch, useAppSelector } from '@/app/hooks'
import React, { useMemo } from 'react'
import { selectCurrentFeatureId, selectDashboardState, setShowDashboard } from '../utils/session';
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

    // 横轴统一为比例（0–1）以便用百分比显示
    // gun_share 在 DB 里是“小数百分比”(0.25 = 0.25%)，与 tooltip 的 value_n 一致
    const isRatePer100k = metric === 'cases_per_100k';
    const isGunShare = metric === 'gun_share';
    const toAxisValue = (v: number) => {
        if (isRatePer100k) return v / 100000;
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
        if (isGunShare) return `${Number(stat.value).toFixed(2)}%`; // 0.25 -> "0.25%"，与 tooltip 一致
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
            xHoverFormat: '.1%',
        });
    }, [crimeData, selectedFeature, metric]);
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
                <div className="flex-1 overflow-hidden flex flex-col justify-between gap-8">
                    <div className="top-2 left-4 z-10 text-slate-700">
                        <div className="font-bold">{title}</div>
                    </div>
                    {plotData1.length > 0 ? (
                        <Plot
                            data={plotData1}
                            layout={{
                                autosize: true,
                                margin: { t: 8, r: 8, b: 32, l: 32 },
                                xaxis: {
                                    title: 'Percentage',
                                    automargin: true,
                                    tickformat: '.1%',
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
                </div>
            </div>
        </div>

    )
}
