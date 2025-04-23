import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useState } from "react";
// Import FFmpeg correctly for version 0.12.x
import { FFmpeg } from "@ffmpeg/ffmpeg";
// import { fetchFile } from "@ffmpeg/util"; // Removed problematic import

// Media type definition
type MediaType = 'image' | 'video';

// Props interface
interface DownloadButtonProps {
  mediaUrl: string;
  mediaType: MediaType;
  overlayText: string;
  caption: string;
  className?: string;
}

// Create FFmpeg instance for version 0.12.x
const ffmpeg = new FFmpeg();

// Main component
export default function DownloadButton({
  mediaUrl,
  mediaType,
  overlayText,
  caption,
  className = ""
}: DownloadButtonProps) {
  const { toast } = useToast();
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [ffmpegLoaded, setFfmpegLoaded] = useState(false);

  // Load FFmpeg only if needed for video conversion
  useEffect(() => {
    if (mediaType === 'video' && !ffmpegLoaded) {
      const loadFFmpeg = async () => {
        try {
          // Load FFmpeg with appropriate configuration for v0.12.x
          await ffmpeg.load({
            coreURL: 'https://unpkg.com/@ffmpeg/core@0.12.3/dist/ffmpeg-core.js',
            wasmURL: 'https://unpkg.com/@ffmpeg/core@0.12.3/dist/ffmpeg-core.wasm',
            workerURL: 'https://unpkg.com/@ffmpeg/core@0.12.3/dist/ffmpeg-core.worker.js'
          });
          
          // Set up progress tracking
          ffmpeg.on('progress', (progress) => {
            setDownloadProgress(Math.round(progress.progress * 100));
          });
          
          setFfmpegLoaded(true);
        } catch (error) {
          console.error('Error loading FFmpeg:', error);
          toast({
            title: "Error",
            description: "Failed to load video processing library",
            variant: "destructive"
          });
        }
      };
      
      loadFFmpeg();
    }
  }, [mediaType, ffmpegLoaded, toast]);

  // Function to copy caption to clipboard
  const copyCaption = async () => {
    try {
      await navigator.clipboard.writeText(caption);
      toast({
        title: "Success!",
        description: "Caption copied to clipboard"
      });
    } catch (error) {
      console.error('Error copying caption:', error);
      toast({
        title: "Error",
        description: "Failed to copy caption to clipboard",
        variant: "destructive"
      });
    }
  };

  // Check if file is WebM video
  const isWebM = (url: string): boolean => {
    return url.toLowerCase().endsWith('.webm');
  };

  // Extract filename from URL
  const getFilenameFromUrl = (url: string): string => {
    const urlParts = url.split('/');
    return urlParts[urlParts.length - 1];
  };

  // Download image with text overlay
  const downloadImageWithOverlay = async () => {
    try {
      setIsDownloading(true);
      
      // Create image element to load the source image
      const img = new Image();
      img.crossOrigin = 'anonymous';
      
      // Wait for image to load
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = mediaUrl;
      });
      
      // Create canvas for drawing
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        throw new Error('Could not get canvas context');
      }
      
      // Set canvas dimensions
      canvas.width = img.width;
      canvas.height = img.height;
      
      // Draw image
      ctx.drawImage(img, 0, 0);
      
      // Add semi-transparent background at the bottom
      const textBgHeight = Math.round(canvas.height * 0.1); // 10% of image height
      const fontSize = Math.round(textBgHeight * 0.6); // 60% of background height
      
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.fillRect(0, canvas.height - textBgHeight, canvas.width, textBgHeight);
      
      // Add text
      ctx.fillStyle = 'white';
      ctx.font = `500 ${fontSize}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        overlayText,
        canvas.width / 2,
        canvas.height - (textBgHeight / 2)
      );
      
      // Convert to data URL and download
      const dataUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${overlayText.replace(/[^a-z0-9]/gi, '_').toLowerCase() || 'image'}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      
      // Copy caption to clipboard
      await copyCaption();
      
      toast({
        title: "Success!",
        description: "Image downloaded with text overlay"
      });
    } catch (error) {
      console.error('Error downloading image:', error);
      toast({
        title: "Error",
        description: "Failed to download image with overlay",
        variant: "destructive"
      });
    } finally {
      setIsDownloading(false);
    }
  };

  // Convert WebM to MP4 and download
  const convertAndDownloadVideo = async () => {
    try {
      setIsDownloading(true);
      
      if (!ffmpegLoaded) {
        // Load FFmpeg with appropriate configuration for v0.12.x
        await ffmpeg.load({
          coreURL: 'https://unpkg.com/@ffmpeg/core@0.12.3/dist/ffmpeg-core.js',
          wasmURL: 'https://unpkg.com/@ffmpeg/core@0.12.3/dist/ffmpeg-core.wasm',
          workerURL: 'https://unpkg.com/@ffmpeg/core@0.12.3/dist/ffmpeg-core.worker.js'
        });
        
        // Set up progress tracking
        ffmpeg.on('progress', (progress) => {
          setDownloadProgress(Math.round(progress.progress * 100));
        });
        
        setFfmpegLoaded(true);
      }
      
      // Get the video file
      const filename = getFilenameFromUrl(mediaUrl);
      const videoResponse = await fetch(mediaUrl);
      const videoData = await videoResponse.arrayBuffer();
      
      // Write to FFmpeg's virtual file system for v0.12.x
      // await ffmpeg.writeFile('input.webm', await fetchFile(mediaUrl)); // Removed line using fetchFile
      // Write directly using the ArrayBuffer for v0.12.x
      await ffmpeg.writeFile('input.webm', new Uint8Array(videoData));
      
      toast({
        title: "Processing",
        description: "Converting video to MP4 format..."
      });
      
      // Run FFmpeg conversion for v0.12.x
      await ffmpeg.exec([
        '-i', 'input.webm',
        '-c:v', 'libx264',
        '-preset', 'fast',
        '-crf', '22',
        '-c:a', 'aac',
        '-b:a', '128k',
        'output.mp4'
      ]);
      
      // Get the resulting file for v0.12.x
      const data = await ffmpeg.readFile('output.mp4');
      
      // Create download link - in v0.12.x, the data is already a Uint8Array
      const blob = new Blob([data], { type: 'video/mp4' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${overlayText.replace(/[^a-z0-9]/gi, '_').toLowerCase() || 'converted-video'}.mp4`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      
      // Clean up
      URL.revokeObjectURL(url);
      // For v0.12.x, we don't need to manually unlink files
      
      // Copy caption to clipboard
      await copyCaption();
      
      toast({
        title: "Success!",
        description: "Video converted and downloaded successfully"
      });
    } catch (error) {
      console.error('Error converting video:', error);
      toast({
        title: "Error",
        description: "Failed to convert and download video",
        variant: "destructive"
      });
    } finally {
      setIsDownloading(false);
      setDownloadProgress(0);
    }
  };

  // Download regular video without conversion
  const downloadRegularVideo = async () => {
    try {
      setIsDownloading(true);
      
      // Just download the original video file
      const a = document.createElement('a');
      a.href = mediaUrl;
      a.download = `${overlayText.replace(/[^a-z0-9]/gi, '_').toLowerCase() || 'video'}.mp4`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      
      // Copy caption to clipboard
      await copyCaption();
      
      toast({
        title: "Success!",
        description: "Video downloaded successfully"
      });
    } catch (error) {
      console.error('Error downloading video:', error);
      toast({
        title: "Error",
        description: "Failed to download video",
        variant: "destructive"
      });
    } finally {
      setIsDownloading(false);
    }
  };

  // Main download function - determines which download method to use
  const handleDownload = async () => {
    if (isDownloading) return;
    
    try {
      if (mediaType === 'image') {
        await downloadImageWithOverlay();
      } else if (mediaType === 'video') {
        if (isWebM(mediaUrl)) {
          await convertAndDownloadVideo();
        } else {
          await downloadRegularVideo();
        }
      }
    } catch (error) {
      console.error('Download error:', error);
      toast({
        title: "Error",
        description: "Failed to download media",
        variant: "destructive"
      });
      setIsDownloading(false);
    }
  };

  return (
    <div className={className}>
      <Button 
        onClick={handleDownload}
        disabled={isDownloading}
        className="bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 transition-all duration-200 shadow-md hover:shadow-lg"
      >
        {isDownloading ? (
          <>
            {downloadProgress > 0 ? `Processing ${downloadProgress}%` : "Processing..."}
          </>
        ) : (
          <>
            <svg className="w-4 h-4 mr-2" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="7 10 12 15 17 10"></polyline>
              <line x1="12" y1="15" x2="12" y2="3"></line>
            </svg>
            Download with Text
          </>
        )}
      </Button>
    </div>
  );
}