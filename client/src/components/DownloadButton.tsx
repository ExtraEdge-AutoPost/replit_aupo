import React from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { FiShare } from 'react-icons/fi';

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
  const { toast } = useToast();

  // Function to handle both download and caption copy
  const handleShareCreativeVoice = async () => {
    try {
      // Check if it's a video
      const isVideo = 
        image.isVideo || 
        image.type === 'video' || 
        image.url.toLowerCase().endsWith('.mp4') || 
        image.url.toLowerCase().endsWith('.webm') || 
        image.url.toLowerCase().endsWith('.mov');
      
      if (isVideo) {
        // For videos, simply download the original
        const downloadLink = document.createElement('a');
        downloadLink.href = image.url;
        downloadLink.download = `${title || 'video'}.mp4`;
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);
        
        toast({
          title: "Video Downloaded",
          description: "Original video has been downloaded. Text overlay isn't available for videos.",
        });
      } else {
        // For images, add text overlay
        const imageElement = new Image();
        imageElement.crossOrigin = 'anonymous';
        
        // Wait for the image to load
        await new Promise<void>((resolve, reject) => {
          imageElement.onload = () => resolve();
          imageElement.onerror = () => reject(new Error('Failed to load image'));
          imageElement.src = image.url;
        });
        
        // Create canvas and add image + text
        const canvas = document.createElement('canvas');
        canvas.width = imageElement.width;
        canvas.height = imageElement.height;
        
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          throw new Error('Could not get canvas context');
        }
        
        // Draw image
        ctx.drawImage(imageElement, 0, 0);
        
        // Add text background
        const textBgHeight = Math.round(canvas.height * 0.1);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, canvas.height - textBgHeight, canvas.width, textBgHeight);
        
        // Add text
        const fontSize = Math.round(textBgHeight * 0.6);
        ctx.fillStyle = 'white';
        ctx.font = `500 ${fontSize}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          title,
          canvas.width / 2,
          canvas.height - (textBgHeight / 2)
        );
        
        // Download
        const dataUrl = canvas.toDataURL('image/png');
        const downloadLink = document.createElement('a');
        downloadLink.href = dataUrl;
        downloadLink.download = `${title || 'image'}.png`;
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);
        
        toast({
          title: "Image Downloaded",
          description: "Image with text overlay has been downloaded",
        });
      }
      
      // Copy caption to clipboard
      if (caption) {
        navigator.clipboard.writeText(caption);
        toast({
          title: "Caption Copied",
          description: "Caption has been copied to clipboard",
        });
      }
      
      // Call the callback if provided
      if (onDownloadComplete) {
        onDownloadComplete();
      }
    } catch (error) {
      console.error('Error during download/copy:', error);
      toast({
        title: "Operation Failed",
        description: error instanceof Error ? error.message : "There was an error during the operation",
        variant: "destructive"
      });
    }
  };

  return (
    <Button 
      variant="outline" 
      size="sm"
      onClick={handleShareCreativeVoice}
      className="border-pink-200 text-pink-700 hover:bg-pink-50"
    >
      <FiShare className="mr-1 h-4 w-4" />
      Share Your Creative Voice
    </Button>
  );
}