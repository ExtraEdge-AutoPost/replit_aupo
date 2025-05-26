import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';

// Create temporary upload directory if it doesn't exist
const UPLOAD_DIR = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Configure storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    // Generate a unique name to avoid filename collisions
    const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

// Filter for images and videos
const mediaFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  // Check if the file is an image or video
  if (file.mimetype.startsWith('image/') || file.mimetype.startsWith('video/')) {
    // Accept these common image and video formats
    if (file.originalname.match(/\.(jpg|jpeg|png|gif|webp|mp4|mov|webm|avi|mkv)$/i)) {
      return cb(null, true);
    }
  }
  
  return cb(new Error('Only image and video files are allowed!'));
};

// Multer upload configuration
export const upload = multer({
  storage: storage,
  fileFilter: mediaFilter,
  limits: {
    fileSize: 180 * 1024 * 1024, // Increased to 180MB to accommodate videos (3 min videos at good quality)
  }
});