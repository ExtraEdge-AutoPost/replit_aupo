import React, { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2, Download, Copy, Share } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

// We'll dynamically import FFmpeg when needed to reduce initial load time
let ffmpeg: any = null;
let ffmpegLoaded = false;

type MediaType = 'image' | 'video';

interface DownloadButtonProps {
  mediaUrl: string;
  mediaType: MediaType;
  overlayText: string;
  caption: string;
  className?: string;
}

export default function DownloadButton({
  mediaUrl,
  mediaType,
  overlayText,
  caption,
  className = ''
}: DownloadButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [conversionProgress, setConversionProgress] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { toast } = useToast();

  // Load FFmpeg for video processing when first needed
  const loadFFmpeg = async () => {
    if (!ffmpegLoaded) {
      try {
        setIsLoading(true);
        const ffmpegModule = await import('@ffmpeg/ffmpeg');
        // Access createFFmpeg from the module
        const { createFFmpeg } = ffmpegModule as any;
        ffmpeg = createFFmpeg({ log: true });
        await ffmpeg.load();
        ffmpegLoaded = true;
        return true;
      } catch (error) {
        console.error('Error loading FFmpeg:', error);
        toast({
          title: 'Error',
          description: 'Failed to load video processing library.',
          variant: 'destructive'
        });
        return false;
      } finally {
        setIsLoading(false);
      }
    }
    return true;
  };

  // Function to handle image download with text overlay
  const downloadImageWithText = async () => {
    try {
      setIsLoading(true);
      
      // Load the image
      const img = new Image();
      img.crossOrigin = 'anonymous'; // Handle CORS issues
      
      // Create a promise to wait for image load
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load image'));
        img.src = mediaUrl;
      });
      
      // Set up canvas
      const canvas = canvasRef.current!;
      const ctx = canvas.getContext('2d')!;
      
      // Set canvas dimensions to match image
      canvas.width = img.naturalWidth || img.width;
      canvas.height = img.naturalHeight || img.height;
      
      // Draw the image
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      
      // Add semi-transparent background for text at bottom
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
      
      toast({
        title: 'Success',
        description: 'Image downloaded with text overlay!',
      });
    } catch (error) {
      console.error('Error downloading image:', error);
      toast({
        title: 'Error',
        description: 'Failed to download image with text',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Function to handle video download with conversion if necessary
  const downloadVideo = async () => {
    try {
      setIsLoading(true);
      
      const isWebm = mediaUrl.includes('.webm') || mediaUrl.endsWith('webm');
      
      // If it's a WebM file, we need to convert it
      if (isWebm) {
        // Load FFmpeg if needed
        const success = await loadFFmpeg();
        if (!success) return;
        
        // Fetch the WebM video
        const ffmpegModule = await import('@ffmpeg/ffmpeg');
        // Access fetchFile from the module
        const { fetchFile } = ffmpegModule as any;
        const response = await fetch(mediaUrl);
        const videoData = await response.arrayBuffer();
        
        // Set up progress tracking
        ffmpeg.setProgress(({ ratio }: { ratio: number }) => {
          const percent = Math.round(ratio * 100);
          setConversionProgress(percent);
        });
        
        // Write to FFmpeg's virtual file system
        ffmpeg.FS('writeFile', 'input.webm', new Uint8Array(videoData));
        
        // Run FFmpeg conversion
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
        const a = document.createElement('a');
        a.href = url;
        a.download = `${overlayText.replace(/[^a-z0-9]/gi, '_').toLowerCase() || 'converted-video'}.mp4`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        
        // Clean up
        URL.revokeObjectURL(url);
        ffmpeg.FS('unlink', 'input.webm');
        ffmpeg.FS('unlink', 'output.mp4');
        
        toast({
          title: 'Success',
          description: 'Video converted to MP4 and downloaded!',
        });
      } else {
        // For regular videos, just download directly
        const a = document.createElement('a');
        a.href = mediaUrl;
        a.download = `${overlayText.replace(/[^a-z0-9]/gi, '_').toLowerCase() || 'video'}.mp4`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        
        toast({
          title: 'Success',
          description: 'Video downloaded successfully!',
        });
      }
    } catch (error) {
      console.error('Error downloading video:', error);
      toast({
        title: 'Error',
        description: 'Failed to download video',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
      setConversionProgress(0);
    }
  };

  // Function to copy caption to clipboard
  const copyCaption = async () => {
    try {
      await navigator.clipboard.writeText(caption);
      toast({
        title: 'Copied!',
        description: 'Caption copied to clipboard',
      });
    } catch (error) {
      console.error('Error copying caption:', error);
      toast({
        title: 'Error',
        description: 'Failed to copy caption to clipboard',
        variant: 'destructive'
      });
    }
  };

  // Function to handle both download and copy in one action
  const shareCreativeVoice = async () => {
    if (mediaType === 'image') {
      await downloadImageWithText();
    } else {
      await downloadVideo();
    }
    // Add a small delay before copying to clipboard
    setTimeout(() => {
      copyCaption();
    }, 500);
  };

  return (
    <>
      {/* Hidden canvas for image processing */}
      <canvas 
        ref={canvasRef} 
        style={{ display: 'none' }} 
      />
      
      {/* Main button */}
      <Button
        className={`${className} relative`}
        onClick={shareCreativeVoice}
        disabled={isLoading}
      >
        {isLoading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            {conversionProgress > 0 ? `Converting: ${conversionProgress}%` : 'Processing...'}
          </>
        ) : (
          <>
            <Share className="mr-2 h-4 w-4" />
            Share Your Creative Voice
          </>
        )}
      </Button>
      
      {/* Optional: show individual action buttons */}
      {/*
      <Button
        variant="outline"
        onClick={mediaType === 'image' ? downloadImageWithText : downloadVideo}
        disabled={isLoading}
        className="mr-2"
      >
        <Download className="mr-2 h-4 w-4" />
        Download
      </Button>
      
      <Button
        variant="outline"
        onClick={copyCaption}
        disabled={isLoading}
      >
        <Copy className="mr-2 h-4 w-4" />
        Copy Caption
      </Button>
      */}
    </>
  );
}