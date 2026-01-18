import { useEffect, useCallback, useRef } from "react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import {
    selectIsPlaying,
    selectAnimationSpeed,
    setIsPlaying,
    setAnimationSpeed,
    setFilterValues,
    selectFilterValues,
} from "./mapSlice";

interface TimelinePanelProps {
    years?: number[];
}

const TimelinePanel = ({ years = Array.from({ length: 10 }, (_, i) => 2015 + i) }: TimelinePanelProps) => {
    const dispatch = useAppDispatch();
    const isPlaying = useAppSelector(selectIsPlaying);
    const animationSpeed = useAppSelector(selectAnimationSpeed);
    const filterValues = useAppSelector(selectFilterValues);
    const currentYear = Number(filterValues.year1) || 2023;
    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

    // Animation effect
    useEffect(() => {
        if (isPlaying) {
            intervalRef.current = setInterval(() => {
                // Get current year index
                const currentIndex = years.indexOf(currentYear);
                // Calculate next year
                const nextIndex = currentIndex >= years.length - 1 ? 0 : currentIndex + 1;
                const nextYear = years[nextIndex];
                dispatch(setFilterValues({ year1: String(nextYear) }));
            }, animationSpeed);
        } else {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
                intervalRef.current = null;
            }
        }

        return () => {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
                intervalRef.current = null;
            }
        };
    }, [isPlaying, animationSpeed, currentYear, years, dispatch]);

    const handlePlayPause = useCallback(() => {
        dispatch(setIsPlaying(!isPlaying));
    }, [dispatch, isPlaying]);

    const handleYearClick = useCallback((year: number) => {
        if (!isPlaying) {
            dispatch(setFilterValues({ year1: String(year) }));
        }
    }, [dispatch, isPlaying]);

    const handleSpeedChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
        dispatch(setAnimationSpeed(Number(e.target.value)));
    }, [dispatch]);

    // Calculate progress for timeline bar
    const currentIndex = years.indexOf(currentYear);
    const progress = currentIndex >= 0 ? (currentIndex / (years.length - 1)) * 100 : 0;

    return (
        <div className="min-w-[600px] rounded-xl border border-slate-200 bg-white/95 px-5 py-3 shadow-lg backdrop-blur">
            <div className="flex items-center gap-4">
                {/* Play/Pause Button */}
                <button
                    onClick={handlePlayPause}
                    className={`flex items-center justify-center w-10 h-10 rounded-xl transition-all duration-200 ${isPlaying
                        ? 'bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white shadow-md shadow-red-200'
                        : 'bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white shadow-md shadow-blue-200'
                        }`}
                    title={isPlaying ? 'Pause' : 'Play'}
                >
                    {isPlaying ? (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                    ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                        </svg>
                    )}
                </button>

                {/* Timeline with Progress Bar */}
                <div className="flex-1 flex flex-col gap-1">
                    {/* Progress bar */}
                    <div className="relative h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                        <div
                            className="absolute h-full bg-gradient-to-r from-blue-500 to-blue-600 rounded-full transition-all duration-300"
                            style={{ width: `${progress}%` }}
                        />
                        {/* Tick marks */}
                        <div className="absolute inset-0 flex justify-between px-0.5">
                            {years.map((y, i) => (
                                <div
                                    key={y}
                                    className={`w-0.5 h-full ${i <= currentIndex ? 'bg-blue-700' : 'bg-slate-300'
                                        }`}
                                    style={{ opacity: 0.5 }}
                                />
                            ))}
                        </div>
                    </div>

                    {/* Year Buttons */}
                    <div className="flex rounded-lg bg-slate-100 p-1">
                        {years.map((y) => (
                            <button
                                key={y}
                                onClick={() => handleYearClick(y)}
                                disabled={isPlaying}
                                className={`flex-1 rounded-md py-1.5 text-xs font-medium transition-all duration-200 ${y === currentYear
                                    ? 'bg-white shadow-sm text-blue-600 font-semibold'
                                    : isPlaying
                                        ? 'text-slate-300 cursor-not-allowed'
                                        : 'text-slate-500 hover:text-slate-700 hover:bg-white/50'
                                    }`}
                            >
                                {y}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Speed Selector */}
                <div className="flex flex-col gap-1">
                    <span className="text-[10px] text-slate-500 font-medium">Speed</span>
                    <select
                        value={animationSpeed}
                        onChange={handleSpeedChange}
                        className="rounded-lg border border-slate-200 bg-white py-1.5 px-2 text-xs font-medium text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                        <option value={2500}>0.5x</option>
                        <option value={1500}>1x</option>
                        <option value={800}>2x</option>
                        <option value={400}>4x</option>
                    </select>
                </div>
            </div>
        </div>
    );
};

export default TimelinePanel;
