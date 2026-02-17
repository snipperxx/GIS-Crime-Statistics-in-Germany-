import { createSlice, PayloadAction } from "@reduxjs/toolkit";
export type sessionSliceTypes = {
  showDashBoard: boolean;
  currentFeatureId: string | null;
};

const initialState: sessionSliceTypes = {
  showDashBoard: false,
  currentFeatureId: null,
};
const sessionSlice = createSlice({
  name: "session",
  initialState,
  reducers: {
    setShowDashboard: (state, action: PayloadAction<boolean>) => {
      state.showDashBoard = action.payload;
    },
    setCurrentFeatureId: (
      state,
      action: PayloadAction<sessionSliceTypes["currentFeatureId"]>,
    ) => {
      state.currentFeatureId = action.payload;
    },
  },
});
export const { setShowDashboard, setCurrentFeatureId } = sessionSlice.actions;
export default sessionSlice;
export const selectDashboardState = (state: { session: sessionSliceTypes }) =>
  state.session.showDashBoard;

export const selectCurrentFeatureId = (state: { session: sessionSliceTypes }) =>
  state.session.currentFeatureId;
