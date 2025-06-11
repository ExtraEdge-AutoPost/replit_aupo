import { useCallback, useState, useRef, useEffect } from "react";
import { Button } from "./button";
import { X, Upload, ImageIcon, Film } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { useZustandStore } from "@/lib/zustandStore";
import { useTranslation } from "react-i18next";
import { dragDropManager } from "@/lib/dragDropManager";

interface ImageCropperProps {
  onImagesChange: (files: File[]) => void;
  maxFiles?: number;
  allowVideos?: boolean;
}

export function ImageCropper({
  onImagesChange,
  maxFiles = 10,
  allowVideos = true,
}: ImageCropperProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<
    Array<{ url: string; isVideo: boolean }>
  >([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { t } = useTranslation("ui");
  const { setUserImages } = useZustandStore();
  const dropZoneId = useRef(`dropzone-${Math.random().toString(36).substr(2, 9)}`).current;
  const isVideoFile = (file: File): boolean => {
    return file.type.startsWith("video/");
  };

  const handleFileChange = useCallback(
    (fileList: FileList | null) => {
      if (!fileList) return;

      // Convert FileList to Array for easier handling
      const filesArray = Array.from(fileList);

      // Filter files based on type
      const validFiles = filesArray.filter((file) => {
        if (file.type.startsWith("image/")) {
          return true;
        }
        if (allowVideos && file.type.startsWith("video/")) {
          // Check video size - 180MB limit (3 min video)
          if (file.size > 180 * 1024 * 1024) {
            toast({
              title: t("imageCropper.overSizeFiles.title"),
              description: t("imageCropper.overSizeFiles.description", {
                max: maxFiles,
              }),
              variant: "destructive",
            });
            return false;
          }
          return true;
        }
        return false;
      });

      if (validFiles.length === 0) {
        toast({
          title: t("imageCropper.invalidFiles.title"),
          description: t("imageCropper.invalidFiles.description"),
          variant: "destructive",
        });
        return;
      }

      // Check if we'd exceed the maximum allowed files
      if (files.length + validFiles.length > maxFiles) {
        toast({
          title: t("imageCropper.tooManyFiles.title"),
          description: t("imageCropper.tooManyFiles.description"),
          variant: "destructive",
        });
        return;
      }

      // Create previews for the valid files
      const newPreviews = validFiles.map((file) => ({
        url: URL.createObjectURL(file),
        isVideo: isVideoFile(file),
      }));

      // Update the state
      setFiles((prev) => [...prev, ...validFiles]);
      setPreviews((prev) => [...prev, ...newPreviews]);

      // Call the parent component callback with the new files
      onImagesChange([...files, ...validFiles]);
    },
    [files, maxFiles, onImagesChange, toast, allowVideos],
  );

  const handleRemoveFile = useCallback(
    (index: number) => {
      // Create a copy of the files array and remove the file at the specified index
      const newFiles = [...files];
      newFiles.splice(index, 1);
      setFiles(newFiles);

      // Do the same for the previews
      const newPreviews = [...previews];
      URL.revokeObjectURL(newPreviews[index].url); // Clean up the URL object
      newPreviews.splice(index, 1);
      setPreviews(newPreviews);

      // Call the parent component callback with the updated files
      onImagesChange(newFiles);
    },
    [files, previews, onImagesChange],
  );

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

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);

      const { files } = e.dataTransfer;
      handleFileChange(files);
    },
    [handleFileChange],
  );

  const handleUpload = useCallback(async () => {
    if (files.length === 0) return;

    // If we're in the PostPreview context (window.location.pathname includes 'preview')
    // and we're in the Change Image popup (which means onImagesChange will be handleImageSelect)
    if (window.location.pathname.includes("preview")) {
      // Just call onImagesChange directly instead of uploading
      onImagesChange(files);
      return;
    }

    // Default behavior for other contexts (like account setup)
    setIsUploading(true);

    try {
      setUserImages(files);

      setPreviews((prev) => {
        prev.forEach((preview) => URL.revokeObjectURL(preview.url));
        return [];
      });

      setLocation(`/account-setup`);

      setFiles([]);
      onImagesChange([]);
    } catch (error) {
      console.error(t("imageCropper.upload.Failed.errorType"), error);
      toast({
        title: t("imageCropper.upload.Failed.title"),
        description:
          error instanceof Error
            ? error.message
            : t("imageCropper.upload.Failed.description"),
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  }, [files, onImagesChange, toast, setLocation]);

  // Clean up URL objects when component unmounts and manage drag-drop
  useEffect(() => {
    const registered = dragDropManager.registerDropZone(dropZoneId);
    
    return () => {
      previews.forEach((preview) => URL.revokeObjectURL(preview.url));
      dragDropManager.unregisterDropZone(dropZoneId);
    };
  }, [previews, dropZoneId]);

  return (
    <div className="w-full">
      {/* Drag & Drop Area */}
      <div
        onClick={() => fileInputRef.current?.click()}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        className={`
          relative w-full h-32 sm:h-36 md:h-40 border-2 border-dashed rounded-lg p-3 sm:p-4 text-center
          cursor-pointer transition-colors duration-200 flex items-center justify-center
          ${isDragging ? "border-pink-500 bg-pink-50" : "border-gray-300 hover:border-pink-500 hover:bg-gray-50"}
        `}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={allowVideos ? "image/*,video/*" : "image/*"}
          multiple
          onChange={(e) => handleFileChange(e.target.files)}
          className="hidden"
        />

        <div className="flex flex-col items-center justify-center gap-1 sm:gap-2">
          <Upload className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 text-gray-400" />
          <p className="text-gray-500 text-sm sm:text-base">
            {allowVideos
              ? t("imageCropper.upload.prompt.withVideos")
              : t("imageCropper.upload.prompt.withoutVideos")}
          </p>
          <p className="text-gray-400 text-xs sm:text-sm">
            {t(
              allowVideos
                ? "imageCropper.upload.remaining.withVideos"
                : "imageCropper.upload.remaining.withoutVideos",
              {
                remaining: maxFiles - files.length,
                max: maxFiles,
                type: allowVideos
                  ? t("imageCropper.upload.fileType.files")
                  : t("imageCropper.upload.fileType.images"),
              },
            )}
            {allowVideos && (
              <span className="block">
                {t("imageCropper.upload.videoLimitNote")}
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Media Previews */}
      {previews.length > 0 && (
        <div className="mt-4 sm:mt-5 md:mt-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-3 md:gap-4">
            {previews.map((preview, index) => (
              <div
                key={index}
                className="relative w-full aspect-square bg-gray-100 rounded-lg overflow-hidden group"
              >
                {preview.isVideo ? (
                  <>
                    <video
                      src={preview.url}
                      className="w-full h-full object-cover"
                      controls
                    />
                    <div className="absolute top-1 left-1 bg-black bg-opacity-60 p-1 rounded-md">
                      <Film className="w-4 h-4 text-white" />
                    </div>
                  </>
                ) : (
                  <img
                    src={preview.url}
                    alt={t("imageCropper.media.previewAlt", {
                      index: index + 1,
                    })}
                    className="w-full h-full object-cover"
                  />
                )}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemoveFile(index);
                  }}
                  className="absolute top-1 right-1 sm:top-2 sm:right-2 bg-red-500 text-white p-1 rounded-full 
                    opacity-70 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-3 h-3 sm:w-4 sm:h-4" />
                </button>
                {/* Mobile-friendly remove button that's always visible on small screens */}
                <div
                  className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent 
                  h-8 sm:hidden flex items-center justify-end px-2"
                >
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveFile(index);
                    }}
                    className="text-white text-xs"
                  >
                    {t("imageCropper.media.remove")}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Upload Button */}
          <div className="mt-4 flex justify-center">
            <Button
              onClick={handleUpload}
              disabled={isUploading}
              className="px-6 sm:px-8 py-2 bg-gradient-to-r from-pink-500 to-purple-500 text-white hover:opacity-90
                text-sm sm:text-base h-10 sm:h-11 rounded-full"
            >
              {isUploading ? (
                <span className="flex items-center gap-2">
                  <svg
                    className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  <span className="inline-block">
                    {t("imageCropper.process.uploading")}
                  </span>
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <ImageIcon className="w-4 h-4" />
                  <span className="inline-block">
                    {allowVideos
                      ? t("imageCropper.process.media")
                      : t("imageCropper.process.images")}
                  </span>
                </span>
              )}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
