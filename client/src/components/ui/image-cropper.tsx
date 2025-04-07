import { useCallback, useState, useRef, useEffect } from "react";
import { Button } from "./button";
import { X, Upload, ImageIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";

interface ImageCropperProps {
  onImagesSelected?: (images: File[]) => void;
  maxImages?: number;
  className?: string;
  requireConfirmation?: boolean;
}

export function ImageCropper({ 
  onImagesSelected, 
  maxImages = 10, 
  className = "",
  requireConfirmation = false 
}: ImageCropperProps) {
  const [images, setImages] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const handleFileChange = useCallback((files: FileList | null) => {
    if (!files) return;

    const filesArray = Array.from(files);
    const imageFiles = filesArray.filter(file => file.type.startsWith('image/'));

    if (images.length + imageFiles.length > maxImages) {
      toast({
        title: "Too many images",
        description: `You can only upload a maximum of ${maxImages} images.`,
        variant: "destructive"
      });
      return;
    }

    const newPreviews = imageFiles.map(file => URL.createObjectURL(file));
    setImages(prev => [...prev, ...imageFiles]);
    setPreviews(prev => [...prev, ...newPreviews]);

    // Call onImagesSelected instead of onImagesChange
    onImagesSelected?.([...images, ...imageFiles]);
  }, [images, maxImages, onImagesSelected, toast]);

  const handleRemoveImage = useCallback((index: number) => {
    const newImages = [...images];
    newImages.splice(index, 1);
    setImages(newImages);

    const newPreviews = [...previews];
    URL.revokeObjectURL(newPreviews[index]);
    newPreviews.splice(index, 1);
    setPreviews(newPreviews);

    onImagesSelected?.(newImages);
  }, [images, previews, onImagesSelected]);

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const { files } = e.dataTransfer;
    handleFileChange(files);
  }, [handleFileChange]);

  const handleUpload = async () => {
    if (images.length === 0) {
      toast({
        title: "No images selected",
        description: "Please select at least one image to process",
        variant: "destructive",
      });
      return;
    }

    setIsUploading(true);

    try {
      // If confirmation is required, just notify callback about selected files
      if (onImagesSelected) {
        onImagesSelected(images);
      }

      // Only clear if not requiring confirmation
      if (!requireConfirmation) {
        setImages([]);
        setPreviews(prev => {
          prev.forEach(url => URL.revokeObjectURL(url));
          return [];
        });
      }

    } catch (error) {
      console.error('Error handling upload:', error);
      toast({
        title: "Upload failed",
        description: "There was an error processing your images",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };

  useEffect(() => {
    return () => {
      previews.forEach(url => URL.revokeObjectURL(url));
    };
  }, [previews]);

  return (
    <div className="w-full">
      <div 
        onClick={() => fileInputRef.current?.click()}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        className={`
          relative w-full h-32 sm:h-36 md:h-40 border-2 border-dashed rounded-lg p-3 sm:p-4 text-center
          cursor-pointer transition-colors duration-200 flex items-center justify-center
          ${isDragging ? 'border-pink-500 bg-pink-50' : 'border-gray-300 hover:border-pink-500 hover:bg-gray-50'}
        `}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={e => handleFileChange(e.target.files)}
          className="hidden"
        />

        <div className="flex flex-col items-center justify-center gap-1 sm:gap-2">
          <Upload className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 text-gray-400" />
          <p className="text-gray-500 text-sm sm:text-base">
            Drop your images here, or click to browse
          </p>
          <p className="text-gray-400 text-xs sm:text-sm">
            {maxImages - images.length} of {maxImages} images remaining
          </p>
        </div>
      </div>

      {previews.length > 0 && (
        <div className="mt-4 sm:mt-5 md:mt-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-3 md:gap-4">
            {previews.map((preview, index) => (
              <div 
                key={index} 
                className="relative w-full aspect-square bg-gray-100 rounded-lg overflow-hidden group"
              >
                <img 
                  src={preview} 
                  alt={`Preview ${index + 1}`} 
                  className="w-full h-full object-cover"
                />
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemoveImage(index);
                  }}
                  className="absolute top-1 right-1 sm:top-2 sm:right-2 bg-red-500 text-white p-1 rounded-full 
                    opacity-70 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-3 h-3 sm:w-4 sm:h-4" />
                </button>
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent 
                  h-8 sm:hidden flex items-center justify-end px-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveImage(index);
                    }}
                    className="text-white text-xs"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 flex justify-center">
            <Button
              onClick={handleUpload}
              disabled={isUploading}
              className="px-6 sm:px-8 py-2 bg-gradient-to-r from-pink-500 to-purple-500 text-white hover:opacity-90
                text-sm sm:text-base h-10 sm:h-11 rounded-full"
            >
              {isUploading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span className="inline-block">Uploading...</span>
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <ImageIcon className="w-4 h-4" />
                  <span className="inline-block">Process Images</span>
                </span>
              )}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}