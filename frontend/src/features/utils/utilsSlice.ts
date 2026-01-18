import * as d3Scale from "d3-scale";
import { createSlice, PayloadAction } from "@reduxjs/toolkit";
export type TcolorScale =
  | d3Scale.ScaleSequential<string, never>
  | null
  | d3Scale.ScaleLinear<string, string, never>
  | Function;
export type colorScalePalette = {
  min: string;
  max: string;
  via: string;
};
export type utilsState = {
  // 调色盘左右
  palette: colorScalePalette;
};
const initialState: utilsState = {
  palette: {
    min: "#cbd5e1",
    max: "#cbd5e1",
    via: "",
  },
};
const utilsSlice = createSlice({
  name: "utiils",
  initialState,
  reducers: {
    setPaletteRange(state, action: PayloadAction<colorScalePalette>) {
      state.palette = action.payload;
    },
  },
});
export const { setPaletteRange } = utilsSlice.actions;
export default utilsSlice;
export const selectPaletteRange = (state: { utils: utilsState }) =>
  state.utils.palette;
