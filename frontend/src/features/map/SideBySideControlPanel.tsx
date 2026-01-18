import { useCallback } from "react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import clsx from "clsx";
import Select from "../comps/Select";
import { defaultMetrics } from "../utils/constants";
import { selectPaletteRange } from "../utils/utilsSlice";
import {
    selectFilterValues,
    selectSideBySideCount,
    selectSideBySideYears,
    selectSyncMaps,
    setFilterValues,
    setSideBySideCount,
    setSideBySideEnabled,
    updateSideBySideYear,
    setSyncMaps,
} from "./mapSlice";
import { Option } from "@/types";

const availableYears = Array.from({ length: 10 }, (_, i) => 2015 + i);
const levels: Option[] = [
    { value: "state", label: "States" },
    { value: "kreis", label: "Kreis" },
];

interface SideBySideControlPanelProps {
    isLoading?: boolean;
}

const SideBySideControlPanel = ({ isLoading = false }: SideBySideControlPanelProps) => {
    const dispatch = useAppDispatch();
    const filterValues = useAppSelector(selectFilterValues);
    const sideBySideCount = useAppSelector(selectSideBySideCount);
    const sideBySideYears = useAppSelector(selectSideBySideYears);
    const syncMaps = useAppSelector(selectSyncMaps);
    const paletteRange = useAppSelector(selectPaletteRange);

    const handleFilterChange = useCallback((key: string, value: string) => {
        dispatch(setFilterValues({ [key]: value }));
    }, [dispatch]);

    const handleCountChange = useCallback((count: number) => {
        dispatch(setSideBySideCount(count));
    }, [dispatch]);

    const handleYearChange = useCallback((index: number, year: number) => {
        dispatch(updateSideBySideYear({ index, year }));
    }, [dispatch]);

    const handleSyncToggle = useCallback(() => {
        dispatch(setSyncMaps(!syncMaps));
    }, [dispatch, syncMaps]);

    const handleBackClick = useCallback(() => {
        dispatch(setSideBySideEnabled(false));
    }, [dispatch]);

    const getMetricName = (id: string) => {
        const metric = defaultMetrics.find(it => it.value === id);
        return metric ? metric.label : '';
    };

    return (
        <div className="flex flex-col h-full w-[320px] bg-white/95 backdrop-blur-sm border-r border-slate-200 shadow-lg overflow-y-auto">
            {/* Header */}
            <div className="px-5 py-4 border-b border-slate-200">
                <div className="flex items-center justify-between mb-2">
                    <h2 className="text-sm font-bold text-slate-800">Germany Crime Analysis</h2>
                    <button
                        onClick={handleBackClick}
                        className="text-xs text-blue-600 hover:text-blue-800 font-medium px-2 py-1 rounded hover:bg-blue-50 transition-colors"
                    >
                        Back
                    </button>
                </div>
                <p className="text-[10px] text-slate-500 font-medium">Side-by-Side Comparison View</p>
            </div>

            {/* Main Controls */}
            <div className="flex-1 px-5 py-4 space-y-4">
                {/* Level Selection */}
                <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-600">Map Level</label>
                    <div className="flex rounded-lg bg-slate-100 p-1">
                        {levels.map((level) => (
                            <button
                                key={level.value}
                                onClick={() => handleFilterChange("level", level.value as string)}
                                className={clsx(
                                    "flex-1 rounded-md py-1.5 text-sm font-medium transition-all duration-200",
                                    filterValues.level === level.value
                                        ? "bg-white shadow-sm text-blue-600"
                                        : "text-slate-500 hover:text-slate-700"
                                )}
                            >
                                {level.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Metric Selection */}
                <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-600">Color By (Metric)</label>
                    <Select
                        defaultValue={filterValues.metric as string || ''}
                        option={defaultMetrics}
                        onSelect={(val: string) => handleFilterChange("metric", val)}
                    />
                </div>

                {/* Crime Type Selection */}
                <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-600">Crime Type</label>
                    <Select
                        defaultValue={filterValues.crime as string || 'All'}
                        option={[{ value: "All", label: "All Crimes" }]}
                        onSelect={(val: string) => handleFilterChange("crime", val)}
                    />
                </div>

                {/* Divider */}
                <div className="border-t border-slate-200 pt-4">
                    <h3 className="text-xs font-bold text-slate-700 mb-3">Comparison Settings</h3>

                    {/* Number of Views */}
                    <div className="space-y-1.5 mb-4">
                        <label className="text-xs font-semibold text-slate-600">Number of Maps</label>
                        <div className="flex rounded-lg bg-slate-100 p-1">
                            {[2, 3, 4, 5].map((count) => (
                                <button
                                    key={count}
                                    onClick={() => handleCountChange(count)}
                                    className={clsx(
                                        "flex-1 rounded-md py-1.5 text-sm font-medium transition-all duration-200",
                                        sideBySideCount === count
                                            ? "bg-white shadow-sm text-blue-600"
                                            : "text-slate-500 hover:text-slate-700"
                                    )}
                                >
                                    {count}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Year Selection for each view */}
                    <div className="space-y-2">
                        <label className="text-xs font-semibold text-slate-600">Years to Compare</label>
                        <div className="space-y-2">
                            {sideBySideYears.slice(0, sideBySideCount).map((year: number, index: number) => (
                                <div key={index} className="flex items-center gap-3">
                                    <span className="text-xs text-slate-500 font-medium min-w-[60px]">
                                        Map {index + 1}
                                    </span>
                                    <select
                                        value={year}
                                        onChange={(e) => handleYearChange(index, Number(e.target.value))}
                                        className="flex-1 rounded-md border border-slate-200 bg-white py-1.5 px-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    >
                                        {availableYears.map((y) => (
                                            <option key={y} value={y}>
                                                {y}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Sync Maps Toggle */}
                    <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-100">
                        <div className="flex flex-col">
                            <label className="text-xs font-semibold text-slate-600">Sync Map View</label>
                            <span className="text-[10px] text-slate-400">Move all maps together</span>
                        </div>
                        <button
                            onClick={handleSyncToggle}
                            className={clsx(
                                "relative w-12 h-6 rounded-full transition-all duration-300",
                                syncMaps
                                    ? "bg-gradient-to-r from-green-500 to-green-600"
                                    : "bg-slate-300"
                            )}
                        >
                            <div
                                className={clsx(
                                    "absolute w-5 h-5 bg-white rounded-full shadow-md transition-all duration-300 top-0.5",
                                    syncMaps ? "left-6" : "left-0.5"
                                )}
                            />
                        </button>
                    </div>
                </div>
            </div>

            {/* Legend at bottom */}
            {filterValues.metric && (
                <div className="px-5 py-3 border-t border-slate-200 mt-auto">
                    <div className="text-xs font-bold text-slate-700 mb-1">
                        {getMetricName(filterValues.metric as string)}
                    </div>
                    <div
                        className="h-2 w-full rounded-full"
                        style={{
                            backgroundImage: `linear-gradient(to right, ${paletteRange.min}, ${paletteRange.via !== '' ? `${paletteRange.via},` : ''}${paletteRange.max})`
                        }}
                    />
                    <div className="flex justify-between text-[10px] text-slate-500 mt-0.5">
                        <span>Low</span>
                        <span>High</span>
                    </div>
                </div>
            )}

            {/* Loading indicator */}
            {isLoading && (
                <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2">
                    <div className="flex items-center gap-2 text-xs text-blue-600 bg-white px-3 py-1.5 rounded-lg shadow-sm border border-blue-100">
                        <div className="animate-spin h-3 w-3 border-2 border-blue-600 rounded-full border-t-transparent"></div>
                        Loading...
                    </div>
                </div>
            )}
        </div>
    );
};

export default SideBySideControlPanel;
