import { Router } from 'express';
import admin from './admin/index.js';
import audit from './audit/index.js';
import auth from './auth/index.js';
import bookings from './bookings/index.js';
import brands from './brands/index.js';
import cars from './cars/index.js';
import categories from './categories/index.js';
import cms from './cms/index.js';
import dataTransfer from './data-transfer/index.js';
import extras from './extras/index.js';
import favorites from './favorites/index.js';
import features from './features/index.js';
import files from './files/index.js';
import insurance from './insurance/index.js';
import locations from './locations/index.js';
import maintenance from './maintenance/index.js';
import messages from './messages/index.js';
import models from './models/index.js';
import notifications from './notifications/index.js';
import payments from './payments/index.js';
import promotions from './promotions/index.js';
import reports from './reports/index.js';
import reviews from './reviews/index.js';
import roles from './roles/index.js';
import settings from './settings/index.js';
import users from './users/index.js';

const modules = {
  admin, audit, auth, bookings, brands, cars, categories, cms, 'data-transfer': dataTransfer, extras, favorites, features, files,
  insurance, locations, maintenance, messages, models, notifications, payments, promotions, reports, reviews, roles, settings, users,
};

const router = Router();
for (const [name, moduleRouter] of Object.entries(modules)) router.use(`/${name}`, moduleRouter);
export default router;
