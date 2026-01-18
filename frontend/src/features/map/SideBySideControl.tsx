import { useCallback } from "react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import {
    selectSideBySideEnabled,
    selectSideBySideCount,
    selectSideBySideYears,
    selectSyncMaps,
    setSideBySideEnabled,
    setSideBySideCount,
    updateSideBySideYear,
    setSyncMaps,
} from "./mapSlice";

const availableYears = Array.from({ length: 10 }, (_, i) => 2024 - i);

const SideBySideControl = () => {
    const dispatch = useAppDispatch();
    const sideBySideEnabled = useAppSelector(selectSideBySideEnabled);
    const sideBySideCount = useAppSelector(selectSideBySideCount);
    const sideBySideYears = useAppSelector(selectSideBySideYears);
    const syncMaps = useAppSelector(selectSyncMaps);

    const handleToggle = useCallback(() => {
        dispatch(setSideBySideEnabled(!sideBySideEnabled));
    }, [dispatch, sideBySideEnabled]);

    const handleCountChange = useCallback((count: number) => {
        dispatch(setSideBySideCount(count));
    }, [dispatch]);

    const handleYearChange = useCallback((index: number, year: number) => {
        dispatch(updateSideBySideYear({ index, year }));
    }, [dispatch]);

    const handleSyncToggle = useCallback(() => {
        dispatch(setSyncMaps(!syncMaps));
    }, [dispatch, syncMaps]);

    return (
        <div className="flex flex-col gap-3 pt-3 mt-3 border-t border-slate-200">
            {/* Side by Side Toggle */}
            <div className="flex items-center justify-between">
                <label className="text-sm font-semibold text-slate-700">Side by Side</label>
                <button
                    onClick={handleToggle}
                    className={`relative w-12 h-6 rounded-full transition-all duration-300 ${sideBySideEnabled
                        ? 'bg-gradient-to-r from-blue-500 to-blue-600'
                        : 'bg-slate-300'
                        }`}
                >
                    <div
                        className={`absolute w-5 h-5 bg-white rounded-full shadow-md transition-all duration-300 ${sideBySideEnabled ? 'left-6' : 'left-0.5'
                            } top-0.5`}
                    />
                </button>
            </div>

            {/* Side by Side Options (only show when enabled) */}
            {sideBySideEnabled && (
                <>
                    {/* Number of Views */}
                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-slate-600">Number of Views</label>
                        <div className="flex rounded-lg bg-slate-100 p-1">
                            {[2, 3, 4, 5].map((count) => (
                                <button
                                    key={count}
                                    onClick={() => handleCountChange(count)}
                                    className={`flex-1 rounded-md py-1.5 text-sm font-medium transition-all duration-200 ${sideBySideCount === count
                                        ? 'bg-white shadow-sm text-blue-600'
                                        : 'text-slate-500 hover:text-slate-700'
                                        }`}
                                >
                                    {count}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Year Selection for each view */}
                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-slate-600">Years to Compare</label>
                        <div className="grid grid-cols-2 gap-2">
                            {sideBySideYears.slice(0, sideBySideCount).map((year, index) => (
                                <div key={index} className="flex items-center gap-2">
                                    <span className="text-xs text-slate-400 font-medium min-w-[40px]">
                                        View {index + 1}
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
                    <div className="flex items-center justify-between pt-2">
                        <div className="flex flex-col">
                            <label className="text-xs font-semibold text-slate-600">Sync Map View</label>
                            <span className="text-[10px] text-slate-400">Move all maps together</span>
                        </div>
                        <button
                            onClick={handleSyncToggle}
                            className={`relative w-10 h-5 rounded-full transition-all duration-300 ${syncMaps
                                ? 'bg-gradient-to-r from-green-500 to-green-600'
                                : 'bg-slate-300'
                                }`}
                        >
                            <div
                                className={`absolute w-4 h-4 bg-white rounded-full shadow-sm transition-all duration-300 ${syncMaps ? 'left-5' : 'left-0.5'
                                    } top-0.5`}
                            />
                        </button>
                    </div>
                </>
            )}
        </div>
    );
};

export default SideBySideControl;
