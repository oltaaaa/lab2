import { createSlice } from '@reduxjs/toolkit';

const slice = createSlice({
  name: 'auth',
  // The access token lives only in memory; the refresh token is an httpOnly cookie
  initialState: { status: 'loading', token: null, user: null },
  reducers: {
    signedIn: (state, { payload }) => ({ status: 'user', token: payload.accessToken, user: payload.user }),
    signedOut: () => ({ status: 'guest', token: null, user: null }),
    userUpdated: (state, { payload }) => { state.user = payload; },
  },
});
export const { signedIn, signedOut, userUpdated } = slice.actions;
export default slice.reducer;

export const selectUser = (state) => state.auth.user;
export const selectCan = (permission) => (state) => Boolean(state.auth.user?.permissions.includes(permission));
