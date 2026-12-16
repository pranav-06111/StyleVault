import { v2 as cloudinary } from 'cloudinary';
import { env } from './env.js';

/**
 * Configures a Cloudinary v2 client instance with strict HTTPS delivery.
 */
export function configureCloudinary(config = env) {
  if (config.cloudinaryCloudName && config.cloudinaryApiKey && config.cloudinaryApiSecret) {
    cloudinary.config({
      cloud_name: config.cloudinaryCloudName,
      api_key: config.cloudinaryApiKey,
      api_secret: config.cloudinaryApiSecret,
      secure: true,
    });
  }
  return cloudinary;
}

export default configureCloudinary(env);
