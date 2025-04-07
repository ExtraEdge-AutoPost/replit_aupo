import sharp from 'sharp';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';

// Set up the Instagram dimensions
const INSTAGRAM_WIDTH = 1080;
const INSTAGRAM_HEIGHT = 1350; // 4:5 aspect ratio for portrait images

// Set up the destination directory for processed files
const UPLOADS_DIR = path.join(process.cwd(), 'uploads');

// Ensure the directory exists
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

/**
 * Processes an uploaded image by cropping it to Instagram dimensions
 * and saving it to the uploads directory
 */
export async function processImage(
  sourcePath: string
): Promise<{ fileName: string; width: number; height: number }> {
  // Generate a unique filename for the processed image
  const fileName = `${uuidv4()}.jpg`;
  const destinationPath = path.join(UPLOADS_DIR, fileName);

  // Use sharp to resize and crop the image to Instagram dimensions
  await sharp(sourcePath)
    .rotate() // This will automatically rotate images based on EXIF orientation
    .resize({
      width: INSTAGRAM_WIDTH,
      height: INSTAGRAM_HEIGHT,
      fit: 'cover', // This will crop the image to the target dimensions
      position: 'center' // Center the crop
    })
    .toFormat('jpeg', { quality: 90 })
    .toFile(destinationPath);

  // Remove the temporary file
  try {
    await fs.promises.unlink(sourcePath);
  } catch (error) {
    console.error('Error removing temporary file:', error);
  }

  return {
    fileName,
    width: INSTAGRAM_WIDTH,
    height: INSTAGRAM_HEIGHT
  };
}

/**
 * Gets the full path to a processed image file
 */
export function getImagePath(fileName: string): string {
  return path.join(UPLOADS_DIR, fileName);
}