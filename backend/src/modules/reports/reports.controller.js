import { actorOf } from '../../lib/actor.js';
import { sendFile } from '../../lib/tabular.js';
import * as reportsService from './reports.service.js';

export const options = (req, res) => res.json({ data: reportsService.options() });
export const run = async (req, res) => res.json({ data: await reportsService.run(req.body) });
export const exportReport = async (req, res) => {
  const { file, name } = await reportsService.exportReport(req.body, req.params.format, actorOf(req));
  sendFile(res, file, req.params.format, name);
};
