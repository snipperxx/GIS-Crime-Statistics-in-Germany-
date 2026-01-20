import * as d3Scale from "d3-scale";
import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { toolTipTemplateType } from "@/types";
import { defaultTooltipTemplate } from "./constants";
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
  toolTipTemplate: toolTipTemplateType;
  //   Transparency of panels
  transparency: number;
  //   When hover on the panel.
  hoverTransparency: number;
};

const initialState: utilsState = {
  palette: {
    min: "#cbd5e1",
    max: "#cbd5e1",
    via: "",
  },
  toolTipTemplate: defaultTooltipTemplate,
  transparency: 70,
  hoverTransparency: 100,
};
const utilsSlice = createSlice({
  name: "utiils",
  initialState,
  reducers: {
    setPaletteRange(state, action: PayloadAction<colorScalePalette>) {
      state.palette = action.payload;
    },
    setToolTipTemplate(state, action: PayloadAction<toolTipTemplateType>) {
      state.toolTipTemplate = action.payload;
    },
    setTransparency(state, action: PayloadAction<number>) {
      state.transparency = action.payload;
    },
    setHoverTransparency(state, action: PayloadAction<number>) {
      state.hoverTransparency = action.payload;
    },
  },
});
export const { setPaletteRange, setToolTipTemplate } = utilsSlice.actions;
export default utilsSlice;
export const selectPaletteRange = (state: { utils: utilsState }) =>
  state.utils.palette;
export const selectToolTipTemplate = (state: { utils: utilsState }) =>
  state.utils.toolTipTemplate;
export const selectTransparency = (state: { utils: utilsState }) =>
  state.utils.transparency;
export const selectHoverTransparency = (state: { utils: utilsState }) =>
  state.utils.hoverTransparency;
