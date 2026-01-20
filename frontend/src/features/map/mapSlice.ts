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
};

export type MapState = {
  panelValues: panelState;
  panelConfig: PanelFilterConfig;
  isLoading: boolean;
  // Side-by-side mode
  sideBySideEnabled: boolean;
  sideBySideCount: number; // 2-5 maps
  sideBySideYears: number[]; // Years to show in side-by-side mode
  // Synchronized view state
  viewState: ViewState;
  syncMaps: boolean;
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
  // Synchronized view state
  viewState: {
    longitude: 10.4515,
    latitude: 51.1657,
    zoom: 6,
  },
  syncMaps: true,
  // Timeline animation
  isPlaying: false,
  animationSpeed: 1500, // 1.5 seconds
};

const mapSlice = createSlice({
  name: "filter",
  initialState,
  reducers: {
    setFilterValues(state, action: PayloadAction<panelState>) {
      //   console.log("Update Filter", state, action.payload);
      // 合并两次的state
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
      const count = Math.min(5, Math.max(2, action.payload));
      state.sideBySideCount = count;
      // Adjust years array to match count
      const currentYears = state.sideBySideYears;
      if (currentYears.length < count) {
        // Add more years
        const lastYear = currentYears[currentYears.length - 1] || 2023;
        for (let i = currentYears.length; i < count; i++) {
          currentYears.push(lastYear - i);
        }
      } else if (currentYears.length > count) {
        // Trim years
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
    // View state sync actions
    setViewState(state, action: PayloadAction<ViewState>) {
      state.viewState = action.payload;
    },
    setSyncMaps(state, action: PayloadAction<boolean>) {
      state.syncMaps = action.payload;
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
  setViewState,
  setSyncMaps,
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
export const selectViewState = (state: { filter: MapState }) =>
  state.filter.viewState;
export const selectSyncMaps = (state: { filter: MapState }) =>
  state.filter.syncMaps;
export const selectIsPlaying = (state: { filter: MapState }) =>
  state.filter.isPlaying;
export const selectAnimationSpeed = (state: { filter: MapState }) =>
  state.filter.animationSpeed;
