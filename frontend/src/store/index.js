import { configureStore } from '@reduxjs/toolkit';
import { api } from './api.js';
import auth from './authSlice.js';
import { bindStore } from './http.js';
import ui from './uiSlice.js';

/** Central state: auth (who is signed in), ui (toasts, live status), api (server data cache). */
export const store = configureStore({
  reducer: { auth, ui, [api.reducerPath]: api.reducer },
  middleware: (getDefault) => getDefault().concat(api.middleware),
});
bindStore(store);
