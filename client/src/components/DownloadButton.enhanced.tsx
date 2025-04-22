import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2, Download, Copy, Share } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { createFFmpeg, fetchFile } from '@ffmpeg/ffmpeg';

// FFmpeg instance
const ffmpeg = createFFmpeg({
  log: true,
  corePath: 'https://unpkg.com/@ffmpeg/core@0.11.0/dist/ffmpeg-core.js',
});

interface ImageData {
  url: string;
  fileName?: string;
  type?: 'image' | 'video';
  isVideo?: boolean;
}

interface DownloadButtonProps {
  image: ImageData;
  title: string;
  caption: string;
  onDownloadComplete?: () => void;
}

export function DownloadButton({ image, title, caption, onDownloadComplete }: DownloadButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [ffmpegLoaded, setFfmpegLoaded] = useState(false);
  const { toast } = useToast();

  // Load FFmpeg on component mount
  useEffect(() => {
    const loadFFmpeg = async () => {
      if (!ffmpeg.isLoaded()) {
        try {
          await ffmpeg.load();
          setFfmpegLoaded(true);
        } catch (error) {
          console.error('Error loading FFmpeg:', error);
          toast({
            title: 'Error',
            description: 'Could not load video processing library. Video downloads may not include text overlay.',
            variant: 'destructive',
          });
        }
      } else {
        setFfmpegLoaded(true);
      }
    };
    
    loadFFmpeg();
    
    // Cleanup on unmount
    return () => {
      // No cleanup needed for ffmpeg as it's a singleton
    };
  }, [toast]);

  // Function to download image with text overlay
  const downloadImageWithText = async () => {
    try {
      setIsLoading(true);
      
      // Create a new image element
      const img = document.createElement('img');
      
      // Wait for the image to load
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load image'));
        img.crossOrigin = 'anonymous'; // Enable CORS
        img.src = image.url;
      });
      
      // Create canvas
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        throw new Error('Could not get canvas context');
      }
      
      // Set canvas size
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      
      // Draw image
      ctx.drawImage(img, 0, 0);
      
      // Add semi-transparent background at the bottom
      const textBgHeight = Math.round(canvas.height * 0.1); // 10% of the image height
      const fontSize = Math.round(textBgHeight * 0.6); // 60% of the background height
      
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.fillRect(0, canvas.height - textBgHeight, canvas.width, textBgHeight);
      
      // Add text
      ctx.fillStyle = 'white';
      ctx.font = `500 ${fontSize}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        title,
        canvas.width / 2,
        canvas.height - (textBgHeight / 2)
      );
      
      // Convert to data URL and download
      const dataUrl = canvas.toDataURL('image/png');
      const filename = image.fileName || `${title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.png`;
      
      const downloadLink = document.createElement('a');
      downloadLink.href = dataUrl;
      downloadLink.download = filename;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
      
      // Show success message
      toast({
        title: 'Success',
        description: 'Image downloaded successfully with text overlay!',
      });
      
      // Call the callback if provided
      if (onDownloadComplete) {
        onDownloadComplete();
      }
    } catch (error) {
      console.error('Error downloading image:', error);
      toast({
        title: 'Error',
        description: `Failed to download image: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Function to download video with text overlay using FFmpeg
  const downloadVideoWithFFmpeg = async () => {
    if (!ffmpegLoaded) {
      toast({
        title: 'Warning',
        description: 'Video processing library not loaded. Downloading original video...',
        variant: 'default',
      });
      downloadOriginalVideo();
      return;
    }
    
    try {
      setIsLoading(true);
      
      // Extract video format (WebM or MP4)
      const isWebM = image.url.toLowerCase().includes('.webm');
      const inputFormat = isWebM ? 'webm' : 'mp4';
      const inputFileName = `input.${inputFormat}`;
      const outputFileName = 'output.mp4';
      
      // Set progress handler
      ffmpeg.setProgress(({ ratio }) => {
        setProgress(Math.round(ratio * 100));
      });
      
      toast({
        title: 'Processing',
        description: 'Downloading video and preparing for conversion...',
      });
      
      // Fetch the video file
      const videoData = await fetchFile(image.url);
      
      // Write to FFmpeg's file system
      ffmpeg.FS('writeFile', inputFileName, videoData);
      
      // Add text overlay
      // Note: Text positioning and styling requires complex FFmpeg filters
      // This is a simplified version
      await ffmpeg.run(
        '-i', inputFileName,
        '-c:v', 'libx264',
        '-preset', 'fast',
        '-crf', '22',
        '-vf', `drawtext=text='${title}':fontcolor=white:fontsize=24:box=1:boxcolor=black@0.7:boxborderw=5:x=(w-text_w)/2:y=h-th-10`,
        '-c:a', 'aac',
        '-b:a', '128k',
        outputFileName
      );
      
      // Read the output file
      const data = ffmpeg.FS('readFile', outputFileName);
      
      // Create download link
      const blob = new Blob([data.buffer], { type: 'video/mp4' });
      const url = URL.createObjectURL(blob);
      const downloadLink = document.createElement('a');
      downloadLink.href = url;
      
      // Use original filename if available, otherwise create one from title
      const filename = image.fileName || `${title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.mp4`;
      downloadLink.download = filename;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
      
      // Clean up
      URL.revokeObjectURL(url);
      ffmpeg.FS('unlink', inputFileName);
      ffmpeg.FS('unlink', outputFileName);
      
      toast({
        title: 'Success',
        description: 'Video processed and downloaded successfully!',
      });
      
      // Call the callback if provided
      if (onDownloadComplete) {
        onDownloadComplete();
      }
    } catch (error) {
      console.error('Error processing video:', error);
      toast({
        title: 'Error',
        description: `Video processing failed: ${error instanceof Error ? error.message : 'Unknown error'}. Trying direct download...`,
        variant: 'destructive',
      });
      
      // Fallback to direct download if FFmpeg fails
      downloadOriginalVideo();
    } finally {
      setIsLoading(false);
      setProgress(0);
    }
  };

  // Function to download original video without processing
  const downloadOriginalVideo = () => {
    try {
      setIsLoading(true);
      
      // Detect if it's a WebM file and give it the appropriate extension
      const isWebM = image.url.toLowerCase().includes('.webm');
      const extension = isWebM ? 'webm' : 'mp4';
      
      // Generate a filename
      const filename = image.fileName || `${title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.${extension}`;
      
      // Create download link
      const downloadLink = document.createElement('a');
      downloadLink.href = image.url;
      downloadLink.download = filename;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
      
      toast({
        title: 'Success',
        description: `Original video downloaded as ${extension.toUpperCase()} file.`,
      });
      
      // Call the callback if provided
      if (onDownloadComplete) {
        onDownloadComplete();
      }
    } catch (error) {
      console.error('Error downloading video:', error);
      toast({
        title: 'Error',
        description: `Failed to download video: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Function to convert WebM to MP4
  const convertWebmToMp4 = async () => {
    if (!ffmpegLoaded) {
      toast({
        title: 'Warning',
        description: 'Video processing library not loaded. Downloading original video...',
        variant: 'default',
      });
      downloadOriginalVideo();
      return;
    }
    
    // Only proceed if it's a WebM file
    const isWebM = image.url.toLowerCase().includes('.webm');
    if (!isWebM) {
      downloadVideoWithFFmpeg();
      return;
    }
    
    try {
      setIsLoading(true);
      
      // Set progress handler
      ffmpeg.setProgress(({ ratio }) => {
        setProgress(Math.round(ratio * 100));
      });
      
      toast({
        title: 'Processing',
        description: 'Converting WebM to MP4...',
      });
      
      // Fetch the video file
      const videoData = await fetchFile(image.url);
      
      // Write to FFmpeg's file system
      ffmpeg.FS('writeFile', 'input.webm', videoData);
      
      // Convert WebM to MP4
      await ffmpeg.run(
        '-i', 'input.webm',
        '-c:v', 'libx264',
        '-preset', 'fast',
        '-crf', '22',
        '-c:a', 'aac',
        '-b:a', '128k',
        'output.mp4'
      );
      
      // Read the output file
      const data = ffmpeg.FS('readFile', 'output.mp4');
      
      // Create download link
      const blob = new Blob([data.buffer], { type: 'video/mp4' });
      const url = URL.createObjectURL(blob);
      const downloadLink = document.createElement('a');
      downloadLink.href = url;
      
      // Use original filename if available, otherwise create one from title
      const filename = image.fileName 
        ? image.fileName.replace('.webm', '.mp4') 
        : `${title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.mp4`;
      
      downloadLink.download = filename;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
      
      // Clean up
      URL.revokeObjectURL(url);
      ffmpeg.FS('unlink', 'input.webm');
      ffmpeg.FS('unlink', 'output.mp4');
      
      toast({
        title: 'Success',
        description: 'WebM video converted to MP4 and downloaded successfully!',
      });
      
      // Call the callback if provided
      if (onDownloadComplete) {
        onDownloadComplete();
      }
    } catch (error) {
      console.error('Error converting WebM to MP4:', error);
      toast({
        title: 'Error',
        description: `Conversion failed: ${error instanceof Error ? error.message : 'Unknown error'}. Downloading original WebM file...`,
        variant: 'destructive',
      });
      
      // Fallback to direct download if FFmpeg fails
      downloadOriginalVideo();
    } finally {
      setIsLoading(false);
      setProgress(0);
    }
  };

  // Function to copy caption text to clipboard
  const copyCaption = async () => {
    try {
      await navigator.clipboard.writeText(caption);
      toast({
        title: 'Success',
        description: 'Caption copied to clipboard!',
      });
    } catch (error) {
      console.error('Error copying caption:', error);
      toast({
        title: 'Error',
        description: 'Failed to copy caption to clipboard.',
        variant: 'destructive',
      });
    }
  };

  // Combined function for "Share Your Creative Voice"
  const shareCreativeVoice = async () => {
    setIsLoading(true);
    
    try {
      // First, download the media
      if (image.isVideo || image.type === 'video') {
        // For videos, check if it's WebM first
        const isWebM = image.url.toLowerCase().includes('.webm');
        if (isWebM) {
          await convertWebmToMp4();
        } else {
          await downloadVideoWithFFmpeg();
        }
      } else {
        // For images
        await downloadImageWithText();
      }
      
      // Then copy the caption
      setTimeout(() => {
        copyCaption();
      }, 500);
    } catch (error) {
      console.error('Error in shareCreativeVoice:', error);
      toast({
        title: 'Error',
        description: `An error occurred: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Button 
      onClick={shareCreativeVoice}
      disabled={isLoading}
      className="w-full mt-4"
    >
      {isLoading ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          {progress > 0 ? `Processing (${progress}%)` : 'Processing...'}
        </>
      ) : (
        <>
          <Share className="mr-2 h-4 w-4" />
          Share Your Creative Voice
        </>
      )}
    </Button>
  );
}