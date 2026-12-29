import * as auditService from './audit.service.js';

export const list = async (req, res) => res.json(await auditService.list(req.query));
