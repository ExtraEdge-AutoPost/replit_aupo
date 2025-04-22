import { Router } from 'express';
import ffmpeg from 'fluent-ffmpeg';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { Readable } from 'stream';

const router = Router();

// Process video and add text overlay
router.post('/process', async (req, res) => {
  try {
    const { videoUrl, text } = req.body;
    
    if (!videoUrl || !text) {
      return res.status(400).json({ error: 'Video URL and text are required' });
    }

    // Create temp directory if it doesn't exist
    const tempDir = path.join(__dirname, '../temp');
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir);
    }

    // Generate unique filenames
    const inputPath = path.join(tempDir, `${uuidv4()}.mp4`);
    const outputPath = path.join(tempDir, `${uuidv4()}.mp4`);

    // Download video
    await downloadFile(videoUrl, inputPath);

    // Process video with ffmpeg
    await new Promise((resolve, reject) => {
      ffmpeg(inputPath)
        .videoFilters([
          {
            filter: 'drawtext',
            options: {
              text: text,
              fontsize: 24,
              fontcolor: 'white',
              x: '(w-text_w)/2',
              y: 'h-th-10',
              box: 1,
              boxcolor: 'black@0.5',
              boxborderw: 5
            }
          }
        ])
        .output(outputPath)
        .on('end', () => resolve(null))
        .on('error', reject)
        .run();
    });

    // Stream processed video back to client
    const stat = fs.statSync(outputPath);
    res.writeHead(200, {
      'Content-Type': 'video/mp4',
      'Content-Length': stat.size
    });

    const readStream = fs.createReadStream(outputPath);
    readStream.pipe(res);

    // Cleanup temp files after streaming
    readStream.on('end', () => {
      fs.unlinkSync(inputPath);
      fs.unlinkSync(outputPath);
    });

  } catch (error) {
    console.error('Error processing video:', error);
    res.status(500).json({ error: 'Failed to process video' });
  }
});

// Helper function to download file
async function downloadFile(url: string, outputPath: string): Promise<void> {
  const response = await fetch(url);
  const fileStream = fs.createWriteStream(outputPath);
  
  if (!response.body) {
    throw new Error('No response body');
  }
  
  await new Promise((resolve, reject) => {
    Readable.fromWeb(response.body)
      .pipe(fileStream)
      .on('finish', resolve)
      .on('error', reject);
  });
}

export default router; 