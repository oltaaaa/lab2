import * as adminService from './admin.service.js';

export const dashboard = async (req, res) => res.json({ data: await adminService.dashboard() });
