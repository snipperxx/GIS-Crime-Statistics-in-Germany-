import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export type ModalState = {
  open: boolean;
  payload?: unknown;
};

type UiState = {
  modals: Record<string, ModalState>;
};

const initialState: UiState = {
  modals: {},
};

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    openModal: (state, action: PayloadAction<{ key: string; payload?: unknown }>) => {
      const { key, payload } = action.payload;
      state.modals[key] = { open: true, payload };
    },
    closeModal: (state, action: PayloadAction<{ key: string }>) => {
      const { key } = action.payload;
      const prev = state.modals[key];
      state.modals[key] = { open: false, payload: prev?.payload };
    },
    toggleModal: (state, action: PayloadAction<{ key: string; payload?: unknown }>) => {
      const { key, payload } = action.payload;
      const prev = state.modals[key];
      const nextOpen = !prev?.open;
      state.modals[key] = { open: nextOpen, payload: nextOpen ? payload ?? prev?.payload : prev?.payload };
    },
  },
});

export const { openModal, closeModal, toggleModal } = uiSlice.actions;
export default uiSlice;

export const selectModalOpen =
  (key: string) =>
    (state: { ui: UiState }) =>
      !!state.ui.modals[key]?.open;

export const selectModalPayload =
  (key: string) =>
    (state: { ui: UiState }) =>
      state.ui.modals[key]?.payload;
