import { cloudinary, configureCloudinary, isCloudinaryConfigured } from '../config/cloudinary.js';
import { AppError } from '../middleware/errorHandler.js';

export interface UploadedMediaResult {
  url: string;
  publicId: string;
  resourceType: 'image' | 'video' | 'raw';
  width?: number;
  height?: number;
}

function mapResourceType(rawType: string | undefined, mimeType: string): 'image' | 'video' | 'raw' {
  if (rawType === 'image' || rawType === 'video' || rawType === 'raw') {
    return rawType;
  }
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType.startsWith('video/')) return 'video';
  return 'raw';
}

export function uploadBufferToCloudinary(
  file: Express.Multer.File,
  folder = 'mdp-expo/posts'
): Promise<UploadedMediaResult> {
  if (!isCloudinaryConfigured()) {
    return Promise.reject(new AppError(503, 'Layanan unggah media sedang tidak tersedia'));
  }

  configureCloudinary();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'auto',
      },
      (err, result) => {
        if (err || !result) {
          reject(new AppError(503, 'Gagal mengunggah media ke Cloudinary'));
          return;
        }
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          resourceType: mapResourceType(result.resource_type, file.mimetype),
          ...(typeof result.width === 'number' ? { width: result.width } : {}),
          ...(typeof result.height === 'number' ? { height: result.height } : {}),
        });
      }
    );

    stream.end(file.buffer);
  });
}

export async function deleteCloudinaryAsset(
  publicId: string,
  resourceType: 'image' | 'video' | 'raw'
): Promise<void> {
  if (!isCloudinaryConfigured() || !publicId) return;
  configureCloudinary();
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
  } catch {
    // Do not fail request if cleanup fails
  }
}

