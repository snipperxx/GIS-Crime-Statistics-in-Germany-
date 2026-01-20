import { useCallback, useMemo, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import clsx from "clsx";
import Select from "../comps/Select";
import { defaultMetricsValues } from "../utils/constants";
import { selectPaletteRange } from "../utils/utilsSlice";
import {
    selectFilterValues,
    selectSideBySideYears,
    selectSyncMaps,
    selectComparisonMode,
    selectComparisonYear,
    selectComparisonMetrics,
    setFilterValues,
    setSideBySideCount,
    setSideBySideEnabled,
    setSideBySideYears,
    setSyncMaps,
    setComparisonMode,
    setComparisonYear,
    toggleComparisonMetric,
    ComparisonMode,
    ComparisonMetric,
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

// Draggable Year Chip for the available years pool
const DraggableYearChip = ({
    year,
    onDragStart,
    isDisabled,
}: {
    year: number;
    onDragStart: (e: React.DragEvent, year: number) => void;
    isDisabled: boolean;
}) => (
    <div
        draggable={!isDisabled}
        onDragStart={(e) => onDragStart(e, year)}
        className={clsx(
            "px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 cursor-grab active:cursor-grabbing select-none",
            isDisabled
                ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                : "bg-white text-slate-700 border border-slate-200 hover:border-blue-400 hover:bg-blue-50 shadow-sm"
        )}
    >
        {year}
    </div>
);

// Ordered Year Chip in the selection container
const OrderedYearChip = ({
    year,
    index,
    onRemove,
    onDragStart,
    onDragOver,
    onDrop,
    canRemove,
}: {
    year: number;
    index: number;
    onRemove: () => void;
    onDragStart: (e: React.DragEvent, index: number) => void;
    onDragOver: (e: React.DragEvent) => void;
    onDrop: (e: React.DragEvent, targetIndex: number) => void;
    canRemove: boolean;
}) => (
    <div
        draggable
        onDragStart={(e) => onDragStart(e, index)}
        onDragOver={onDragOver}
        onDrop={(e) => onDrop(e, index)}
        className="flex items-center gap-1 px-3 py-2 rounded-lg bg-gradient-to-r from-blue-500 to-blue-600 text-white font-medium shadow-md cursor-grab active:cursor-grabbing select-none group"
    >
        <span className="w-5 h-5 flex items-center justify-center bg-white/20 rounded-full text-xs font-bold">
            {index + 1}
        </span>
        <span className="text-sm">{year}</span>
        {canRemove && (
            <button
                onClick={(e) => { e.stopPropagation(); onRemove(); }}
                className="w-4 h-4 flex items-center justify-center bg-white/20 hover:bg-red-500 rounded-full text-xs opacity-0 group-hover:opacity-100 transition-opacity ml-1"
            >
                ×
            </button>
        )}
    </div>
);

// Metric toggle button component
const MetricToggle = ({
    label,
    icon,
    isSelected,
    onClick,
    disabled,
}: {
    label: string;
    icon: string;
    isSelected: boolean;
    onClick: () => void;
    disabled?: boolean;
}) => (
    <button
        onClick={onClick}
        disabled={disabled}
        className={clsx(
            "flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 border-2",
            isSelected
                ? "bg-gradient-to-r from-blue-500 to-blue-600 text-white border-blue-600 shadow-lg shadow-blue-200/50"
                : "bg-white text-slate-600 border-slate-200 hover:border-blue-300 hover:bg-blue-50",
            disabled && "opacity-50 cursor-not-allowed"
        )}
    >
        <span className="text-lg">{icon}</span>
        <span>{label}</span>
    </button>
);

const SideBySideControlPanel = ({ isLoading = false }: SideBySideControlPanelProps) => {
    const dispatch = useAppDispatch();
    const filterValues = useAppSelector(selectFilterValues);
    const sideBySideYears = useAppSelector(selectSideBySideYears);
    const syncMaps = useAppSelector(selectSyncMaps);
    const paletteRange = useAppSelector(selectPaletteRange);
    const comparisonMode = useAppSelector(selectComparisonMode);
    const comparisonYear = useAppSelector(selectComparisonYear);
    const comparisonMetrics = useAppSelector(selectComparisonMetrics);

    // State for drag and drop
    const [draggedFromPool, setDraggedFromPool] = useState<number | null>(null);
    const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

    const handleFilterChange = useCallback((key: string, value: string) => {
        dispatch(setFilterValues({ [key]: value }));
    }, [dispatch]);

    const handleSyncToggle = useCallback(() => {
        dispatch(setSyncMaps(!syncMaps));
    }, [dispatch, syncMaps]);

    const handleBackClick = useCallback(() => {
        dispatch(setSideBySideEnabled(false));
    }, [dispatch]);

<<<<<<< HEAD
    const getMetricName = (id: string) => defaultMetricsValues[id];
=======
    const handleModeChange = useCallback((mode: ComparisonMode) => {
        dispatch(setComparisonMode(mode));
    }, [dispatch]);

    // Drag from pool handlers
    const handlePoolDragStart = useCallback((e: React.DragEvent, year: number) => {
        setDraggedFromPool(year);
        e.dataTransfer.effectAllowed = 'copy';
    }, []);

    // Drag within selection handlers
    const handleSelectionDragStart = useCallback((e: React.DragEvent, index: number) => {
        setDraggedIndex(index);
        e.dataTransfer.effectAllowed = 'move';
    }, []);

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = draggedFromPool !== null ? 'copy' : 'move';
    }, [draggedFromPool]);

    // Drop into selection container
    const handleDropIntoContainer = useCallback((e: React.DragEvent) => {
        e.preventDefault();

        if (draggedFromPool !== null && !sideBySideYears.includes(draggedFromPool)) {
            if (sideBySideYears.length < 5) {
                const newYears = [...sideBySideYears, draggedFromPool];
                dispatch(setSideBySideYears(newYears));
                dispatch(setSideBySideCount(newYears.length));
            }
        }

        setDraggedFromPool(null);
        setDraggedIndex(null);
    }, [dispatch, draggedFromPool, sideBySideYears]);

    // Reorder within selection
    const handleDropOnItem = useCallback((e: React.DragEvent, targetIndex: number) => {
        e.preventDefault();
        e.stopPropagation();

        if (draggedIndex !== null && draggedIndex !== targetIndex) {
            const newYears = [...sideBySideYears];
            const [removed] = newYears.splice(draggedIndex, 1);
            newYears.splice(targetIndex, 0, removed);
            dispatch(setSideBySideYears(newYears));
        } else if (draggedFromPool !== null && !sideBySideYears.includes(draggedFromPool)) {
            if (sideBySideYears.length < 5) {
                const newYears = [...sideBySideYears];
                newYears.splice(targetIndex, 0, draggedFromPool);
                dispatch(setSideBySideYears(newYears));
                dispatch(setSideBySideCount(newYears.length));
            }
        }

        setDraggedFromPool(null);
        setDraggedIndex(null);
    }, [dispatch, draggedIndex, draggedFromPool, sideBySideYears]);

    const handleRemoveYear = useCallback((year: number) => {
        if (sideBySideYears.length > 2) {
            const newYears = sideBySideYears.filter(y => y !== year);
            dispatch(setSideBySideYears(newYears));
            dispatch(setSideBySideCount(newYears.length));
        }
    }, [dispatch, sideBySideYears]);

    const handleSortOldestToNewest = useCallback(() => {
        const sortedYears = [...sideBySideYears].sort((a, b) => a - b);
        dispatch(setSideBySideYears(sortedYears));
    }, [dispatch, sideBySideYears]);

    const handleSortNewestToOldest = useCallback(() => {
        const sortedYears = [...sideBySideYears].sort((a, b) => b - a);
        dispatch(setSideBySideYears(sortedYears));
    }, [dispatch, sideBySideYears]);

    const handleComparisonYearChange = useCallback((year: number) => {
        dispatch(setComparisonYear(year));
    }, [dispatch]);

    const handleMetricToggle = useCallback((metric: ComparisonMetric) => {
        dispatch(toggleComparisonMetric(metric));
    }, [dispatch]);

    const getMetricName = (id: string) => {
        const metric = defaultMetrics.find(it => it.value === id);
        return metric ? metric.label : '';
    };
>>>>>>> 24e91f9842dd46a697bfae916e6009ed61d2b58b

    // Years available to drag (not yet selected)
    const availableToSelect = useMemo(() =>
        availableYears.filter(y => !sideBySideYears.includes(y)).reverse(),
        [sideBySideYears]);

    // Years grouped by rows for metrics mode
    const yearRows = useMemo(() => {
        const years = [...availableYears].reverse();
        return [years.slice(0, 5), years.slice(5, 10)];
    }, []);

    return (
        <div className="flex flex-col h-full w-[340px] bg-white/95 backdrop-blur-sm border-r border-slate-200 shadow-lg overflow-y-auto">
            {/* Header */}
            <div className="px-5 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-white">
                <div className="flex items-center justify-between mb-2">
                    <h2 className="text-sm font-bold text-slate-800">Germany Crime Analysis</h2>
                    <button
                        onClick={handleBackClick}
                        className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 font-medium px-2 py-1 rounded hover:bg-blue-50 transition-colors"
                    >
                        <span>←</span>
                        <span>Back</span>
                    </button>
                </div>
                <p className="text-[10px] text-slate-500 font-medium">Side-by-Side Comparison View</p>
            </div>

            {/* Main Controls */}
            <div className="flex-1 px-5 py-4 space-y-5">
                {/* Comparison Mode Toggle */}
                <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-700">Comparison Mode</label>
                    <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                        <button
                            onClick={() => handleModeChange("years")}
                            className={clsx(
                                "py-2.5 px-3 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center justify-center gap-2",
                                comparisonMode === "years"
                                    ? "bg-white shadow-md text-blue-600"
                                    : "text-slate-500 hover:text-slate-700"
                            )}
                        >
                            <span>📅</span>
                            <span>Years</span>
                        </button>
                        <button
                            onClick={() => handleModeChange("metrics")}
                            className={clsx(
                                "py-2.5 px-3 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center justify-center gap-2",
                                comparisonMode === "metrics"
                                    ? "bg-white shadow-md text-blue-600"
                                    : "text-slate-500 hover:text-slate-700"
                            )}
                        >
                            <span>📊</span>
                            <span>Metrics</span>
                        </button>
                    </div>
                </div>

                {/* Level Selection */}
                <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-700">Map Level</label>
                    <div className="flex rounded-xl bg-slate-100 p-1">
                        {levels.map((level) => (
                            <button
                                key={level.value}
                                onClick={() => handleFilterChange("level", level.value as string)}
                                className={clsx(
                                    "flex-1 rounded-lg py-2 text-sm font-semibold transition-all duration-200",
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

                {/* Crime Type Selection (always visible) */}
                <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-700">Crime Type</label>
                    <Select
                        defaultValue={filterValues.crime as string || 'All'}
                        option={[{ value: "All", label: "All Crimes" }]}
                        onSelect={(val: string) => handleFilterChange("crime", val)}
                    />
                </div>

                {/* Divider */}
                <div className="border-t border-slate-200 pt-4">
                    {comparisonMode === "years" ? (
                        <>
                            {/* YEARS MODE */}
                            <h3 className="text-xs font-bold text-slate-700 mb-3 flex items-center gap-2">
                                <span>📅</span>
                                <span>Compare Years</span>
                            </h3>

                            {/* Metric Selection for Years Mode */}
                            <div className="space-y-2 mb-4">
                                <label className="text-xs font-semibold text-slate-600">Color By (Metric)</label>
                                <Select
                                    defaultValue={filterValues.metric as string || ''}
                                    option={defaultMetrics}
                                    onSelect={(val: string) => handleFilterChange("metric", val)}
                                />
                            </div>

                            {/* Year Selection Container (Drop Zone) */}
                            <div className="space-y-2 mb-4">
                                <div className="flex items-center justify-between">
                                    <label className="text-xs font-semibold text-slate-600">
                                        Selected Years ({sideBySideYears.length}/5)
                                    </label>
                                    <div className="flex gap-1">
                                        <button
                                            onClick={handleSortOldestToNewest}
                                            className="text-[10px] px-2 py-1 bg-slate-100 hover:bg-slate-200 rounded text-slate-600 font-medium transition-colors"
                                            title="Sort oldest to newest"
                                        >
                                            Old→New
                                        </button>
                                        <button
                                            onClick={handleSortNewestToOldest}
                                            className="text-[10px] px-2 py-1 bg-slate-100 hover:bg-slate-200 rounded text-slate-600 font-medium transition-colors"
                                            title="Sort newest to oldest"
                                        >
                                            New→Old
                                        </button>
                                    </div>
                                </div>

                                {/* Drop Container */}
                                <div
                                    onDragOver={handleDragOver}
                                    onDrop={handleDropIntoContainer}
                                    className={clsx(
                                        "min-h-[80px] p-3 border-2 border-dashed rounded-xl transition-all duration-200",
                                        draggedFromPool !== null
                                            ? "border-blue-400 bg-blue-50"
                                            : "border-slate-200 bg-slate-50"
                                    )}
                                >
                                    {sideBySideYears.length === 0 ? (
                                        <p className="text-xs text-slate-400 text-center py-4">
                                            Drag years here to compare
                                        </p>
                                    ) : (
                                        <div className="flex flex-wrap gap-2">
                                            {sideBySideYears.map((year, index) => (
                                                <OrderedYearChip
                                                    key={year}
                                                    year={year}
                                                    index={index}
                                                    onRemove={() => handleRemoveYear(year)}
                                                    onDragStart={handleSelectionDragStart}
                                                    onDragOver={handleDragOver}
                                                    onDrop={handleDropOnItem}
                                                    canRemove={sideBySideYears.length > 2}
                                                />
                                            ))}
                                        </div>
                                    )}
                                </div>
                                <p className="text-[10px] text-slate-400">
                                    Drag years to reorder • Min 2, Max 5
                                </p>
                            </div>

                            {/* Available Years Pool */}
                            <div className="space-y-2">
                                <label className="text-xs font-semibold text-slate-600">Available Years</label>
                                <div className="flex flex-wrap gap-2 p-3 bg-white border border-slate-200 rounded-xl">
                                    {availableToSelect.length === 0 ? (
                                        <p className="text-xs text-slate-400">All years selected</p>
                                    ) : (
                                        availableToSelect.map((year) => (
                                            <DraggableYearChip
                                                key={year}
                                                year={year}
                                                onDragStart={handlePoolDragStart}
                                                isDisabled={sideBySideYears.length >= 5}
                                            />
                                        ))
                                    )}
                                </div>
                            </div>
                        </>
                    ) : (
                        <>
                            {/* METRICS MODE */}
                            <h3 className="text-xs font-bold text-slate-700 mb-3 flex items-center gap-2">
                                <span>📊</span>
                                <span>Compare Different Metrics</span>
                            </h3>

                            {/* Year Selection for Metrics Mode */}
                            <div className="space-y-2 mb-4">
                                <label className="text-xs font-semibold text-slate-600">Select Year</label>
                                <div className="space-y-2">
                                    {yearRows.map((row, rowIndex) => (
                                        <div key={rowIndex} className="flex gap-1.5 justify-center">
                                            {row.map((year) => (
                                                <button
                                                    key={year}
                                                    onClick={() => handleComparisonYearChange(year)}
                                                    className={clsx(
                                                        "px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 border-2",
                                                        comparisonYear === year
                                                            ? "bg-blue-600 text-white border-blue-600 shadow-md"
                                                            : "bg-white text-slate-600 border-slate-200 hover:border-blue-300"
                                                    )}
                                                >
                                                    {year}
                                                </button>
                                            ))}
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Metrics Selection */}
                            <div className="space-y-2 mb-4">
                                <label className="text-xs font-semibold text-slate-600">
                                    Select Metrics (2-3)
                                    <span className="ml-2 text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full text-[10px] font-bold">
                                        {comparisonMetrics.length} selected
                                    </span>
                                </label>
                                <div className="space-y-2">
                                    <MetricToggle
                                        label="Crime Rate"
                                        icon="🔴"
                                        isSelected={comparisonMetrics.includes("crime")}
                                        onClick={() => handleMetricToggle("crime")}
                                        disabled={comparisonMetrics.length === 2 && comparisonMetrics.includes("crime")}
                                    />
                                    <MetricToggle
                                        label="GDP"
                                        icon="💰"
                                        isSelected={comparisonMetrics.includes("gdp")}
                                        onClick={() => handleMetricToggle("gdp")}
                                        disabled={comparisonMetrics.length === 2 && comparisonMetrics.includes("gdp")}
                                    />
                                    <MetricToggle
                                        label="Population"
                                        icon="👥"
                                        isSelected={comparisonMetrics.includes("population")}
                                        onClick={() => handleMetricToggle("population")}
                                        disabled={comparisonMetrics.length === 2 && comparisonMetrics.includes("population")}
                                    />
                                </div>
                            </div>

                            {/* Selected Metrics Preview */}
                            <div className="bg-slate-50 rounded-lg p-3 mb-4">
                                <p className="text-[10px] font-semibold text-slate-600 mb-2">
                                    Comparing for year {comparisonYear}:
                                </p>
                                <div className="flex gap-2 flex-wrap">
                                    {comparisonMetrics.map((metric) => (
                                        <span key={metric} className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs font-bold capitalize">
                                            {metric === "crime" ? "🔴 Crime Rate" : metric === "gdp" ? "💰 GDP" : "👥 Population"}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </>
                    )}

                    {/* Sync Maps Toggle */}
                    <div className="flex items-center justify-between pt-4 border-t border-slate-100">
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

            {/* Legend at bottom - only show in years mode */}
            {comparisonMode === "years" && filterValues.metric && (
                <div className="px-5 py-3 border-t border-slate-200 mt-auto bg-gradient-to-r from-slate-50 to-white">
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
