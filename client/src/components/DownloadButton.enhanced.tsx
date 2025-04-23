import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { FFmpeg } from "@ffmpeg/ffmpeg";
import { fetchFile } from '@ffmpeg/util'; // Import fetchFile

// Constants for FFmpeg configuration
const FFMPEG_CONFIG = {
  coreURL: 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm/ffmpeg-core.js',
  wasmURL: 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm/ffmpeg-core.wasm',
  // Note: workerURL might not be strictly necessary with newer versions but kept for compatibility
};

// Font URL (using a common Google Font)
const FONT_URL = 'https://raw.githubusercontent.com/google/fonts/main/apache/roboto/Roboto-Regular.ttf';
const FONT_FILENAME = 'Roboto-Regular.ttf'; // Filename in FFmpeg's virtual FS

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
 * - Video downloads with text overlay and format conversion (if needed)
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
  const [ffmpegLoading, setFfmpegLoading] = useState(false); // Track loading state

  // Memoized helpers
  const sanitizedFilename = useMemo(() =>
    overlayText.replace(/[^a-z0-9]/gi, '_').toLowerCase() || 'media',
    [overlayText]
  );

  // Extract filename and extension from mediaUrl
  const inputFilename = useMemo(() => mediaUrl.split('/').pop() || `input.${mediaType}`, [mediaUrl, mediaType]);
  // const inputExtension = useMemo(() => inputFilename.split('.').pop() || (mediaType === 'video' ? 'mp4' : 'png'), [inputFilename, mediaType]);


  // Load FFmpeg when needed for video processing
  const loadFFmpegIfNeeded = useCallback(async () => {
    if (ffmpegLoaded || ffmpegLoading) return ffmpegLoaded; // Return true if already loaded/loading
    setFfmpegLoading(true);

    try {
      toast({ title: "Initializing", description: "Loading video processor..." });
      console.log("Loading FFmpeg with config:", FFMPEG_CONFIG);
      await ffmpeg.load(FFMPEG_CONFIG);
      console.log("FFmpeg loaded successfully.");

      // Set up progress tracking
      ffmpeg.on('progress', (progress) => {
        console.log("FFmpeg Progress:", progress);
        // Ensure progress.progress is a number between 0 and 1
        const ratio = typeof progress.progress === 'number' ? Math.max(0, Math.min(1, progress.progress)) : 0;
        setDownloadProgress(Math.round(ratio * 100));
      });

      // Load the font file
      try {
        toast({ title: "Initializing", description: "Loading font file..." });
        console.log("Fetching font from:", FONT_URL);
        const fontDataFetched = await fetchFile(FONT_URL);
        // Ensure fontData is Uint8Array
        const fontData = fontDataFetched instanceof Uint8Array ? fontDataFetched : new Uint8Array(0); 
        if (fontData.length === 0) {
          console.warn("Fetched font data was empty or not a Uint8Array after conversion.");
          // Handle case where font data is not usable
        }
        console.log("Font fetched, writing to virtual FS:", FONT_FILENAME);
        await ffmpeg.writeFile(FONT_FILENAME, fontData);
        console.log("Font written successfully.");
      } catch (fontError) {
        console.error('Error loading or writing font file:', fontError);
        toast({
          title: "Font Error",
          description: "Failed to load font for video text. Proceeding without text.",
          variant: "destructive"
        });
        // Decide if you want to proceed without the font or stop
        // For now, we'll let it proceed, but drawtext will likely fail without a font
      }


      setFfmpegLoaded(true);
      setFfmpegLoading(false);
      toast({ title: "Ready", description: "Video processor initialized." });
      return true;
    } catch (error) {
      console.error('Error loading FFmpeg:', error);
      toast({
        title: "Initialization Error",
        description: "Failed to load video processing library",
        variant: "destructive"
      });
      setFfmpegLoading(false);
      return false;
    }
  }, [ffmpegLoaded, ffmpegLoading, toast]); // Add ffmpegLoading dependency

  // Initialize FFmpeg for video processing if needed
  useEffect(() => {
    if (mediaType === 'video' && !ffmpegLoaded && !ffmpegLoading) {
      loadFFmpegIfNeeded();
    }
    // Cleanup function to terminate FFmpeg if component unmounts while loading/processing
    return () => {
        // Check if FFmpeg is running and terminate if necessary
        // Note: ffmpeg.wasm doesn't have a direct 'isRunning' check easily exposed here
        // or a standard 'terminate' that works reliably across all scenarios without potential state issues.
        // Consider carefully if termination is needed and how to implement it safely.
        // For now, we rely on the user not navigating away during processing.
    };
  }, [mediaType, ffmpegLoaded, ffmpegLoading, loadFFmpegIfNeeded]); // Add ffmpegLoading dependency

  /**
   * Copy caption to clipboard
   */
  const copyCaption = useCallback(async () => {
    if (!caption) return; // Don't copy if caption is empty
    try {
      await navigator.clipboard.writeText(caption);
      toast({
        title: "Copied!",
        description: "Caption copied to clipboard",
        duration: 2000 // Shorter duration for copy confirmation
      });
    } catch (error) {
      console.error('Error copying caption:', error);
      toast({
        title: "Copy Error",
        description: "Failed to copy caption",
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
      toast({ title: "Processing", description: "Adding text to image..." });

      // Load source image
      const img = new Image();
      img.crossOrigin = 'anonymous'; // Important for cross-origin images

      await new Promise((resolve, reject) => {
        img.onload = resolve;
        // Handle network errors or invalid image URLs
        img.onerror = (err) => reject(new Error(`Failed to load image: ${mediaUrl}. Error: ${err instanceof ErrorEvent ? err.message : 'Unknown image load error'}`));
        img.src = mediaUrl;
      });

      // Create canvas and context
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        throw new Error('Could not get 2D canvas context');
      }

      // Set canvas dimensions to match image
      // Limit canvas size to prevent memory issues with very large images
      const MAX_DIMENSION = 4096;
      let targetWidth = img.width;
      let targetHeight = img.height;

      if (targetWidth > MAX_DIMENSION || targetHeight > MAX_DIMENSION) {
          const ratio = Math.min(MAX_DIMENSION / targetWidth, MAX_DIMENSION / targetHeight);
          targetWidth = Math.round(targetWidth * ratio);
          targetHeight = Math.round(targetHeight * ratio);
          console.warn(`Image resized to ${targetWidth}x${targetHeight} for processing.`);
          toast({ title: "Note", description: "Image resized for processing.", variant: "default", duration: 3000 });
      }


      canvas.width = targetWidth;
      canvas.height = targetHeight;

      // Draw the image (potentially resized)
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

      // Calculate dimensions for text overlay based on target dimensions
      const textBgHeight = Math.max(30, Math.round(targetHeight * 0.08)); // Ensure minimum height
      const fontSize = Math.max(16, Math.round(textBgHeight * 0.5)); // Ensure minimum font size
      const padding = Math.round(fontSize * 0.5); // Padding around text

      // Add semi-transparent background for text
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)'; // Slightly less opaque
      ctx.fillRect(0, targetHeight - textBgHeight - padding * 2, targetWidth, textBgHeight + padding * 2); // Add padding to background

      // Add text
      ctx.fillStyle = 'white';
      ctx.font = `500 ${fontSize}px 'Roboto', sans-serif`; // Use Roboto, fallback to sans-serif
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Basic text wrapping (split by space)
      const words = overlayText.split(' ');
      let line = '';
      const lines = [];
      const maxWidth = targetWidth * 0.9; // Max width for text line

      for (let n = 0; n < words.length; n++) {
          const testLine = line + words[n] + ' ';
          const metrics = ctx.measureText(testLine);
          const testWidth = metrics.width;
          if (testWidth > maxWidth && n > 0) {
              lines.push(line.trim());
              line = words[n] + ' ';
          } else {
              line = testLine;
          }
      }
      lines.push(line.trim());

      // Calculate starting Y position to center lines vertically in the box
      const totalTextHeight = lines.length * fontSize; // Approx height, line spacing ignored for simplicity here
      let startY = targetHeight - padding - textBgHeight + (textBgHeight - totalTextHeight) / 2 + fontSize / 2; // Adjust for middle baseline

      // Draw each line
      for (let i = 0; i < lines.length; i++) {
          ctx.fillText(
              lines[i],
              targetWidth / 2,
              startY + i * fontSize // Simple line spacing
          );
      }


      // Convert to data URL and download
      const dataUrl = canvas.toDataURL('image/png');
      downloadFromUrl(dataUrl, `${sanitizedFilename}.png`);

      // Copy caption to clipboard
      await copyCaption();

      toast({
        title: "Success!",
        description: "Image downloaded with text overlay."
      });
    } catch (error) {
      console.error('Error downloading image:', error);
      toast({
        title: "Image Error",
        description: `Failed to process image: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive"
      });
    } finally {
      setIsDownloading(false);
    }
  }, [mediaUrl, overlayText, sanitizedFilename, copyCaption, toast]);

  /**
   * Convert Video, add text overlay, and download
   */
  const processAndDownloadVideo = useCallback(async () => {
    setDownloadProgress(0); // Reset progress

    try {
      setIsDownloading(true);

      // Ensure FFmpeg is loaded
      const isLoaded = await loadFFmpegIfNeeded();
      if (!isLoaded) {
        throw new Error('Video processor failed to load.');
      }

      // Fetch video data
      toast({ title: "Downloading", description: "Fetching video data..." });
      console.log("Fetching video from:", mediaUrl);
      const videoDataFetched = await fetchFile(mediaUrl); // Use fetchFile utility
      // Ensure videoData is Uint8Array
      if (!(videoDataFetched instanceof Uint8Array)) {
          throw new Error('Fetched video data is not in the expected format (Uint8Array).');
      }
      const videoData = videoDataFetched;
      console.log("Video data fetched, size:", videoData.byteLength);


      // Write to FFmpeg's virtual file system
      console.log("Writing video data to virtual FS:", inputFilename);
      await ffmpeg.writeFile(inputFilename, videoData);
      console.log("Video data written to virtual FS.");


      toast({
        title: "Processing",
        description: "Adding text overlay and preparing video..."
      });

      // --- FFmpeg Command ---
      const outputFilename = `${sanitizedFilename}_overlay.mp4`;
      const ffmpegCommand = [
        '-i', inputFilename,                   // Input file from virtual FS
        '-vf', `drawtext=text='${overlayText.replace(/'/g, "''")}':fontfile=${FONT_FILENAME}:fontsize=24:fontcolor=white:box=1:boxcolor=black@0.5:boxborderw=5:x=(w-text_w)/2:y=h-th-10`, // Draw text filter
        '-c:v', 'libx264',                  // Video codec (good compatibility)
        '-preset', 'fast',                 // Encoding speed vs compression tradeoff
        '-crf', '23',                       // Constant Rate Factor (quality, lower is better, 18-28 is common)
        '-profile:v', 'baseline',           // Baseline profile for wider compatibility
        '-level', '3.0',                    // Level for compatibility
        '-pix_fmt', 'yuv420p',              // Pixel format for compatibility
        '-c:a', 'aac',                      // Audio codec
        '-b:a', '128k',                     // Audio bitrate
        '-movflags', '+faststart',          // Optimize for web streaming
        outputFilename                      // Output file in virtual FS
      ];

      console.log("Executing FFmpeg command:", ffmpegCommand.join(' '));
      await ffmpeg.exec(ffmpegCommand);
      console.log("FFmpeg processing complete.");


      // Read the processed file
      console.log("Reading processed file from virtual FS:", outputFilename);
      const dataFetched = await ffmpeg.readFile(outputFilename);
      // Ensure data is Uint8Array
      if (!(dataFetched instanceof Uint8Array)) {
          throw new Error('Processed video data is not in the expected format (Uint8Array).');
      }
      const data = dataFetched;
      console.log("Processed file read, size:", data.byteLength);

      // Create and trigger download
      const blob = new Blob([data], { type: 'video/mp4' });
      const url = URL.createObjectURL(blob);
      downloadFromUrl(url, outputFilename); // Use the generated output filename

      // Clean up FFmpeg virtual file system and Object URL
      console.log("Cleaning up virtual FS and Object URL...");
      try {
          await ffmpeg.deleteFile(inputFilename);
          await ffmpeg.deleteFile(outputFilename);
          // We don't delete the font file, assuming it might be reused
      } catch (cleanupError) {
          console.warn("Minor error during FFmpeg FS cleanup:", cleanupError);
      }
      URL.revokeObjectURL(url);
      console.log("Cleanup complete.");


      // Copy caption to clipboard
      await copyCaption();

      toast({
        title: "Success!",
        description: "Video processed and downloaded successfully."
      });
    } catch (error) {
      console.error('Error processing video:', error);
      toast({
        title: "Video Processing Error",
        description: `Failed to process video: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive"
      });
    } finally {
      setIsDownloading(false);
      setDownloadProgress(0); // Reset progress on completion or error
    }
  }, [mediaUrl, overlayText, sanitizedFilename, loadFFmpegIfNeeded, copyCaption, toast, inputFilename]); // Added inputFilename


  /**
   * Helper function to trigger download from URL
   */
  const downloadFromUrl = (url: string, filename: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Main download handler
  const handleDownload = () => {
    if (isDownloading || ffmpegLoading) return; // Prevent multiple clicks

    if (mediaType === 'image') {
      downloadImageWithOverlay();
    } else if (mediaType === 'video') {
        if (!ffmpegLoaded) {
            toast({ title: "Please wait", description: "Video processor is initializing...", variant: "default" });
            loadFFmpegIfNeeded().then(loaded => {
                if (loaded) {
                    processAndDownloadVideo();
                }
            });
        } else {
            processAndDownloadVideo();
        }
    } else {
      console.warn('Unsupported media type:', mediaType);
      toast({ title: "Error", description: "Unsupported file type for download.", variant: "destructive" });
    }
  };

  return (
    <Button
      onClick={handleDownload}
      disabled={isDownloading || ffmpegLoading} // Disable while loading FFmpeg too
      className={`relative overflow-hidden ${className}`} // Added relative for progress bar positioning
    >
      {/* Progress Bar Overlay */}
      {(isDownloading || ffmpegLoading) && (
          <div
              className="absolute inset-0 bg-pink-700/50 transition-all duration-300 ease-linear"
              style={{ width: `${downloadProgress}%` }}
          />
      )}

      {/* Button Text */}
      <span className="relative z-10"> {/* Ensure text stays above progress bar */}
          {isDownloading
              ? `${downloadProgress > 0 ? `${downloadProgress}%` : 'Processing...'}`
              : ffmpegLoading
              ? 'Initializing...'
              : `Download ${mediaType === 'video' ? 'Video' : 'Image'} with Text`
          }
      </span>
    </Button>
  );
}