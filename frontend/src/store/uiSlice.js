import { createSlice, nanoid } from '@reduxjs/toolkit';

const slice = createSlice({
  name: 'ui',
  initialState: { toasts: [], live: false, typing: {} },
  reducers: {
    toast: {
      prepare: (text, kind = 'success', title) => ({ payload: { id: nanoid(), text, kind, title } }),
      reducer: (state, { payload }) => { state.toasts = [...state.toasts.slice(-3), payload]; },
    },
    dismissToast: (state, { payload }) => { state.toasts = state.toasts.filter((t) => t.id !== payload); },
    liveChanged: (state, { payload }) => { state.live = payload; },
    typing: (state, { payload }) => { state.typing[payload.customerId] = { name: payload.name, at: payload.at }; },
    typingStopped: (state, { payload }) => { delete state.typing[payload]; },
  },
});
export const { toast, dismissToast, liveChanged, typing, typingStopped } = slice.actions;
export default slice.reducer;
