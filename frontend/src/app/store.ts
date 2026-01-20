import configSlice from "@/features/config/configSlice";
import mapSlice from "@/features/map/mapSlice";
import utilsSlice from "@/features/utils/utilsSlice";
import { configureStore } from "@reduxjs/toolkit";
const store = configureStore({
  reducer: {
    filter: mapSlice.reducer,
    utils: utilsSlice.reducer,
    config: configSlice.reducer,
  },
});
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
export default store;
