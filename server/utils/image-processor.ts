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
 * Checks if a file is a video based on its extension
 */
function isVideo(filePath: string): boolean {
  const extension = path.extname(filePath).toLowerCase();
  return ['.mp4', '.mov', '.webm', '.avi', '.mkv'].includes(extension);
}

/**
 * Processes an uploaded file (image or video) and saves it to the uploads directory
 */
export async function processImage(
  sourcePath: string
): Promise<{ fileName: string; width: number; height: number; duration?: number; isVideo: boolean }> {
  // Check if the file is a video
  const isVideoFile = isVideo(sourcePath);
  
  if (isVideoFile) {
    // For videos, just copy the file to uploads directory with original extension
    const extension = path.extname(sourcePath);
    const fileName = `${uuidv4()}${extension}`;
    const destinationPath = path.join(UPLOADS_DIR, fileName);
    
    // Copy the video file
    await fs.promises.copyFile(sourcePath, destinationPath);
    
    // Delete the temporary file
    try {
      await fs.promises.unlink(sourcePath);
    } catch (error) {
      console.error('Error removing temporary video file:', error);
    }
    
    // For videos, we use default dimensions since we can't easily extract them
    // In a production app, you'd use ffmpeg or a similar tool to get video metadata
    return {
      fileName,
      width: 1080,  // Default width
      height: 1920, // Default height (16:9 aspect ratio)
      isVideo: true,
      duration: 0  // Placeholder (would need ffprobe to get actual duration)
    };
  } else {
    // Process image file
    const fileName = `${uuidv4()}.jpg`;
    const destinationPath = path.join(UPLOADS_DIR, fileName);

    // Get image metadata to preserve original dimensions
    const metadata = await sharp(sourcePath).metadata();
    const originalWidth = metadata.width || INSTAGRAM_WIDTH;
    const originalHeight = metadata.height || INSTAGRAM_HEIGHT;

    // Use sharp to process the image while maintaining original dimensions
    await sharp(sourcePath)
      .rotate() // Auto-rotate based on EXIF orientation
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
      width: originalWidth,
      height: originalHeight,
      isVideo: false
    };
  }
}

/**
 * Gets the full path to a processed media file
 */
export function getImagePath(fileName: string): string {
  return path.join(UPLOADS_DIR, fileName);
}

/**
 * Extracts the filename from a media URL
 */
export function getFilenameFromUrl(url: string): string | null {
  if (!url) return null;
  
  // The URL might be a relative path like '/uploads/filename.jpg'
  // or just 'filename.jpg'. We need to extract just the filename.
  const filename = url.split('/').pop();
  return filename || null;
}

/**
 * Deletes a media file from the uploads directory
 * @param url The URL or filename of the media file
 * @returns True if file was deleted, false otherwise
 */
export async function deleteMediaFile(url: string): Promise<boolean> {
  try {
    console.log(`deleteMediaFile called with URL: ${url}`);
    
    // Extract filename from URL if it's a URL
    const filename = getFilenameFromUrl(url);
    console.log(`Extracted filename: ${filename}`);
    
    if (!filename) {
      console.error(`Failed to extract filename from URL: ${url}`);
      return false;
    }
    
    const filePath = getImagePath(filename);
    console.log(`Full file path: ${filePath}`);
    
    // Check if uploads directory exists and is accessible
    const uploadsDir = path.join(process.cwd(), 'uploads');
    console.log(`Uploads directory: ${uploadsDir}`);
    console.log(`Uploads directory exists: ${fs.existsSync(uploadsDir)}`);
    
    // Check if file exists before attempting to delete
    const fileExists = fs.existsSync(filePath);
    console.log(`File exists: ${fileExists}`);
    
    if (fileExists) {
      await fs.promises.unlink(filePath);
      console.log(`✅ Successfully deleted media file: ${filename}`);
      return true;
    } else {
      console.warn(`⚠️ Media file not found: ${filename}`);
      
      // List files in uploads directory for debugging
      try {
        const files = fs.readdirSync(uploadsDir);
        console.log(`Files in uploads directory: ${files.join(', ')}`);
      } catch (dirError) {
        console.error('Error reading uploads directory:', dirError);
      }
      
      return false;
    }
  } catch (error) {
    console.error('Error deleting media file:', error);
    return false;
  }
}