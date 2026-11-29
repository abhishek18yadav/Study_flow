import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cloudinary, { isCloudinaryConfigured } from '../config/cloudinary.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const LOCAL_UPLOAD_DIR = path.resolve(__dirname, '..', 'uploads');
const LOCAL_PREFIX = 'local:';

/**
 * Uploads a file buffer. Uses Cloudinary when configured, otherwise writes to
 * backend/uploads so the app remains usable in local development.
 * Returns { url, publicId, resourceType }.
 */
export async function uploadFile(buffer, { originalname, mimetype }) {
  const isImage = mimetype.startsWith('image/');

  if (isCloudinaryConfigured()) {
    const resourceType = isImage ? 'image' : 'raw';
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: 'studyflow',
          resource_type: resourceType,
          // Raw files need their extension in the public id to be served correctly.
          use_filename: true,
          unique_filename: true,
          filename_override: originalname,
        },
        (error, uploaded) => (error ? reject(error) : resolve(uploaded)),
      );
      stream.end(buffer);
    });
    return { url: result.secure_url, publicId: result.public_id, resourceType };
  }

  await fs.mkdir(LOCAL_UPLOAD_DIR, { recursive: true });
  const safeName = originalname.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-80);
  const fileName = `${crypto.randomUUID()}-${safeName}`;
  await fs.writeFile(path.join(LOCAL_UPLOAD_DIR, fileName), buffer);
  return { url: `/api/uploads/${fileName}`, publicId: `${LOCAL_PREFIX}${fileName}`, resourceType: isImage ? 'image' : 'raw' };
}

/** Removes a previously uploaded file. Never throws — a missing asset should not block deletes. */
export async function deleteFile(publicId, resourceType = 'raw') {
  try {
    if (publicId.startsWith(LOCAL_PREFIX)) {
      const fileName = path.basename(publicId.slice(LOCAL_PREFIX.length));
      await fs.rm(path.join(LOCAL_UPLOAD_DIR, fileName), { force: true });
      return;
    }
    if (isCloudinaryConfigured()) {
      await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
    }
  } catch (error) {
    console.warn('[storage] Could not delete file', publicId, error.message);
  }
}
