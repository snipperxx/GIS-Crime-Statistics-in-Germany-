import mapSlice from "@/features/map/mapSlice";
import { configureStore } from "@reduxjs/toolkit";
const store = configureStore({
  reducer: {
    filter: mapSlice.reducer,
  },
});
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
export default store;
