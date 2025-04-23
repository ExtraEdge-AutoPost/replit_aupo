import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { FFmpeg } from "@ffmpeg/ffmpeg";

// Constants for FFmpeg configuration
const FFMPEG_CONFIG = {
  coreURL: 'https://unpkg.com/@ffmpeg/core@0.12.3/dist/ffmpeg-core.js',
  wasmURL: 'https://unpkg.com/@ffmpeg/core@0.12.3/dist/ffmpeg-core.wasm',
  workerURL: 'https://unpkg.com/@ffmpeg/core@0.12.3/dist/ffmpeg-core.worker.js'
};

// Types
export type MediaType = 'image' | 'video';

interface DownloadButtonProps {
  mediaUrl: string;
  mediaType: MediaType;
  overlayText: string;
  caption: string;
  className?: string;
}

// Create singleton FFmpeg instance (shared across component instances)
const ffmpeg = new FFmpeg();

/**
 * Enhanced download button component that supports:
 * - Image downloads with watermark text overlay
 * - Video downloads with format conversion (WebM to MP4)
 * - Caption copying to clipboard
 */
export default function DownloadButton({
  mediaUrl,
  mediaType,
  overlayText,
  caption,
  className = ""
}: DownloadButtonProps) {
  // State
  const { toast } = useToast();
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [ffmpegLoaded, setFfmpegLoaded] = useState(false);

  // Memoized helpers
  const sanitizedFilename = useMemo(() => 
    overlayText.replace(/[^a-z0-9]/gi, '_').toLowerCase() || 'media',
    [overlayText]
  );

  const isWebM = useMemo(() => 
    mediaUrl.toLowerCase().endsWith('.webm'),
    [mediaUrl]
  );

  // Load FFmpeg when needed for video processing
  const loadFFmpegIfNeeded = useCallback(async () => {
    if (ffmpegLoaded) return true;
    
    try {
      await ffmpeg.load(FFMPEG_CONFIG);
      
      // Set up progress tracking
      ffmpeg.on('progress', (progress) => {
        setDownloadProgress(Math.round(progress.progress * 100));
      });
      
      setFfmpegLoaded(true);
      return true;
    } catch (error) {
      console.error('Error loading FFmpeg:', error);
      toast({
        title: "Error",
        description: "Failed to load video processing library",
        variant: "destructive"
      });
      return false;
    }
  }, [ffmpegLoaded, toast]);

  // Initialize FFmpeg for video processing if needed
  useEffect(() => {
    if (mediaType === 'video' && !ffmpegLoaded) {
      loadFFmpegIfNeeded();
    }
  }, [mediaType, ffmpegLoaded, loadFFmpegIfNeeded]);

  /**
   * Copy caption to clipboard
   */
  const copyCaption = useCallback(async () => {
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
  }, [caption, toast]);

  /**
   * Process and download image with text overlay
   */
  const downloadImageWithOverlay = useCallback(async () => {
    try {
      setIsDownloading(true);
      
      // Load source image
      const img = new Image();
      img.crossOrigin = 'anonymous';
      
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = mediaUrl;
      });
      
      // Create canvas and context
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        throw new Error('Could not get canvas context');
      }
      
      // Set canvas dimensions to match image
      canvas.width = img.width;
      canvas.height = img.height;
      
      // Draw the image
      ctx.drawImage(img, 0, 0);
      
      // Calculate dimensions for text overlay
      const textBgHeight = Math.round(canvas.height * 0.1);
      const fontSize = Math.round(textBgHeight * 0.6);
      
      // Add semi-transparent background for text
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
      downloadFromUrl(dataUrl, `${sanitizedFilename}.png`);
      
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
  }, [mediaUrl, overlayText, sanitizedFilename, copyCaption, toast]);

  /**
   * Convert WebM video to MP4 and download
   */
  const convertAndDownloadVideo = useCallback(async () => {
    try {
      setIsDownloading(true);
      
      // Ensure FFmpeg is loaded
      const isLoaded = await loadFFmpegIfNeeded();
      if (!isLoaded) {
        throw new Error('Failed to load FFmpeg');
      }
      
      // Fetch video data
      const videoResponse = await fetch(mediaUrl);
      const videoData = await videoResponse.arrayBuffer();
      
      // Write to FFmpeg's virtual file system
      await ffmpeg.writeFile('input.webm', new Uint8Array(videoData));
      
      toast({
        title: "Processing",
        description: "Converting video to MP4 format..."
      });
      
      // Run FFmpeg conversion with optimal settings
      await ffmpeg.exec([
        '-i', 'input.webm',
        '-c:v', 'libx264',
        '-preset', 'fast',
        '-crf', '22',
        '-c:a', 'aac',
        '-b:a', '128k',
        'output.mp4'
      ]);
      
      // Read the processed file
      const data = await ffmpeg.readFile('output.mp4');
      
      // Create and trigger download
      const blob = new Blob([data], { type: 'video/mp4' });
      const url = URL.createObjectURL(blob);
      downloadFromUrl(url, `${sanitizedFilename}.mp4`);
      
      // Clean up
      URL.revokeObjectURL(url);
      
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
  }, [mediaUrl, sanitizedFilename, loadFFmpegIfNeeded, copyCaption, toast]);

  /**
   * Download regular video without conversion
   */
  const downloadRegularVideo = useCallback(async () => {
    try {
      setIsDownloading(true);
      
      // Direct download of the original video
      downloadFromUrl(mediaUrl, `${sanitizedFilename}.mp4`);
      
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
  }, [mediaUrl, sanitizedFilename, copyCaption, toast]);

  /**
   * Helper function to create and trigger a download from a URL
   */
  const downloadFromUrl = useCallback((url: string, filename: string) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, []);

  /**
   * Main download handler - determines which download method to use
   */
  const handleDownload = useCallback(async () => {
    if (isDownloading) return;
    
    try {
      if (mediaType === 'image') {
        await downloadImageWithOverlay();
      } else if (mediaType === 'video') {
        if (isWebM) {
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
  }, [
    isDownloading, 
    mediaType, 
    isWebM, 
    downloadImageWithOverlay, 
    convertAndDownloadVideo, 
    downloadRegularVideo, 
    toast
  ]);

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
            <svg 
              className="w-4 h-4 mr-2" 
              xmlns="http://www.w3.org/2000/svg" 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="currentColor" 
              strokeWidth="2" 
              strokeLinecap="round" 
              strokeLinejoin="round"
            >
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