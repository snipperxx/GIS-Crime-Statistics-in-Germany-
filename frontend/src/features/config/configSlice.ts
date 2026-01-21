import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { toolTipTemplateType } from "@/types";
export type configSlice = {
  showLine: boolean;
};

const initialState: configSlice = {
  showLine: true,
};
const configSlice = createSlice({
  name: "utiils",
  initialState,
  reducers: {
    setShowBoundary: (state, action: PayloadAction<boolean>) => {
      state.showLine = action.payload;
    },
  },
});
export const { setShowBoundary } = configSlice.actions;
export default configSlice;
export const selectPaletteRange = (state: { config: configSlice }) =>
  state.config.showLine;
export const selectShowBoundary = (state: { config: configSlice }) =>
  state.config.showLine;
