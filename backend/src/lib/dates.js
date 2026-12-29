import { env } from '../config/env.js';
/** Today's date as YYYY-MM-DD in the business timezone. */
export const today = () => new Date().toLocaleDateString('en-CA', { timeZone: env.APP_TIMEZONE });
