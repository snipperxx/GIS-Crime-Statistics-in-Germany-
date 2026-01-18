import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import {
  defaultPanelConfig,
  defaultPanelValues,
} from "@/features/utils/constants";
import { PanelFilterConfig, panelState } from "@/types";
export type MapState = {
  panelValues: panelState;
  panelConfig: PanelFilterConfig;
  isLoading: boolean;
};
const initialState: MapState = {
  panelValues: defaultPanelValues,
  panelConfig: defaultPanelConfig,
  isLoading: false,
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
  },
});
export const {
  setFilterValues,
  setFilterConfig,
  resetFilterValue,
  resetFilterConfig,
  setIsLoading,
} = mapSlice.actions;
export default mapSlice;
export const selectFilterValues = (state: { filter: MapState }) =>
  state.filter.panelValues;
export const selectFilterConfig = (state: { filter: MapState }) =>
  state.filter.panelConfig;
export const selectIsLoading = (state: { filter: MapState }) =>
  state.filter.isLoading;
