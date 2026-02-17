import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { AggregationLevel, ViewMode, Option, ControlPanelProps, evalVisible, PanelFilterConfig, PanelFilterComponent, PanelSwitchsConfig, PanelButtonConfig, PanelSelectConfig } from "../../types";
import {
  setFilterValues,
  selectSideBySideEnabled,
  selectSideBySideYears,
  selectSyncMaps,
  selectComparisonMode,
  selectComparisonYear,
  selectComparisonMetrics,
  setSideBySideEnabled,
  setSideBySideCount,
  setSideBySideYears,
  setSyncMaps,
  setComparisonMode,
  setComparisonYear,
  toggleComparisonMetric,
  ComparisonMode,
  ComparisonMetric,
} from "./mapSlice";
import clsx from "clsx";
import Select from "../comps/Select";
import Switch from "../comps/Switch";
import { defaultMetricsValues, defaultMetricsOption, sideBySidePanelConfig } from "../utils/constants";
import { selectPaletteRange } from "../utils/utilsSlice";
import SideBySideControl from "./SideBySideControl";
import Button from "../comps/PanelButton";
import PanelButton from "../comps/PanelButton";
import { useRef, useState, useCallback, useMemo } from "react";
import * as Dropdown from "@/features/comps/dropdown";
import { selectShowBoundary, setShowBoundary } from "../config/configSlice";
import { openModal } from "@/features/ui/uiSlice";
import { crimeTree } from "@/crimeTree";

const availableYears = Array.from({ length: 10 }, (_, i) => 2015 + i);
const levels: Option[] = [
  { value: "state", label: "States" },
  { value: "kreis", label: "Kreis" },
];

// Draggable Year Chip component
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

// Ordered Year Chip component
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
// interface ControlPanelProps {
//   // 状态值
//   level: AggregationLevel;
//   mode: ViewMode;
//   year1: number;
//   year2: number;
//   selectedCrime: string;

//   // 数据源
//   crimeOptions: Option[];
//   isLoading: boolean;

//   // Setter 函数
//   setLevel: (val: AggregationLevel) => void;
//   setMode: (val: ViewMode) => void;
//   setYear1: (val: number) => void;
//   setYear2: (val: number) => void;
//   setSelectedCrime: (val: string) => void;
// }

const ControlPanel = ({ config, onValueChange, values, isLoading }: ControlPanelProps & { isLoading: boolean }) => {
  const paletteRange = useAppSelector(selectPaletteRange);
  const getMetricName = (id: string) => defaultMetricsValues[id];
  const dispatch = useAppDispatch();
  const mapSelector = useAppSelector(selectShowBoundary);
  const [showLayerLabels, setShowLayerLabels] = useState(false);
  const anchorRef = useRef<HTMLButtonElement>(null);

  // Side-by-side state
  const sideBySideEnabled = useAppSelector(selectSideBySideEnabled);
  const sideBySideYears = useAppSelector(selectSideBySideYears);
  const syncMaps = useAppSelector(selectSyncMaps);
  const comparisonMode = useAppSelector(selectComparisonMode);
  const comparisonYear = useAppSelector(selectComparisonYear);
  const comparisonMetrics = useAppSelector(selectComparisonMetrics);

  // State for drag and drop
  const [draggedFromPool, setDraggedFromPool] = useState<number | null>(null);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  // Side-by-side handlers
  const handleToggle = useCallback(() => {
    // Get current value directly from selector to avoid re-render dependency
    const currentValue = sideBySideEnabled;
    dispatch(setSideBySideEnabled(!currentValue));
  }, [dispatch, sideBySideEnabled]);

  const handleFilterChange = useCallback((key: string, value: string) => {
    dispatch(setFilterValues({ [key]: value }));
  }, [dispatch]);

  const handleSyncToggle = useCallback(() => {
    dispatch(setSyncMaps(!syncMaps));
  }, [dispatch, syncMaps]);

  const handleModeChange = useCallback((mode: ComparisonMode) => {
    dispatch(setComparisonMode(mode));
  }, [dispatch]);

  const handlePoolDragStart = useCallback((e: React.DragEvent, year: number) => {
    setDraggedFromPool(year);
    e.dataTransfer.effectAllowed = 'copy';
  }, []);

  const handleSelectionDragStart = useCallback((e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = draggedFromPool !== null ? 'copy' : 'move';
  }, [draggedFromPool]);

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

  const availableToSelect = useMemo(() =>
    availableYears.filter(y => !sideBySideYears.includes(y)).reverse(),
    [sideBySideYears]);

  const yearRows = useMemo(() => {
    const years = [...availableYears].reverse();
    return [years.slice(0, 5), years.slice(5, 10)];
  }, []);

  const getButton = (b: PanelButtonConfig, s: PanelSwitchsConfig) => {
    if (s) {
      // Special handling for comparisonMode (state is in Redux, not in panelValues)
      const isComparisonMode = s.key === "comparisonMode";
      const currentValue = isComparisonMode
        ? comparisonMode
        : (values && values[s.key] ? values[s.key] : null);
      const isSelected = currentValue === b.key;

      const handleClick = () => {
        if (isComparisonMode) return handleModeChange(b.key as ComparisonMode);
        dispatch(setFilterValues({ [s.key]: b.key }));
      };

      return (
        <button
          key={b.id}
          className={clsx(
            "flex items-center justify-center pt-1 pb-1 pl-3 pr-3 text-base w-[90px] min-w-[90px] rounded-sm transition-all duration-100",
            isSelected ? "bg-white/80 cursor-default shadow" : "cursor-pointer",
          )}
          disabled={isSelected}
          onClick={handleClick}
        >
          {isComparisonMode ? (
            <span className="flex items-center gap-1">
              <span className="text-base leading-none">
                {b.key === "years" ? "📅" : b.key === "metrics" ? "📊" : ""}
              </span>
              <span>{b.name}</span>
            </span>
          ) : (
            b.name
          )}
        </button>
      );
    }
    return <></>
  }
  // Swtich 组件
  const getSwitch = (c: PanelSwitchsConfig) => {
    return (
      <div className="flex flex-col justify-between content-start gap-1" key={c.id}>
        <div className="text-sm font-semibold">{c.name}</div>
        <div className="inline-flex items-center gap-0 p-1 bg-gray-300/60 rounded-md self-start">
          {/* Switch中的按钮组 */}
          {c.buttons.map(button => {
            return getButton(button, c);
          })}
        </div>
      </div>
    )
  }
  const getSelect = (c: PanelSelectConfig) => {
    // Check if this is the crime type select and use tree mode
    const isCrimeType = c.key === "crime";
    return (
      <div className="flex flex-col justify-between content-start gap-1" key={c.id}>
        <div className="text-sm font-semibold">{c.name}</div>
        <Select
          defaultValue={values && values[c.key] ? String(values[c.key]) : (isCrimeType ? '------' : '')}
          option={c.options}
          key={c.id}
          tree={isCrimeType}
          treeData={isCrimeType ? crimeTree : undefined}
          canInput={isCrimeType}
          onSelect={(val: any) => dispatch(setFilterValues({ [c.key]: val }))}
        />
      </div>
    )
  }
  const isNotVisible = (c: PanelFilterComponent) => {
    // Extend values with comparisonMode for visibility check
    const extendedValues = { ...values, comparisonMode };
    return c.visibleWhen && !evalVisible(c.visibleWhen, extendedValues);
  }
  return (
    <div className="flex flex-col min-w-[300px] max-w-[450px] gap-4 bg-transparent group">
      <div
        className={clsx(
          "panel flex-1 border-white/30 border",
          sideBySideEnabled && "!shadow-none",
        )}
      >
        {/* Title */}
        <div className="flex justify-between items-start content-center">
          <div className="mb-4 flex-1">
            <h2 className="text-xs font-bold text-slate-800">Germany Crime Analysis</h2>
            <p className="text-[10px] text-slate-500 font-medium">
              {sideBySideEnabled ? "Side-by-Side Comparison View" : "Source: PKS (BKA)"}
            </p>
          </div>
          {/* Right side buttons */}
          <div className="flex items-center gap-3 ml-4">
            {/* Side-by-Side Toggle Button */}
            <button
              onClick={handleToggle}
              className={clsx(
                "px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-200 whitespace-nowrap",
                sideBySideEnabled
                  ? "bg-blue-600/80 text-white"
                  : "text-black hover:bg-slate-100"
              )}
            >
              Side-by-Side
            </button>

            {/* Settings button */}
            <Dropdown.Root>
              <PanelButton
                type="menu"
                svg={
                  <svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#636363">
                    <path d="m370-80-16-128q-13-5-24.5-12T307-235l-119 50L78-375l103-78q-1-7-1-13.5v-27q0-6.5 1-13.5L78-585l110-190 119 50q11-8 23-15t24-12l16-128h220l16 128q13 5 24.5 12t22.5 15l119-50 110 190-103 78q1 7 1 13.5v27q0 6.5-2 13.5l103 78-110 190-118-50q-11 8-23 15t-24 12L590-80H370Zm70-80h79l14-106q31-8 57.5-23.5T639-327l99 41 39-68-86-65q5-14 7-29.5t2-31.5q0-16-2-31.5t-7-29.5l86-65-39-68-99 42q-22-23-48.5-38.5T533-694l-13-106h-79l-14 106q-31 8-57.5 23.5T321-633l-99-41-39 68 86 64q-5 15-7 30t-2 32q0 16 2 31t7 30l-86 65 39 68 99-42q22 23 48.5 38.5T427-266l13 106Zm42-180q58 0 99-41t41-99q0-58-41-99t-99-41q-59 0-99.5 41T342-480q0 58 40.5 99t99.5 41Zm-2-140Z" />
                  </svg>
                }
                onClick={() => {
                  console.log("menu clicked");
                }}
                ariaLabel="Open settings menu"
              />
              <Dropdown.Popover align="start" side="right" offset={6}>
                <Dropdown.Menu>
                  <Dropdown.Item closeOnSelect={false} className="justify-between gap-8" role="menuitemcheckbox" aria-checked={mapSelector}>
                    <span>Show Boundary</span>
                    <Switch checked={mapSelector} onCheckedChange={v => dispatch(setShowBoundary(v))} />
                  </Dropdown.Item>
                  <Dropdown.Separator />
                  <Dropdown.Item onSelect={() => dispatch(openModal({ key: "configPanel" }))}>More Settings</Dropdown.Item>
                </Dropdown.Menu>
              </Dropdown.Popover>
            </Dropdown.Root>
          </div>
        </div>

        {/* Components - Different content based on mode */}
        {sideBySideEnabled ? (
          /* Side-by-Side Mode Content - All rendered from config */
          <div className="flex flex-col gap-5 flex-1">
            {/* Render all components from config */}
            <div className="flex flex-col gap-1.5">
              {(sideBySidePanelConfig?.components ?? []).map(c => {
                if (isNotVisible(c)) return null;

                if (c.type == "group") {
                  return (
                    <div className="flex gap-3 justify-between content-center" key={c.id}>
                      {c.children.map(child => {
                        if (isNotVisible(child)) return null;
                        if (child.type == "switch") {
                          return getSwitch(child);
                        } else if (child.type == "select") {
                          return getSelect(child);
                        }
                        return null;
                      })}
                    </div>
                  );
                }
                if (c.type == "switch") {
                  return getSwitch(c);
                }
                if (c.type == "select") {
                  return getSelect(c);
                }
                return null;
              })}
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

                  {/* Year Selection Container */}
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
        ) : (
          /* Single Map Mode Content */
          <div className="flex flex-col gap-1.5 justify-between content-start flex-1">
            {(config?.components ?? []).length == 0 && <div></div>}
            {(config?.components ?? []).map(c => {
              if (isNotVisible(c)) return <></>;
              return (
                <div className="flex flex-col content-start justify-between" key={c.id}>
                  {c.type == "group" && (
                    <div className="flex gap-3 justify-between content-center">
                      {
                        c.children.map(child => {
                          if (isNotVisible(child)) return null;
                          if (child.type == "switch") {
                            return getSwitch(child);
                          } else if (child.type == "select") {
                            return getSelect(child);
                          } else {
                            return null;
                          }
                        })
                      }
                    </div>
                  )}
                  {c.type == "switch" && getSwitch(c)}
                  {c.type == "select" && getSelect(c)}
                </div>)
            })}
          </div>
        )}

        {/* Side by Side Control - Only show in single map mode */}
        {/* {!sideBySideEnabled && <SideBySideControl />} */}
      </div>
      {/* Legend - Show differently based on mode */}
      {sideBySideEnabled ? (
        /* Side-by-side mode legend */
        comparisonMode === "years" && values.metric && (
          <div className={clsx("rounded-xs panel transition-all duration-200 px-5 py-3 shadow-sm text-xs border backdrop-blur-sm", "!shadow-none border-none")}>
            <div className="mb-1 font-bold">{getMetricName(values.metric as string)}</div>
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
        )
      ) : (
        /* Single map mode legend */
        values.metric && (
          <div className="rounded-xs panel transition-all duration-200 px-5 py-3 shadow-sm text-xs border backdrop-blur-sm">
            <div className="mb-1 font-bold">{getMetricName(values['metric'] as string) ?? ''}</div>
            <div className={clsx("h-2 w-full rounded-full")} style={{ backgroundImage: `linear-gradient(to right, ${paletteRange.min}, ${paletteRange.via != '' ? `${paletteRange.via},` : ''}${paletteRange.max})` }}></div>
            <div className="flex justify-between text-[10px] text-gray-500"><span>Low</span><span>High</span>
            </div>
          </div>)
      )}
    </div >
  )
};

export default ControlPanel;