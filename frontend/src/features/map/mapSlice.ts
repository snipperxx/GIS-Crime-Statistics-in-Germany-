import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import {
  defaultPanelConfig,
  defaultPanelValues,
} from "@/features/utils/constants";
import { PanelFilterConfig, panelState } from "@/types";

// View state for synchronized map panning/zooming
export type ViewState = {
  longitude: number;
  latitude: number;
  zoom: number;
  pitch: number;
  bearing: number;
};

// Comparison modes for side-by-side
export type ComparisonMode = "years" | "metrics";

// Metric types for comparison
export type ComparisonMetric = "crime" | "gdp" | "population";

export type MapState = {
  panelValues: panelState;
  panelConfig: PanelFilterConfig;
  isLoading: boolean;
  // Side-by-side mode
  sideBySideEnabled: boolean;
  sideBySideCount: number; // 2-5 maps for years mode, 2-3 for metrics mode
  sideBySideYears: number[]; // Years to show in side-by-side mode
  // Comparison mode
  comparisonMode: ComparisonMode; // "years" or "metrics"
  comparisonYear: number; // Single year for metrics comparison
  comparisonMetrics: ComparisonMetric[]; // Metrics to compare (crime, gdp, population)
  // Synchronized view state
  viewState: ViewState;
  syncMaps: boolean;
  // Synchronized tooltip (for side-by-side mode)
  hoveredFeatureId: string | null;
  hoveredFeatureCoordinates: { x: number; y: number } | null;
  hoveredMapId: string | null; // Track which map triggered the hover
  // Timeline animation
  isPlaying: boolean;
  animationSpeed: number; // ms between frames
};

const initialState: MapState = {
  panelValues: defaultPanelValues,
  panelConfig: defaultPanelConfig,
  isLoading: false,
  // Side-by-side mode
  sideBySideEnabled: false,
  sideBySideCount: 2,
  sideBySideYears: [2023, 2022],
  // Comparison mode
  comparisonMode: "years",
  comparisonYear: 2023,
  comparisonMetrics: ["crime", "gdp"],
  // Synchronized view state
  viewState: {
    longitude: 10.4515,
    latitude: 51.1657,
    zoom: 6,
    pitch: 0,
    bearing: 0,
  },
  syncMaps: true,
  // Synchronized tooltip
  hoveredFeatureId: null,
  hoveredFeatureCoordinates: null,
  hoveredMapId: null,
  // Timeline animation
  isPlaying: false,
  animationSpeed: 1500, // 1.5 seconds
};

const mapSlice = createSlice({
  name: "filter",
  initialState,
  reducers: {
    setFilterValues(state, action: PayloadAction<panelState>) {
      state.panelValues = { ...state.panelValues, ...action.payload };
    },
    resetFilterValue(state) {
      state.panelValues = { ...defaultPanelValues };
    },
    setFilterConfig(state, action: PayloadAction<PanelFilterConfig>) {
      state.panelConfig = action.payload;
    },
    resetFilterConfig(state) {
      state.panelConfig = { ...defaultPanelConfig };
    },
    setIsLoading(state, action: PayloadAction<boolean>) {
      state.isLoading = action.payload;
    },
    // Side-by-side mode actions
    setSideBySideEnabled(state, action: PayloadAction<boolean>) {
      state.sideBySideEnabled = action.payload;
    },
    setSideBySideCount(state, action: PayloadAction<number>) {
      const maxCount = state.comparisonMode === "metrics" ? 3 : 5;
      const count = Math.min(maxCount, Math.max(2, action.payload));
      state.sideBySideCount = count;
      // Adjust years array to match count
      const currentYears = state.sideBySideYears;
      if (currentYears.length < count) {
        const lastYear = currentYears[currentYears.length - 1] || 2023;
        for (let i = currentYears.length; i < count; i++) {
          currentYears.push(lastYear - i);
        }
      } else if (currentYears.length > count) {
        state.sideBySideYears = currentYears.slice(0, count);
      }
    },
    setSideBySideYears(state, action: PayloadAction<number[]>) {
      state.sideBySideYears = action.payload;
    },
    updateSideBySideYear(
      state,
      action: PayloadAction<{ index: number; year: number }>,
    ) {
      const { index, year } = action.payload;
      if (index >= 0 && index < state.sideBySideYears.length) {
        state.sideBySideYears[index] = year;
      }
    },
    // Comparison mode actions
    setComparisonMode(state, action: PayloadAction<ComparisonMode>) {
      state.comparisonMode = action.payload;
      // Adjust count when switching modes
      if (action.payload === "metrics") {
        state.sideBySideCount = Math.min(3, state.sideBySideCount);
        // Ensure we have at least 2 metrics selected
        if (state.comparisonMetrics.length < 2) {
          state.comparisonMetrics = ["crime", "gdp"];
        }
      }
    },
    setComparisonYear(state, action: PayloadAction<number>) {
      state.comparisonYear = action.payload;
    },
    setComparisonMetrics(state, action: PayloadAction<ComparisonMetric[]>) {
      const metrics = action.payload;
      // Ensure at least 2, max 3 metrics
      if (metrics.length >= 2 && metrics.length <= 3) {
        state.comparisonMetrics = metrics;
        state.sideBySideCount = metrics.length;
      }
    },
    toggleComparisonMetric(state, action: PayloadAction<ComparisonMetric>) {
      const metric = action.payload;
      const currentMetrics = state.comparisonMetrics;
      const index = currentMetrics.indexOf(metric);

      if (index >= 0) {
        // Remove metric (but keep at least 2)
        if (currentMetrics.length > 2) {
          state.comparisonMetrics = currentMetrics.filter((m) => m !== metric);
          state.sideBySideCount = state.comparisonMetrics.length;
        }
      } else {
        // Add metric (max 3)
        if (currentMetrics.length < 3) {
          state.comparisonMetrics = [...currentMetrics, metric];
          state.sideBySideCount = state.comparisonMetrics.length;
        }
      }
    },
    // View state sync actions
    setViewState(state, action: PayloadAction<ViewState>) {
      state.viewState = action.payload;
    },
    setSyncMaps(state, action: PayloadAction<boolean>) {
      state.syncMaps = action.payload;
    },
    // Synchronized tooltip actions
    setHoveredFeature(
      state,
      action: PayloadAction<{
        id: string | null;
        coordinates: { x: number; y: number } | null;
        mapId?: string | null;
      }>,
    ) {
      state.hoveredFeatureId = action.payload.id;
      state.hoveredFeatureCoordinates = action.payload.coordinates;
      state.hoveredMapId = action.payload.mapId ?? null;
    },
    clearHoveredFeature(state) {
      state.hoveredFeatureId = null;
      state.hoveredFeatureCoordinates = null;
      state.hoveredMapId = null;
    },
    // Timeline animation actions
    setIsPlaying(state, action: PayloadAction<boolean>) {
      state.isPlaying = action.payload;
    },
    setAnimationSpeed(state, action: PayloadAction<number>) {
      state.animationSpeed = action.payload;
    },
  },
});

export const {
  setFilterValues,
  setFilterConfig,
  resetFilterValue,
  resetFilterConfig,
  setIsLoading,
  setSideBySideEnabled,
  setSideBySideCount,
  setSideBySideYears,
  updateSideBySideYear,
  setComparisonMode,
  setComparisonYear,
  setComparisonMetrics,
  toggleComparisonMetric,
  setViewState,
  setSyncMaps,
  setHoveredFeature,
  clearHoveredFeature,
  setIsPlaying,
  setAnimationSpeed,
} = mapSlice.actions;

export default mapSlice;

export const selectFilterValues = (state: { filter: MapState }) =>
  state.filter.panelValues;
export const selectFilterConfig = (state: { filter: MapState }) =>
  state.filter.panelConfig;
export const selectIsLoading = (state: { filter: MapState }) =>
  state.filter.isLoading;
export const selectSideBySideEnabled = (state: { filter: MapState }) =>
  state.filter.sideBySideEnabled;
export const selectSideBySideCount = (state: { filter: MapState }) =>
  state.filter.sideBySideCount;
export const selectSideBySideYears = (state: { filter: MapState }) =>
  state.filter.sideBySideYears;
export const selectComparisonMode = (state: { filter: MapState }) =>
  state.filter.comparisonMode;
export const selectComparisonYear = (state: { filter: MapState }) =>
  state.filter.comparisonYear;
export const selectComparisonMetrics = (state: { filter: MapState }) =>
  state.filter.comparisonMetrics;
export const selectViewState = (state: { filter: MapState }) =>
  state.filter.viewState;
export const selectSyncMaps = (state: { filter: MapState }) =>
  state.filter.syncMaps;
export const selectHoveredFeatureId = (state: { filter: MapState }) =>
  state.filter.hoveredFeatureId;
export const selectHoveredFeatureCoordinates = (state: { filter: MapState }) =>
  state.filter.hoveredFeatureCoordinates;
export const selectHoveredMapId = (state: { filter: MapState }) =>
  state.filter.hoveredMapId;
export const selectIsPlaying = (state: { filter: MapState }) =>
  state.filter.isPlaying;
export const selectAnimationSpeed = (state: { filter: MapState }) =>
  state.filter.animationSpeed;
