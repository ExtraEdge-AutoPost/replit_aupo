import sharp from 'sharp';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';

// Media processing constants
const INSTAGRAM = {
  WIDTH: 1080,
  HEIGHT: 1350, // 4:5 aspect ratio for portrait images
  DEFAULT_VIDEO_HEIGHT: 1920 // 16:9 aspect ratio for videos
};

const UPLOADS_DIR = path.join(process.cwd(), 'uploads');
const VIDEO_EXTENSIONS = ['.mp4', '.mov', '.webm', '.avi', '.mkv'];
const JPEG_QUALITY = 90;

// Interface for processed media result
interface ProcessedMedia {
  fileName: string;
  width: number;
  height: number;
  duration?: number;
  isVideo: boolean;
}

/**
 * Ensure uploads directory exists
 */
function ensureUploadsDirectoryExists(): void {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

/**
 * Determine if a file is a video based on extension
 * @param filePath Path to the file
 * @returns True if file extension indicates a video
 */
function isVideo(filePath: string): boolean {
  const extension = path.extname(filePath).toLowerCase();
  return VIDEO_EXTENSIONS.includes(extension);
}

/**
 * Clean up temporary file
 * @param filePath Path to temporary file
 */
async function cleanupTempFile(filePath: string, fileType: string = 'file'): Promise<void> {
  try {
    await fs.promises.unlink(filePath);
  } catch (error) {
    console.error(`Error removing temporary ${fileType}:`, error);
  }
}

/**
 * Process video file
 * @param sourcePath Path to source video
 * @returns ProcessedMedia object for the video
 */
async function processVideoFile(sourcePath: string): Promise<ProcessedMedia> {
  const extension = path.extname(sourcePath);
  const fileName = `${uuidv4()}${extension}`;
  const destinationPath = path.join(UPLOADS_DIR, fileName);
  
  // Copy the video file to uploads directory
  await fs.promises.copyFile(sourcePath, destinationPath);
  
  // Clean up temporary file
  await cleanupTempFile(sourcePath, 'video');
  
  return {
    fileName,
    width: INSTAGRAM.WIDTH,
    height: INSTAGRAM.DEFAULT_VIDEO_HEIGHT,
    isVideo: true,
    duration: 0  // Placeholder - would need ffprobe to get actual duration
  };
}

/**
 * Process image file
 * @param sourcePath Path to source image
 * @returns ProcessedMedia object for the image
 */
async function processImageFile(sourcePath: string): Promise<ProcessedMedia> {
  const fileName = `${uuidv4()}.jpg`;
  const destinationPath = path.join(UPLOADS_DIR, fileName);

  // Get image metadata to determine dimensions
  const metadata = await sharp(sourcePath).metadata();
  const originalWidth = metadata.width || INSTAGRAM.WIDTH;
  const originalHeight = metadata.height || INSTAGRAM.HEIGHT;

  // Process image with sharp
  await sharp(sourcePath)
    .rotate() // Auto-rotate based on EXIF orientation
    .toFormat('jpeg', { quality: JPEG_QUALITY })
    .toFile(destinationPath);

  // Clean up temporary file
  await cleanupTempFile(sourcePath, 'image');

  return {
    fileName,
    width: originalWidth,
    height: originalHeight,
    isVideo: false
  };
}

/**
 * Processes an uploaded file (image or video) and saves to uploads directory
 * @param sourcePath Path to the source file
 * @returns Processed media information
 */
export async function processImage(sourcePath: string): Promise<ProcessedMedia> {
  // Ensure uploads directory exists
  ensureUploadsDirectoryExists();
  
  // Determine if file is a video and process accordingly
  if (isVideo(sourcePath)) {
    return processVideoFile(sourcePath);
  } else {
    return processImageFile(sourcePath);
  }
}

/**
 * Gets the full path to a media file in the uploads directory
 * @param fileName The name of the file
 * @returns Full path to the file
 */
export function getImagePath(fileName: string): string {
  return path.join(UPLOADS_DIR, fileName);
}

/**
 * Extracts the filename from a media URL
 * @param url URL or path to the media file
 * @returns Extracted filename or null if URL is invalid
 */
export function getFilenameFromUrl(url: string): string | null {
  if (!url) return null;
  
  // Extract filename from URL path
  const filename = url.split('/').pop();
  return filename || null;
}

/**
 * List all files in the uploads directory
 * @returns Array of filenames or empty array if error
 */
function listUploadsDirectory(): string[] {
  try {
    return fs.readdirSync(UPLOADS_DIR);
  } catch (error) {
    console.error('Error reading uploads directory:', error);
    return [];
  }
}

/**
 * Deletes a media file from the uploads directory
 * @param url The URL or filename of the media file
 * @returns True if file was deleted, false otherwise
 */
export async function deleteMediaFile(url: string): Promise<boolean> {
  try {
    console.log(`Deleting media file: ${url}`);
    
    // Extract filename from URL
    const filename = getFilenameFromUrl(url);
    
    if (!filename) {
      console.error(`Failed to extract filename from URL: ${url}`);
      return false;
    }
    
    const filePath = getImagePath(filename);
    
    // Verify file exists before attempting deletion
    const fileExists = fs.existsSync(filePath);
    
    if (fileExists) {
      await fs.promises.unlink(filePath);
      console.log(`Successfully deleted media file: ${filename}`);
      return true;
    } else {
      console.warn(`Media file not found: ${filename}`);
      console.log(`Available files: ${listUploadsDirectory().join(', ')}`);
      return false;
    }
  } catch (error) {
    console.error('Error deleting media file:', error);
    return false;
  }
}