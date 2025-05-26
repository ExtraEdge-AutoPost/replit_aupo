import { Router, Request, Response } from "express";
import { storage } from "../storage";
import { upload } from "../utils/multer-config";
import { processImage } from "../utils/image-processor";
import fs from 'fs';
import path from 'path';
import { exists } from "i18next";

const router = Router();

// API route for media upload (images and videos)
router.post('/upload-images', upload.array('images', 10), async (req: Request, res: Response) => {
  try {
    const files = req.files as Express.Multer.File[];
    
    if (!files || files.length === 0) {
      console.error("Upload error: No files provided."); // Added error log
      return res.status(400).json({ error: 'No files were uploaded.' });
    }
    
    console.log(`Received ${files.length} files for upload.`); // Added info log

    // Process each media file (image or video)
    const processedMedia = await Promise.all(
      files.map(async (file) => {
        try {
          console.log(`Processing file: ${file.originalname} (${file.mimetype})`); // Added info log
          const result = await processImage(file.path);
          console.log(`Successfully processed ${result.isVideo ? 'video' : 'image'}: ${result.fileName}`); // Added info log
          return {
            originalName: file.originalname,
            fileName: result.fileName,
            width: result.width,
            height: result.height,
            url: `/uploads/${result.fileName}`,
            isVideo: result.isVideo,
            duration: result.duration || null,
            type: result.isVideo ? 'video' : 'image'
          };
        } catch (error) {
          console.error(`Error processing file ${file.originalname}:`, error); 
          throw new Error(`Failed to process file ${file.originalname}: ${error instanceof Error ? error.message : String(error)}`);
        }
      })
    );
    
    console.log(`Successfully processed ${processedMedia.length} media files.`); // Added info log
    res.status(200).json({ 
      success: true, 
      count: processedMedia.length,
      images: processedMedia  // Keeping 'images' field for backward compatibility
    });
  } catch (error) {
    console.error('Error in /api/upload-images route:', error); // Enhanced log
    res.status(500).json({ 
      error: 'Failed to process uploaded files',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// API route for image change
router.post('/upload-change', upload.array('image', 1), async (req: Request, res: Response) => {
  try {
    const files = req.files as Express.Multer.File[];
    const prevImageUrl = req.body.prevImageUrl;
    const postId = Number(req.body.postId);
    const rootPath = process.cwd();
    const unlinkPath = path.join(rootPath, prevImageUrl);
    
    if (!files) {
      console.error("Upload error: No files provided upload change."); // Added error log
      return res.status(400).json({ error: 'No files were upload change.' });
    }
    console.log(`Received ${files.length} files for upload.`); // Added info log

    if(fs.existsSync(unlinkPath)){
      fs.unlink(unlinkPath, (err) => {
        if (err) throw new Error(`Failed to delete previous image: ${err.message}`);
      });
    }
    
    // Process each media file (image or video)
    const processedMedia = await Promise.all(
      files.map(async (file) => {
        try {
          console.log(`Processing file: ${file.originalname} (${file.mimetype})`); // Added info log
          const result = await processImage(file.path);
          await storage.updatePost(postId, {imageUrl: `/uploads/${result.fileName}`});
          console.log(`Successfully processed ${result.isVideo ? 'video' : 'image'}: ${result.fileName}`); // Added info log
          return {
            url: `/uploads/${result.fileName}`,
          };
        } catch (error) {
          console.error(`Error processing file ${file.originalname}:`, error); 
          throw new Error(`Failed to process file ${file.originalname}: ${error instanceof Error ? error.message : String(error)}`);
        }
      })
    );

    console.log(`Successfully processed ${processedMedia.length} media files.`); // Added info log
    res.status(200).json({ 
      success: true, 
      count: processedMedia.length,
      images: processedMedia  // Keeping 'images' field for backward compatibility
    });
  } catch (error) {
    console.error('Error in /api/upload-change route:', error); // Enhanced log
    res.status(500).json({ 
      error: 'Failed to process upload Change files',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router; 