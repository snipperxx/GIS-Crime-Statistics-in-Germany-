import configSlice from "@/features/config/configSlice";
import mapSlice from "@/features/map/mapSlice";
import uiSlice from "@/features/ui/uiSlice";
import utilsSlice from "@/features/utils/utilsSlice";
import { configureStore } from "@reduxjs/toolkit";
const store = configureStore({
  reducer: {
    filter: mapSlice.reducer,
    utils: utilsSlice.reducer,
    config: configSlice.reducer,
    ui: uiSlice.reducer,
  },
});
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
export default store;
