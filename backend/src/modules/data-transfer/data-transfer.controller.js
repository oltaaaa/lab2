import { actorOf } from '../../lib/actor.js';
import { sendFile } from '../../lib/tabular.js';
import * as dataTransferService from './data-transfer.service.js';

export const list = (req, res) => res.json({ data: dataTransferService.list(actorOf(req)) });
export const exportData = async (req, res) => {
  const { dataset, format } = req.params;
  sendFile(res, await dataTransferService.exportData(dataset, format, actorOf(req)), format, dataset);
};
export const importData = async (req, res) => res.json({ data: await dataTransferService.importData(req.params.dataset, req.file, actorOf(req)) });
