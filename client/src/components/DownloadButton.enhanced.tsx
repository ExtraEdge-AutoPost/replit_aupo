import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { FFmpeg } from "@ffmpeg/ffmpeg";
import { fetchFile } from "@ffmpeg/util";
import { useTranslation } from "react-i18next";

// Constants for FFmpeg configuration
const FFMPEG_CONFIG = {
  // Using local files we copied from node_modules
  coreURL: "/ffmpeg/ffmpeg-core.js",
  wasmURL: "/ffmpeg/ffmpeg-core.wasm",
  // Set a shorter timeout value for initialization
  promptTimeout: 5000, // 5 seconds timeout
};

// We'll skip using fonts to reduce complexity
const FONT_FILENAME = "default-font.ttf";

// Types
export type MediaType = "image" | "video";

interface DownloadButtonProps {
  mediaUrl: string;
  mediaType: MediaType;
  overlayText: string;
  caption: string;
  className?: string;
}

// Create singleton FFmpeg instance
const ffmpeg = new FFmpeg();

/**
 * Enhanced download button component that supports:
 * - Image downloads with watermark text overlay
 * - Video downloads with text overlay and format conversion
 * - Caption copying to clipboard
 */
export default function DownloadButton({
  mediaUrl,
  mediaType,
  overlayText,
  caption,
  className = "",
}: DownloadButtonProps) {
  // State
  const { toast } = useToast();
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [ffmpegLoaded, setFfmpegLoaded] = useState(false);
  const [ffmpegLoading, setFfmpegLoading] = useState(false);
  const { t } = useTranslation("postPreview");

  // Memoized helpers
  const sanitizedFilename = useMemo(
    () => overlayText.replace(/[^a-z0-9]/gi, "_").toLowerCase() || "media",
    [overlayText],
  );

  const inputFilename = useMemo(
    () => mediaUrl.split("/").pop() || `input.${mediaType}`,
    [mediaUrl, mediaType],
  );

  // Load FFmpeg when needed for video processing
  const loadFFmpegIfNeeded = useCallback(async () => {
    // If already loaded or loading, return the current state
    if (ffmpegLoaded) {
      console.log("FFmpeg already fully loaded");
      return true;
    }

    if (ffmpegLoading) {
      console.log("FFmpeg is currently loading, waiting...");
      return false; // Don't allow duplicate initialization
    }

    console.log("Starting FFmpeg initialization");
    setFfmpegLoading(true);

    try {
      toast({
        title: "Initializing",
        description: "Loading video processor...",
        duration: 3000,
      });

      // Add timeout to prevent endless hanging
      const timeoutPromise = new Promise<boolean>((_, reject) => {
        setTimeout(
          () =>
            reject(
              new Error("FFmpeg initialization timed out after 10 seconds"),
            ),
          10000,
        );
      });

      // Load FFmpeg with timeout
      const loadPromise = ffmpeg.load(FFMPEG_CONFIG).then(() => true);

      // Race between loading and timeout
      await Promise.race([loadPromise, timeoutPromise]);

      console.log("FFmpeg core loaded successfully");

      // Set up progress tracking
      type FFmpegProgressEvent = { progress: number; time: number };
      ffmpeg.on("progress", (progress: FFmpegProgressEvent) => {
        const ratio =
          typeof progress.progress === "number"
            ? Math.max(0, Math.min(1, progress.progress))
            : 0;
        setDownloadProgress(Math.round(ratio * 100));
      });

      // Mark FFmpeg as successfully loaded
      setFfmpegLoaded(true);
      toast({
        title: "Ready",
        description: "Video processor initialized successfully",
        duration: 2000,
      });

      return true;
    } catch (error) {
      console.error("FFmpeg initialization failed:", error);
      toast({
        title: "Video Processing Error",
        description:
          "Could not initialize video processor. Try downloading without effects.",
        variant: "destructive",
        duration: 5000,
      });
      return false;
    } finally {
      // Always mark loading as complete, regardless of success or failure
      setFfmpegLoading(false);
    }
  }, [ffmpegLoaded, ffmpegLoading, toast]);

  // Initialize FFmpeg for video processing if needed
  useEffect(() => {
    if (mediaType === "video" && !ffmpegLoaded && !ffmpegLoading) {
      loadFFmpegIfNeeded();
    }
    // No cleanup needed - we're using a singleton FFmpeg instance
  }, [mediaType, ffmpegLoaded, ffmpegLoading, loadFFmpegIfNeeded]);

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
        duration: 2000,
      });
    } catch (error) {
      console.error("Error copying caption:", error);
      toast({
        title: "Copy Error",
        description: "Failed to copy caption",
        variant: "destructive",
      });
    }
  }, [caption, toast]);

  /**
   * Process and download image with text overlay
   */
  const downloadImageWithOverlay = useCallback(async () => {
    try {
      setIsDownloading(true);
      toast({
        title: "Processing",
        description: "Adding text to image...",
      });

      // Load source image
      const img = new Image();
      img.crossOrigin = "anonymous"; // Important for cross-origin images

      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = (err) =>
          reject(new Error(`Failed to load image: ${mediaUrl}`));
        img.src = mediaUrl;
      });

      // Create canvas and context
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");

      if (!ctx) {
        throw new Error("Could not get 2D canvas context");
      }

      // Set canvas dimensions (limit size for large images)
      const MAX_DIMENSION = 4096;
      let targetWidth = img.width;
      let targetHeight = img.height;

      if (targetWidth > MAX_DIMENSION || targetHeight > MAX_DIMENSION) {
        const ratio = Math.min(
          MAX_DIMENSION / targetWidth,
          MAX_DIMENSION / targetHeight,
        );
        targetWidth = Math.round(targetWidth * ratio);
        targetHeight = Math.round(targetHeight * ratio);
        toast({
          title: "Note",
          description: "Image resized for processing.",
          variant: "default",
          duration: 3000,
        });
      }

      canvas.width = targetWidth;
      canvas.height = targetHeight;

      // Draw the image
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

      // Calculate text dimensions
      const maxBgWidth = targetWidth * 0.9;
      const fontSize = Math.max(16, Math.round(targetHeight * 0.04));
      const lineHeight = fontSize * 1.3;
      const xPadding = Math.round(fontSize * 0.7);
      const yPadding = Math.round(fontSize * 0.4);
      const textMaxWidth = maxBgWidth - 2 * xPadding;

      // Prepare text with word wrapping
      ctx.font = `500 ${fontSize}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const inputLines = overlayText.split("\n");
      const wrappedLines: string[] = [];

      inputLines.forEach((inputLine) => {
        if (inputLine === "") {
          wrappedLines.push("");
          return;
        }

        const words = inputLine.split(" ");
        let currentLine = "";

        for (let n = 0; n < words.length; n++) {
          const testLine =
            currentLine + words[n] + (n === words.length - 1 ? "" : " ");
          const metrics = ctx.measureText(testLine);
          const testWidth = metrics.width;

          if (testWidth > textMaxWidth && n > 0) {
            wrappedLines.push(currentLine.trim());
            currentLine = words[n] + " ";
          } else {
            currentLine = testLine;
          }
        }

        wrappedLines.push(currentLine.trim());
      });

      const numLines = wrappedLines.length;
      const totalTextHeight = numLines * lineHeight;

      // Calculate background box dimensions
      const textBgHeight = totalTextHeight + 2 * yPadding;
      const bgWidth = maxBgWidth;
      const bgX = (targetWidth - bgWidth) / 2;
      const bgY = targetHeight - textBgHeight - yPadding;

      // Draw semi-transparent background
      ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
      ctx.beginPath();

      // Create a rounded rectangle
      const cornerRadius = 8;
      ctx.moveTo(bgX + cornerRadius, bgY);
      ctx.lineTo(bgX + bgWidth - cornerRadius, bgY);
      ctx.quadraticCurveTo(
        bgX + bgWidth,
        bgY,
        bgX + bgWidth,
        bgY + cornerRadius,
      );
      ctx.lineTo(bgX + bgWidth, bgY + textBgHeight - cornerRadius);
      ctx.quadraticCurveTo(
        bgX + bgWidth,
        bgY + textBgHeight,
        bgX + bgWidth - cornerRadius,
        bgY + textBgHeight,
      );
      ctx.lineTo(bgX + cornerRadius, bgY + textBgHeight);
      ctx.quadraticCurveTo(
        bgX,
        bgY + textBgHeight,
        bgX,
        bgY + textBgHeight - cornerRadius,
      );
      ctx.lineTo(bgX, bgY + cornerRadius);
      ctx.quadraticCurveTo(bgX, bgY, bgX + cornerRadius, bgY);
      ctx.closePath();
      ctx.fill();

      // Draw the text lines
      ctx.fillStyle = "white";
      const startY = bgY + yPadding + lineHeight / 2;

      wrappedLines.forEach((line, index) => {
        const currentY = startY + index * lineHeight;
        ctx.fillText(line, targetWidth / 2, currentY, textMaxWidth);
      });

      // Trigger download
      const dataUrl = canvas.toDataURL("image/png");
      downloadFromUrl(dataUrl, `${sanitizedFilename}.png`);

      // Copy caption to clipboard
      await copyCaption();

      toast({
        title: "Success!",
        description: "Image downloaded with text overlay.",
      });
    } catch (error) {
      console.error("Error downloading image:", error);
      toast({
        title: "Image Error",
        description: `Failed to process image: ${error instanceof Error ? error.message : "Unknown error"}`,
        variant: "destructive",
      });
    } finally {
      setIsDownloading(false);
    }
  }, [mediaUrl, overlayText, sanitizedFilename, copyCaption, toast]);

  /**
   * Convert Video, add text overlay, and download
   */
  const processAndDownloadVideo = useCallback(async () => {
    setDownloadProgress(0);
    setIsDownloading(true);

    try {
      // First, attempt direct download for immediate feedback
      const performDirectDownload = async () => {
        toast({
          title: "Simple Download",
          description: "Starting download without processing...",
          duration: 3000,
        });

        // Create a download link for the original video
        const link = document.createElement("a");
        link.href = mediaUrl;
        link.download = `${sanitizedFilename}.mp4`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        // Copy the caption anyway
        await copyCaption();

        toast({
          title: "Download Started",
          description: "Video downloaded without processing.",
          duration: 3000,
        });
      };

      // Try to load FFmpeg with a timeout
      const isLoaded = await loadFFmpegIfNeeded();

      // If FFmpeg failed to load, just use the direct download
      if (!isLoaded) {
        await performDirectDownload();
        setIsDownloading(false);
        return;
      }

      toast({ title: "Preparing", description: "Getting video details..." });

      // Get video dimensions
      let videoWidth = 1280; // Default width
      let videoHeight = 720; // Default height

      try {
        const videoElement = document.createElement("video");
        videoElement.preload = "metadata";

        await new Promise<void>((resolve, reject) => {
          videoElement.onloadedmetadata = () => {
            videoWidth = videoElement.videoWidth;
            videoHeight = videoElement.videoHeight;
            console.log(`Video dimensions: ${videoWidth}x${videoHeight}`);
            resolve();
          };

          videoElement.onerror = () => {
            console.warn("Could not get video dimensions, using defaults.");
            reject(new Error("Failed to load video metadata"));
          };

          videoElement.src = mediaUrl;
        });
      } catch (error) {
        console.warn("Using default video dimensions:", error);
        toast({
          title: "Warning",
          description: "Using default dimensions for overlay.",
          variant: "default",
        });
      }

      // Fetch video data
      toast({ title: "Downloading", description: "Fetching video data..." });
      console.log("Fetching video from:", mediaUrl);
      const videoData = await fetchFile(mediaUrl);

      if (!(videoData instanceof Uint8Array)) {
        throw new Error("Video data format error");
      }

      console.log("Video data fetched, size:", videoData.byteLength);

      // Write to FFmpeg's virtual file system
      console.log("Writing video to virtual filesystem:", inputFilename);
      await ffmpeg.writeFile(inputFilename, videoData);
      console.log("Video data written successfully");

      // Generate text overlay
      toast({ title: "Processing", description: "Generating text overlay..." });

      // Create a canvas context for text measurement
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");

      if (!ctx) throw new Error("Failed to create measurement context");

      // Calculate layout based on video dimensions
      const maxTextWidth = videoWidth * 0.9;
      const fontSize = Math.max(16, Math.round(videoHeight * 0.04));

      ctx.font = `500 ${fontSize}px sans-serif`;

      // Word wrap the overlay text
      const inputLines = overlayText.split("\n");
      const wrappedLines: string[] = [];

      inputLines.forEach((inputLine) => {
        if (inputLine === "") {
          wrappedLines.push("");
          return;
        }

        const words = inputLine.split(" ");
        let currentLine = "";

        for (let n = 0; n < words.length; n++) {
          const testLine =
            currentLine + words[n] + (n === words.length - 1 ? "" : " ");
          const metrics = ctx.measureText(testLine);
          const testWidth = metrics.width;

          if (testWidth > maxTextWidth && n > 0) {
            wrappedLines.push(currentLine.trim());
            currentLine = words[n] + " ";
          } else {
            currentLine = testLine;
          }
        }

        wrappedLines.push(currentLine.trim());
      });

      // Prepare text for FFmpeg
      const multilineText = wrappedLines.join("\\n");
      const escapedText = multilineText.replace(/'/g, "'\\''");

      // Process video with FFmpeg
      toast({
        title: "Processing",
        description: "Adding text overlay to video...",
      });

      const outputFilename = `${sanitizedFilename}_overlay.mp4`;

      // Define text overlay parameters
      const drawtextFilter = [
        `fontsize=${fontSize}`,
        `text='${escapedText}'`,
        `fontcolor=white`,
        `box=1`,
        `boxcolor=black@0.7`,
        `boxborderw=${Math.round(fontSize * 0.5)}`,
        `x=(w-text_w)/2`,
        `y=h-text_h-${Math.round(fontSize * 0.5)}`,
      ].join(":");

      // Build and execute FFmpeg command with a simpler approach for better compatibility
      const ffmpegCommand = [
        "-i",
        inputFilename,
        "-vf",
        `drawtext=${drawtextFilter}`,
        "-c:v",
        "libx264",
        "-preset",
        "ultrafast", // Use ultrafast preset to reduce processing time
        "-crf",
        "28", // Use a higher CRF (more compression) for faster processing
        "-pix_fmt",
        "yuv420p",
        "-c:a",
        "copy", // Copy audio to avoid processing issues
        outputFilename,
      ];

      console.log("Executing FFmpeg command - this may take some time");
      try {
        // Run FFmpeg with a timeout
        const ffmpegPromise = ffmpeg.exec(ffmpegCommand);

        // Set a timeout for the FFmpeg command
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(
            () =>
              reject(new Error("FFmpeg processing timed out after 30 seconds")),
            30000,
          );
        });

        // Race between FFmpeg processing and timeout
        await Promise.race([ffmpegPromise, timeoutPromise]);
        console.log("FFmpeg processing complete");
      } catch (ffmpegError) {
        console.error("FFmpeg processing failed:", ffmpegError);
        // Fallback to direct download if FFmpeg processing fails
        toast({
          title: "Processing Error",
          description:
            "Video processing failed, using direct download instead.",
          variant: "destructive",
          duration: 3000,
        });

        // Perform direct download as fallback
        await performDirectDownload();
        return;
      }

      // Read the processed file
      console.log("Reading processed file:", outputFilename);
      const processedData = await ffmpeg.readFile(outputFilename);

      if (!(processedData instanceof Uint8Array)) {
        throw new Error("Processed video data format error");
      }

      console.log("Processed file read, size:", processedData.byteLength);

      // Create and trigger download
      const blob = new Blob([processedData], { type: "video/mp4" });
      const url = URL.createObjectURL(blob);
      downloadFromUrl(url, outputFilename);

      // Clean up FFmpeg virtual file system
      try {
        await ffmpeg.deleteFile(inputFilename);
        await ffmpeg.deleteFile(outputFilename);
      } catch (cleanupError) {
        console.warn("Error during cleanup:", cleanupError);
      }

      URL.revokeObjectURL(url);

      // Copy caption to clipboard
      await copyCaption();

      toast({
        title: "Success!",
        description: "Video processed and downloaded successfully.",
      });
    } catch (error) {
      console.error("Error processing video:", error);
      toast({
        title: "Video Processing Error",
        description: `Failed to process: ${error instanceof Error ? error.message : "Unknown error"}`,
        variant: "destructive",
      });
    } finally {
      setIsDownloading(false);
      setDownloadProgress(0);
    }
  }, [
    mediaUrl,
    overlayText,
    sanitizedFilename,
    inputFilename,
    loadFFmpegIfNeeded,
    copyCaption,
    toast,
  ]);

  /**
   * Helper function to trigger download from URL
   */
  const downloadFromUrl = (url: string, filename: string) => {
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Main download handler
  const handleDownload = async () => {
    console.log(`Download button clicked. isDownloading=${isDownloading}`);

    // Prevent multiple simultaneous downloads
    if (isDownloading) {
      toast({
        title: "In Progress",
        description: "Download already in progress",
        duration: 2000,
      });
      return;
    }

    // Handle image download
    if (mediaType === "image") {
      console.log("Downloading image with overlay");
      await downloadImageWithOverlay();
      return;
    }

    // Handle video download
    console.log("Starting video download process");
    await processAndDownloadVideo();
  };

  // Determine button text based on state
  const getButtonText = () => {
    if (ffmpegLoading) return t("userPost.buttons.download.initializing");
    if (isDownloading)
      return downloadProgress > 0
        ? `${downloadProgress}%`
        : t("userPost.buttons.download.processing");

    const mediaLabel = t(`userPost.buttons.download.mediaType.${mediaType}`); // mediaType: 'video' | 'image'
    return t("userPost.buttons.download.downloadWithText", { mediaType: mediaLabel });
  };

  return (
    <Button
      onClick={handleDownload}
      disabled={isDownloading || ffmpegLoading}
      className={`relative overflow-hidden ${className}`}
    >
      {/* Progress Bar Overlay */}
      {isDownloading && (
        <div
          className="absolute inset-0 bg-pink-700/50 transition-all duration-300 ease-linear"
          style={{ width: `${downloadProgress}%` }}
        />
      )}

      {/* Button Text */}
      <span className="relative z-10">{getButtonText()}</span>
    </Button>
  );
}
