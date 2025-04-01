import { type Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { upload } from "./utils/multer-config";
import { processImage, getImagePath } from "./utils/image-processor";

export async function registerRoutes(app: Express): Promise<Server> {

  // API route for image upload
  app.post('/api/upload-images', upload.array('images', 10), async (req: Request, res: Response) => {
    try {
      const files = req.files as Express.Multer.File[];
      
      if (!files || files.length === 0) {
        return res.status(400).json({ error: 'No files were uploaded.' });
      }
      
      // Process each image (crop to Instagram dimensions)
      const processedImages = await Promise.all(
        files.map(async (file) => {
          try {
            const result = await processImage(file.path);
            return {
              originalName: file.originalname,
              fileName: result.fileName,
              width: result.width,
              height: result.height,
              url: `/uploads/${result.fileName}`
            };
          } catch (error) {
            console.error(`Error processing image ${file.originalname}:`, error);
            throw error;
          }
        })
      );
      
      res.status(200).json({ 
        success: true, 
        count: processedImages.length,
        images: processedImages 
      });
    } catch (error) {
      console.error('Error in upload route:', error);
      res.status(500).json({ 
        error: 'Failed to process uploaded images',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // use storage to perform CRUD operations on the storage interface
  // e.g. storage.insertUser(user) or storage.getUserByUsername(username)

  const httpServer = createServer(app);

  return httpServer;
}
