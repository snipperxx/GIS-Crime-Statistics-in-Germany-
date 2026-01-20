import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { toolTipTemplateType } from "@/types";
export type configSlice = {
  showLine: boolean;
};

const initialState: configSlice = {
  showLine: false,
};
const configSlice = createSlice({
  name: "utiils",
  initialState,
  reducers: {
    setShowLine: (state, action: PayloadAction<boolean>) => {
      state.showLine = action.payload;
    },
  },
});
export const { setShowLine } = configSlice.actions;
export default configSlice;
export const selectPaletteRange = (state: { config: configSlice }) =>
  state.config.showLine;
