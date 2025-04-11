import { useState, useEffect, useRef } from "react";
import { useLocation, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import {
  FiUpload,
  FiImage,
  FiX,
  FiCheck,
  FiPlus,
  FiArrowLeft,
} from "react-icons/fi";

interface UploadedMedia {
  originalName: string;
  fileName: string;
  width: number;
  height: number;
  url: string;
  isVideo?: boolean;
  duration?: number | null;
  type?: 'image' | 'video';
}

export default function UploadImages() {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropAreaRef = useRef<HTMLDivElement>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploadedMedia, setUploadedMedia] = useState<UploadedMedia[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const MAX_IMAGES = 30;

  // Check if user is logged in
  useEffect(() => {
    const userInfo = sessionStorage.getItem("userInfo");
    if (!userInfo) {
      // Redirect to auth page with return URL
      setLocation(`/auth?returnUrl=${encodeURIComponent('/upload-images')}`);
    }
  }, [setLocation]);

  // Setup drag and drop event listeners
  useEffect(() => {
    const dropArea = dropAreaRef.current;
    if (!dropArea) return;

    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(true);
    };

    const handleDragEnter = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(true);
    };

    const handleDragLeave = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
    };

    const handleDrop = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      
      if (e.dataTransfer?.files) {
        const droppedFiles = Array.from(e.dataTransfer.files).filter(
          file => file.type.startsWith('image/') || file.type.startsWith('video/')
        );
        
        if (droppedFiles.length === 0) {
          toast({
            title: "Looking for visual stories",
            description: "Your creative journey is visual - please share image or video files only.",
            variant: "destructive",
          });
          return;
        }
        
        // Check video file size (180MB limit for 3 min video)
        const oversizedVideos = droppedFiles.filter(
          file => file.type.startsWith('video/') && file.size > 180 * 1024 * 1024
        );
        
        if (oversizedVideos.length > 0) {
          toast({
            title: "Your story needs focus",
            description: "Brief moments create stronger impact. Please choose videos under 3 minutes (180MB) to maintain viewer engagement.",
            variant: "destructive"
          });
          return;
        }
        
        // Check if total files exceed the limit
        if (selectedFiles.length + droppedFiles.length > MAX_IMAGES) {
          toast({
            title: "Your collection is growing",
            description: `We appreciate your creative energy! For the best experience, focus on up to ${MAX_IMAGES} of your favorite moments.`,
            variant: "destructive",
          });
          return;
        }
        
        setSelectedFiles((prev) => [...prev, ...droppedFiles]);
      }
    };

    dropArea.addEventListener('dragover', handleDragOver);
    dropArea.addEventListener('dragenter', handleDragEnter);
    dropArea.addEventListener('dragleave', handleDragLeave);
    dropArea.addEventListener('drop', handleDrop);

    return () => {
      dropArea.removeEventListener('dragover', handleDragOver);
      dropArea.removeEventListener('dragenter', handleDragEnter);
      dropArea.removeEventListener('dragleave', handleDragLeave);
      dropArea.removeEventListener('drop', handleDrop);
    };
  }, [selectedFiles, toast]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const fileArray = Array.from(e.target.files);
      
      // Filter for images and videos
      const validFiles = fileArray.filter(
        file => file.type.startsWith('image/') || file.type.startsWith('video/')
      );
      
      if (validFiles.length === 0) {
        toast({
          title: "Looking for visual stories",
          description: "Your creative journey is visual - please share image or video files only.",
          variant: "destructive",
        });
        return;
      }
      
      // Check video file size (180MB limit for 3 min video)
      const oversizedVideos = validFiles.filter(
        file => file.type.startsWith('video/') && file.size > 180 * 1024 * 1024
      );
      
      if (oversizedVideos.length > 0) {
        toast({
          title: "Your story needs focus",
          description: "Brief moments create stronger impact. Please choose videos under 3 minutes (180MB) to maintain viewer engagement.",
          variant: "destructive"
        });
        return;
      }
      
      // Check if total files exceed the limit
      if (selectedFiles.length + validFiles.length > MAX_IMAGES) {
        toast({
          title: "Your collection is growing",
          description: `We appreciate your creative energy! For the best experience, focus on up to ${MAX_IMAGES} of your favorite moments.`,
          variant: "destructive",
        });
        return;
      }
      
      setSelectedFiles((prev) => [...prev, ...validFiles]);
    }
  };

  const removeFile = (index: number) => {
    setSelectedFiles((prev) => {
      const newFiles = [...prev];
      newFiles.splice(index, 1);
      return newFiles;
    });
  };

  const handleUpload = async () => {
    if (selectedFiles.length === 0) {
      toast({
        title: "Ready to capture your story",
        description: "Select an image or video that represents a moment worth sharing with your audience.",
        variant: "destructive",
      });
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    const formData = new FormData();
    selectedFiles.forEach((file) => {
      formData.append("images", file);
    });

    try {
      const response = await fetch("/api/upload-images", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Failed to upload images");
      }

      const data = await response.json();
      
      if (data.success) {
        setUploadedMedia(data.images);
        
        // Get user info from session storage
        const userInfoJson = sessionStorage.getItem("userInfo");
        let userId = null;
        let instagramAccountId = null;
        
        if (userInfoJson) {
          try {
            const userInfo = JSON.parse(userInfoJson);
            userId = userInfo.id;
          } catch (e) {
            console.error("Error parsing user info", e);
          }
        }
        
        // If no user ID, use the default account info
        const accountInfoJson = sessionStorage.getItem("accountInfo");
        if (accountInfoJson && !userId) {
          try {
            const accountInfo = JSON.parse(accountInfoJson);
            userId = accountInfo.userId;
            instagramAccountId = accountInfo.id;
          } catch (e) {
            console.error("Error parsing account info", e);
          }
        }
        
        // If we have a userId, save these images as draft posts
        if (userId) {
          try {
            // Prepare post data for each image
            const posts = data.images.map((image: UploadedMedia) => ({
              imageUrl: image.url,
              caption: "",
              hashtags: ""
            }));
            
            // Create draft posts on the server
            const draftResponse = await fetch("/api/draft-posts/batch", {
              method: "POST",
              headers: {
                "Content-Type": "application/json"
              },
              body: JSON.stringify({
                userId,
                // Instagram account will be created on the server if needed
                instagramAccountId: instagramAccountId,
                posts
              })
            });
            
            if (!draftResponse.ok) {
              console.error("Error saving draft posts. Using session storage as fallback.");
              // Fallback to session storage
              const existingImagesJson = sessionStorage.getItem("uploadedImages");
              let existingImages = [];
              if (existingImagesJson) {
                try {
                  existingImages = JSON.parse(existingImagesJson);
                } catch (e) {
                  console.error("Error parsing existing images", e);
                }
              }
              const combinedImages = [...existingImages, ...data.images];
              sessionStorage.setItem("uploadedImages", JSON.stringify(combinedImages));
            }
          } catch (error) {
            console.error("Error saving draft posts:", error);
            // Fallback to session storage
            const existingImagesJson = sessionStorage.getItem("uploadedImages");
            let existingImages = [];
            if (existingImagesJson) {
              try {
                existingImages = JSON.parse(existingImagesJson);
              } catch (e) {
                console.error("Error parsing existing images", e);
              }
            }
            const combinedImages = [...existingImages, ...data.images];
            sessionStorage.setItem("uploadedImages", JSON.stringify(combinedImages));
          }
        } else {
          // No user ID, fallback to session storage
          const existingImagesJson = sessionStorage.getItem("uploadedImages");
          let existingImages = [];
          if (existingImagesJson) {
            try {
              existingImages = JSON.parse(existingImagesJson);
            } catch (e) {
              console.error("Error parsing existing images", e);
            }
          }
          const combinedImages = [...existingImages, ...data.images];
          sessionStorage.setItem("uploadedImages", JSON.stringify(combinedImages));
        }
        
        toast({
          title: "Your Vision is Captured!",
          description: `${data.images.length} creative moments are ready for you to enhance with captions and inspire your audience.`,
        });
        
        // Redirect to post preview to see all images
        setLocation("/post-preview");
      } else {
        throw new Error(data.message || "Failed to upload images");
      }
    } catch (error) {
      console.error("Error uploading images:", error);
      toast({
        title: "Your creative moment is paused",
        description: "We hit a small bump on the creative journey. Let's try again - your vision deserves to be shared.",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
      setUploadProgress(100);
    }
  };

  const triggerFileInput = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  return (
    <div className="container mx-auto px-4 py-6 md:py-8 max-w-4xl">
      {/* Header with back button */}
      <div className="flex justify-between items-center mb-6">
        <Link href="/post-preview">
          <Button variant="ghost" className="p-0 h-9">
            <FiArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        
        <div className="text-xl font-semibold text-center flex-grow">
          Express Your Creative Vision
        </div>
        
        <div className="w-24"></div> {/* Empty div for alignment */}
      </div>

      {/* Upload section */}
      <Card className="p-6">
        <div className="text-lg font-medium mb-4">Share Your Authentic Moments</div>
        <p className="text-sm text-gray-500 mb-6">
          Choose up to {MAX_IMAGES} images or videos that represent your creative voice. Each one will become a unique expression of your story.
          <span className="block mt-1 text-xs text-blue-500">Videos under 3 minutes (approximately 180MB) capture the perfect moment without overwhelming.</span>
        </p>

        <div 
          ref={dropAreaRef}
          className={`border-2 border-dashed rounded-lg p-6 text-center mb-6 ${
            isDragging 
              ? "border-pink-500 bg-pink-50" 
              : "border-gray-300 hover:border-pink-300 hover:bg-gray-50"
          } transition-colors cursor-pointer`}
          onClick={triggerFileInput}
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            multiple
            accept="image/*,video/*"
            className="hidden"
          />
          <div className="flex flex-col items-center">
            <FiImage className={`h-12 w-12 mb-4 ${isDragging ? "text-pink-500" : "text-gray-400"}`} />
            <p className="text-sm text-gray-600 mb-2">
              {isDragging ? "Release to Capture Your Vision" : "Share your story by dropping your images or videos here, or click to explore your memories"}
            </p>
            <Button
              onClick={(e) => {
                e.stopPropagation();
                triggerFileInput();
              }}
              className="mt-2 bg-gradient-to-r from-pink-500 to-purple-500 text-white"
            >
              <FiUpload className="h-4 w-4 mr-2" />
              Unveil Your Creativity
            </Button>
          </div>
        </div>

        {/* Selected files preview */}
        {selectedFiles.length > 0 && (
          <div className="mt-4">
            <div className="text-sm font-medium mb-2">
              Selected Media ({selectedFiles.length}/{MAX_IMAGES})
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {selectedFiles.map((file, index) => (
                <div key={index} className="relative group">
                  <div className="aspect-square bg-gray-100 rounded-md overflow-hidden">
                    {file.type.startsWith('video/') ? (
                      <video
                        src={URL.createObjectURL(file)}
                        className="w-full h-full object-cover"
                        muted
                        playsInline
                        controls
                      />
                    ) : (
                      <img
                        src={URL.createObjectURL(file)}
                        alt={`Selected ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <button
                    onClick={() => removeFile(index)}
                    className="absolute top-1 right-1 bg-black bg-opacity-50 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <FiX className="h-4 w-4" />
                  </button>
                  <div className="text-xs truncate mt-1 text-center">
                    {file.name}
                  </div>
                </div>
              ))}
              {/* Add more button */}
              {selectedFiles.length < MAX_IMAGES && (
                <div 
                  className="aspect-square bg-gray-100 rounded-md flex items-center justify-center cursor-pointer hover:bg-gray-200 transition-colors"
                  onClick={triggerFileInput}
                >
                  <FiPlus className="h-8 w-8 text-gray-400" />
                </div>
              )}
            </div>
          </div>
        )}

        {/* Upload button - only shows when files are selected */}
        {selectedFiles.length > 0 && (
          <div className="mt-6 flex justify-end">
            <Button
              onClick={handleUpload}
              disabled={isUploading}
              className="bg-gradient-to-r from-pink-500 to-purple-500 text-white"
            >
              {isUploading ? (
                <>
                  <span className="animate-pulse">Bringing your vision to life...</span>
                  <span className="ml-2">{uploadProgress}%</span>
                </>
              ) : (
                <>
                  <FiCheck className="h-4 w-4 mr-2" />
                  Begin Your Creative Journey
                </>
              )}
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}