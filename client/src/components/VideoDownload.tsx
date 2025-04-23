import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2, Download, Copy, Share } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import axios from 'axios';

interface VideoData {
  url: string;
  fileName?: string;
  type?: 'image' | 'video';
  isVideo?: boolean;
}

interface VideoDownloadProps {
  video: VideoData;
  title: string;
  caption: string;
  onDownloadComplete?: () => void;
}

export function VideoDownload({ video, title, caption, onDownloadComplete }: VideoDownloadProps) {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  // Function to download video (with or without FFmpeg processing)
  const downloadVideo = async () => {
    try {
      setIsLoading(true);
      
      // For simplicity, we'll just download the original video
      const isWebM = video.url.toLowerCase().includes('.webm');
      const extension = isWebM ? 'webm' : 'mp4';
      
      // Create download link
      const link = document.createElement('a');
      link.href = video.url;
      link.download = `${title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.${extension}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast({
        title: 'Success',
        description: `Video downloaded as ${extension.toUpperCase()} file!`,
      });
      
      if (onDownloadComplete) {
        onDownloadComplete();
      }
    } catch (error) {
      console.error('Error downloading video:', error);
      toast({
        title: 'Error',
        description: 'Failed to download video. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Function to copy caption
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

  // Combined function: Share Your Creative Voice
  const shareCreativeVoice = async () => {
    try {
      setIsLoading(true);
      
      // First download the video
      await downloadVideo();
      
      // Then copy the caption
      setTimeout(() => {
        copyCaption();
      }, 500);
      
    } catch (error) {
      console.error('Error sharing creative voice:', error);
      toast({
        title: 'Error',
        description: 'Failed to share your creative voice. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col space-y-2">
      <Button 
        variant="outline" 
        onClick={downloadVideo}
        disabled={isLoading}
        className="flex items-center"
      >
        {isLoading ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        ) : (
          <Download className="mr-2 h-4 w-4" />
        )}
        Download Video
      </Button>
      
      <Button 
        variant="outline" 
        onClick={copyCaption}
        disabled={isLoading}
        className="flex items-center"
      >
        <Copy className="mr-2 h-4 w-4" />
        Copy Caption
      </Button>
      
      <Button 
        onClick={shareCreativeVoice}
        disabled={isLoading}
        className="flex items-center"
      >
        {isLoading ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        ) : (
          <Share className="mr-2 h-4 w-4" />
        )}
        Share Your Creative Voice
      </Button>
    </div>
  );
}