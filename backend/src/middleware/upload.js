import multer from 'multer';
import { badRequest } from '../lib/errors.js';

const image = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } }).single('file');
const data = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } }).single('file');

const required = (req, res, next) => {
  if (!req.file) throw badRequest('Choose a file to upload');
  next();
};
/** Field name: "file". The image type is checked from its content in files.service. */
export const uploadImage = [image, required];
export const uploadData = [data, required];
