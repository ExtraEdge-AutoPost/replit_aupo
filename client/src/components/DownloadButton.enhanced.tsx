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
    if (ffmpegLoaded || ffmpegLoading) {
      console.log(`loadFFmpegIfNeeded called but already ${ffmpegLoaded ? 'loaded' : 'loading'}. Exiting.`);
      return ffmpegLoaded;
    }
    console.log("loadFFmpegIfNeeded: Setting loading state to true.");
    setFfmpegLoading(true);
    let fontLoadedSuccessfully = false; // Track font loading status

    try {
      toast({ title: "Initializing", description: "Loading video processor..." });
      console.log("loadFFmpegIfNeeded: Attempting to load FFmpeg core...");
      await ffmpeg.load(FFMPEG_CONFIG);
      console.log("loadFFmpegIfNeeded: FFmpeg core loaded successfully.");

      // Set up progress tracking
      // Define a type for the progress event object (based on ffmpeg.wasm documentation/examples)
      type FFmpegProgressEvent = { progress: number; time: number };
      ffmpeg.on('progress', (progress: FFmpegProgressEvent) => {
        console.log("FFmpeg Progress:", progress);
        // Ensure progress.progress is a number between 0 and 1
        const ratio = typeof progress.progress === 'number' ? Math.max(0, Math.min(1, progress.progress)) : 0;
        setDownloadProgress(Math.round(ratio * 100));
      });

      // Load the font file
      try {
        toast({ title: "Initializing", description: "Loading font file..." });
        console.log("loadFFmpegIfNeeded: Attempting to fetch font from:", FONT_URL);
        const fontDataFetched = await fetchFile(FONT_URL);
        const fontData = fontDataFetched instanceof Uint8Array ? fontDataFetched : new Uint8Array(0);
        if (fontData.length === 0) {
          console.warn("loadFFmpegIfNeeded: Fetched font data was empty or not a Uint8Array.");
          throw new Error("Font data invalid"); // Treat as error
        }
        console.log(`loadFFmpegIfNeeded: Font fetched (${fontData.byteLength} bytes), writing to virtual FS:`, FONT_FILENAME);
        await ffmpeg.writeFile(FONT_FILENAME, fontData);
        console.log("loadFFmpegIfNeeded: Font written successfully.");
        fontLoadedSuccessfully = true; // Mark font as loaded
      } catch (fontError) {
        console.error('loadFFmpegIfNeeded: Error loading or writing font file:', fontError);
        toast({
          title: "Font Error",
          description: "Failed to load font for video text. Text overlay may not work.", // Adjusted message
          variant: "default" // Use default instead of warning/destructive
        });
        // Do not set ffmpegLoaded to true if font fails, but allow FFmpeg core to be considered loaded
        // We will still set ffmpegLoading to false in the finally block.
      }

      // Only set fully loaded if FFmpeg core AND font loaded
      if (fontLoadedSuccessfully) {
          console.log("loadFFmpegIfNeeded: FFmpeg core and font loaded. Setting loaded state.");
          setFfmpegLoaded(true);
          toast({ title: "Ready", description: "Video processor initialized." });
      } else {
          console.warn("loadFFmpegIfNeeded: FFmpeg core loaded, but font failed. Proceeding without full readiness.");
          // We don't set ffmpegLoaded to true here, but loading is finished.
      }
      
      console.log("loadFFmpegIfNeeded: Setting loading state to false (end of try block).");
      setFfmpegLoading(false); 
      return true; // Return true because FFmpeg core loaded, even if font didn't

    } catch (error) {
      console.error('loadFFmpegIfNeeded: Error loading FFmpeg core:', error);
      toast({
        title: "Initialization Error",
        description: "Failed to load video processing library",
        variant: "destructive"
      });
      console.log("loadFFmpegIfNeeded: Setting loading state to false (catch block).");
      setFfmpegLoading(false);
      return false;
    }
    // Removed finally block as loading state is set in both try (success/partial success) and catch paths
  }, [ffmpegLoaded, ffmpegLoading, toast]);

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

      // --- Text Overlay Enhancements ---

      // 1. Calculate dimensions for the background box and text
      const maxBgWidth = targetWidth * 0.9; // 90% width like in UI
      const fontSize = Math.max(16, Math.round(targetHeight * 0.04)); // Adjust font size relative to height
      const lineHeight = fontSize * 1.3; // Line height for multiline text
      const xPadding = Math.round(fontSize * 0.7); // Horizontal padding inside the box
      const yPadding = Math.round(fontSize * 0.4); // Vertical padding inside the box
      const textMaxWidth = maxBgWidth - 2 * xPadding; // Max width for text *inside* the padding

      // 2. Prepare text: split by newlines and perform word wrapping
      ctx.font = `500 ${fontSize}px 'Roboto', sans-serif`; // Set font *before* measuring text
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const inputLines = overlayText.split('\n');
      const wrappedLines: string[] = [];

      inputLines.forEach(inputLine => {
        if (inputLine === '') { // Handle empty lines (explicit newlines)
          wrappedLines.push('');
          return;
        }
        const words = inputLine.split(' ');
        let currentLine = '';
        for (let n = 0; n < words.length; n++) {
          const testLine = currentLine + words[n] + (n === words.length - 1 ? '' : ' '); // Don't add space for last word
          const metrics = ctx.measureText(testLine);
          const testWidth = metrics.width;
          if (testWidth > textMaxWidth && n > 0) {
            wrappedLines.push(currentLine.trim()); // Add the previous line
            currentLine = words[n] + ' '; // Start new line
          } else {
            currentLine = testLine; // Add word to current line
          }
        }
        wrappedLines.push(currentLine.trim()); // Add the last line
      });
      
      const numLines = wrappedLines.length;
      const totalTextHeight = numLines * lineHeight;

      // 3. Calculate background box dimensions and position
      const textBgHeight = totalTextHeight + 2 * yPadding;
      const bgWidth = maxBgWidth; // Use the 90% width
      const bgX = (targetWidth - bgWidth) / 2; // Center the background box
      const bgY = targetHeight - textBgHeight - yPadding; // Position from bottom, adjust slightly for visual balance

      // 4. Draw semi-transparent background
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)'; // Match UI style
      ctx.beginPath();
      // Create a rounded rectangle path (optional, but matches UI better)
      const cornerRadius = 8; 
      ctx.moveTo(bgX + cornerRadius, bgY);
      ctx.lineTo(bgX + bgWidth - cornerRadius, bgY);
      ctx.quadraticCurveTo(bgX + bgWidth, bgY, bgX + bgWidth, bgY + cornerRadius);
      ctx.lineTo(bgX + bgWidth, bgY + textBgHeight - cornerRadius);
      ctx.quadraticCurveTo(bgX + bgWidth, bgY + textBgHeight, bgX + bgWidth - cornerRadius, bgY + textBgHeight);
      ctx.lineTo(bgX + cornerRadius, bgY + textBgHeight);
      ctx.quadraticCurveTo(bgX, bgY + textBgHeight, bgX, bgY + textBgHeight - cornerRadius);
      ctx.lineTo(bgX, bgY + cornerRadius);
      ctx.quadraticCurveTo(bgX, bgY, bgX + cornerRadius, bgY);
      ctx.closePath();
      ctx.fill();


      // 5. Draw the text lines
      ctx.fillStyle = 'white';
      const startY = bgY + yPadding + (lineHeight / 2); // Start drawing from top padding + half line height

      wrappedLines.forEach((line, index) => {
        const currentY = startY + index * lineHeight;
        // Draw text centered horizontally within the entire canvas width
        ctx.fillText(line, targetWidth / 2, currentY, textMaxWidth); 
      });

      // --- End Text Overlay Enhancements ---

      // Trigger download
      const dataUrl = canvas.toDataURL('image/png'); // Use PNG for transparency support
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
    setIsDownloading(true);

    try {
      // Ensure FFmpeg is loaded
      const isLoaded = await loadFFmpegIfNeeded();
      if (!isLoaded) {
        // Check if only the font failed
        if (ffmpeg.loaded && !ffmpegLoaded) { // Access internal loaded state if needed, or rely on toast message
          toast({ title: "Initialization Issue", description: "Font failed to load, cannot add text overlay.", variant: "destructive" });
        } else {
          toast({ title: "Initialization Error", description: "Video processor failed to load.", variant: "destructive" });
        }
        throw new Error('Video processor not fully ready.');
      }

      toast({ title: "Preparing", description: "Getting video details..." });

      // --- 1. Get Video Dimensions --- 
      let videoWidth = 1280; // Default width 
      let videoHeight = 720; // Default height
      try {
        const videoElement = document.createElement('video');
        videoElement.preload = 'metadata'; // Only load metadata
        await new Promise<void>((resolve, reject) => {
          videoElement.onloadedmetadata = () => {
            videoWidth = videoElement.videoWidth;
            videoHeight = videoElement.videoHeight;
            console.log(`Video dimensions detected: ${videoWidth}x${videoHeight}`);
            resolve();
          };
          videoElement.onerror = (e) => {
            console.warn("Could not get video dimensions from element, using defaults.", e);
            reject(new Error("Failed to load video metadata"));
          };
          videoElement.src = mediaUrl;
        });
      } catch (dimError) {
          console.warn("Falling back to default video dimensions due to error:", dimError);
          toast({ title: "Warning", description: "Could not get video dimensions, using defaults for overlay.", variant: "default" });
      }

      // Fetch video data
      toast({ title: "Downloading", description: "Fetching video data..." });
      console.log("Fetching video from:", mediaUrl);
      const videoDataFetched = await fetchFile(mediaUrl); // Use fetchFile utility
      if (!(videoDataFetched instanceof Uint8Array)) {
        throw new Error('Fetched video data is not in the expected format (Uint8Array).');
      }
      const videoData = videoDataFetched;
      console.log("Video data fetched, size:", videoData.byteLength);

      // Write to FFmpeg's virtual file system
      console.log("Writing video data to virtual FS:", inputFilename);
      await ffmpeg.writeFile(inputFilename, videoData);
      console.log("Video data written to virtual FS.");

      // --- 2. Generate ASS Subtitle --- 
      toast({ title: "Processing", description: "Generating text overlay..." });

      // Create a temporary canvas context for text measurement (similar to image overlay)
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error("Failed to create measurement context");

      // Calculate layout based on *video* dimensions
      const maxBgWidth = videoWidth * 0.9;
      const fontSize = Math.max(16, Math.round(videoHeight * 0.04));
      const lineHeight = fontSize * 1.3;
      const xPadding = Math.round(fontSize * 0.7);
      const yPadding = Math.round(fontSize * 0.4);
      const textMaxWidth = maxBgWidth - 2 * xPadding;

      ctx.font = `500 ${fontSize}px 'Roboto', sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const inputLines = overlayText.split('\n');
      const wrappedLines: string[] = [];
      inputLines.forEach(inputLine => {
        if (inputLine === '') {
          wrappedLines.push(''); return;
        }
        const words = inputLine.split(' ');
        let currentLine = '';
        for (let n = 0; n < words.length; n++) {
          const testLine = currentLine + words[n] + (n === words.length - 1 ? '' : ' ');
          const metrics = ctx.measureText(testLine);
          const testWidth = metrics.width;
          if (testWidth > textMaxWidth && n > 0) {
            wrappedLines.push(currentLine.trim());
            currentLine = words[n] + ' ';
          } else {
            currentLine = testLine;
          }
        }
        wrappedLines.push(currentLine.trim());
      });

      const numLines = wrappedLines.length;
      const totalTextHeight = numLines * lineHeight;
      const textBgHeight = totalTextHeight + 2 * yPadding;
      const bgWidth = maxBgWidth;
      const bgX = (videoWidth - bgWidth) / 2;
      const bgY = videoHeight - textBgHeight - yPadding;

      // ASS Style Definition (approximating the visual)
      // Note: ASS uses its own units and syntax. This is an approximation.
      // Colors are in &HBBGGRR format (hex)
      const assFontSize = Math.round(fontSize * 0.9); // Adjust mapping if needed
      const assOutline = 1;
      const assShadow = 1;
      const assPrimaryColour = "&HFFFFFF"; // White text
      const assSecondaryColour = "&HFFFFFF"; // Karaoke effect color (unused here)
      const assOutlineColour = "&H000000"; // Black outline
      const assBackColour = "&H80000000"; // Shadow/Background (black with alpha - &HAABBGGRR)
      const assAlignment = 5; // 5 = Middle Center alignment
      const assMarginV = yPadding; // Vertical margin from bottom edge
      const assEncoding = 0; // Plain ASCII/UTF-8

      // ASS Text Content (escape ASS special chars if necessary: {, }, \, #)
      // Add \N for newlines between wrapped lines
      const assText = wrappedLines.map(line => line.replace(/\{/g, '\\{').replace(/\}/g, '\\}').replace(/\\/g, '\\')).join('\\N');
      
      const assContent = `
[Script Info]
Title: Overlay Subtitles
ScriptType: v4.00+
PlayResX: ${videoWidth}
PlayResY: ${videoHeight}
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: OverlayStyle,Roboto,${assFontSize},${assPrimaryColour},${assSecondaryColour},${assOutlineColour},${assBackColour},0,0,0,0,100,100,0,0,1,${assOutline},${assShadow},${assAlignment},0,0,${assMarginV},${assEncoding}

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 0,0:00:00.00,99:59:59.99,OverlayStyle,,0,0,0,,${assText}
`;

      const assFilename = 'overlay.ass';
      console.log("Writing ASS data to virtual FS:", assFilename);
      await ffmpeg.writeFile(assFilename, assContent);
      console.log("ASS data written.");

      // --- 3. Modify FFmpeg Command --- 
      toast({ title: "Processing", description: "Adding text overlay to video..." });

      const outputFilename = `${sanitizedFilename}_overlay.mp4`;
      const ffmpegCommand = [
        '-i', inputFilename,
        // Use the subtitles filter instead of drawtext
        '-vf', `subtitles=${assFilename}`,
        '-c:v', 'libx264',
        '-preset', 'fast',
        '-crf', '23',
        '-profile:v', 'baseline',
        '-level', '3.0',
        '-pix_fmt', 'yuv420p',
        '-c:a', 'aac',
        '-b:a', '128k',
        '-movflags', '+faststart',
        outputFilename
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
          await ffmpeg.deleteFile(assFilename); // Also delete the ASS file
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
  }, [mediaUrl, overlayText, sanitizedFilename, loadFFmpegIfNeeded, copyCaption, toast, inputFilename, ffmpegLoaded]); // Added ffmpegLoaded and mediaType dependencies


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
  const handleDownload = async () => { // Make async
    if (isDownloading || ffmpegLoading) {
        console.log("handleDownload: Already downloading or loading, exiting.");
        return; 
    }

    if (mediaType === 'image') {
      console.log("handleDownload: Media type is image, calling downloadImageWithOverlay.");
      await downloadImageWithOverlay(); // Make sure to await if it becomes async internally
    } else if (mediaType === 'video') {
        console.log("handleDownload: Media type is video.");
        // Check if FFmpeg core needs loading or is currently loading
        if (!ffmpegLoaded && !ffmpegLoading) {
            console.log("handleDownload: FFmpeg not loaded and not loading, calling loadFFmpegIfNeeded.");
            toast({ title: "Please wait", description: "Initializing video processor...", variant: "default" });
            const loadedCore = await loadFFmpegIfNeeded(); // Await the loading process
            
            // Check ffmpegLoaded state AFTER loading attempt. It's only true if core AND font succeeded.
            if (ffmpegLoaded) { 
                 console.log("handleDownload: FFmpeg core and font ready after loading. Calling processAndDownloadVideo.");
                 await processAndDownloadVideo();
            } else if (loadedCore) {
                 // Core loaded, but font failed (ffmpegLoaded remained false)
                 console.error("handleDownload: FFmpeg core loaded, but font failed. Cannot proceed with text overlay.");
                 toast({ title: "Initialization Issue", description: "Font failed to load, cannot add text overlay.", variant: "destructive" });
            } else {
                // Core failed to load (loadFFmpegIfNeeded returned false)
                console.error("handleDownload: loadFFmpegIfNeeded failed to load FFmpeg core.");
                // Toast about core failure is already shown inside loadFFmpegIfNeeded's catch block
            }
        } else if (ffmpegLoading) {
             console.log("handleDownload: FFmpeg is currently loading, waiting is required.");
             toast({ title: "Initializing", description: "Video processor is still loading...", variant: "default" });
             // Button is already disabled, so just inform the user
        } else if (ffmpegLoaded) {
            // FFmpeg core and font are loaded and ready
            console.log("handleDownload: FFmpeg already loaded and ready. Calling processAndDownloadVideo.");
            await processAndDownloadVideo();
        } else {
            // This case: ffmpegLoading is false, but ffmpegLoaded is also false
            // This means the initial load attempt finished but the font failed.
             console.error("handleDownload: FFmpeg core might be loaded but font isn't (ffmpegLoaded is false). Cannot proceed.");
             toast({ title: "Initialization Issue", description: "Video processor ready, but font missing for text overlay.", variant: "destructive" });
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