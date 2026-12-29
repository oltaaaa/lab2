import * as messagesService from './messages.service.js';

export const myThread = async (req, res) => res.json({ data: await messagesService.myThread(req.user.id) });
export const send = async (req, res) => res.status(201).json({ data: await messagesService.sendAsCustomer(req.user.id, req.body.body) });
export const threads = async (req, res) => res.json({ data: await messagesService.threads() });
export const openThread = async (req, res) => res.json({ data: await messagesService.openThread(req.params.customerId) });
export const reply = async (req, res) => res.status(201).json({ data: await messagesService.reply(req.params.customerId, req.user.id, req.body.body) });
