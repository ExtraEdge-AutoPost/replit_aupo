import { useState, useEffect, useRef } from "react";
import { useLocation, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { generateCaptionWithCollaborativePrompt } from "@/lib/aiService";
import {
  FiUpload,
  FiImage,
  FiX,
  FiCheck,
  FiPlus,
  FiArrowLeft,
} from "react-icons/fi";
import { FloatingButton } from "@/components/ui/floating-button";

interface UploadedMedia {
  originalName: string;
  fileName: string;
  width: number;
  height: number;
  url: string;
  isVideo?: boolean;
  duration?: number | null;
  type?: "image" | "video";
}

interface SharedPromptResponse {
  success: boolean;
  prompt: {
    id: number;
    promptText: string;
    lastUpdatedBy: number | null;
    updatedAt: string;
    createdAt: string;
  } | null;
}

export default function UploadImages() {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  const { t } = useTranslation("upload");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropAreaRef = useRef<HTMLDivElement>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploadedMedia, setUploadedMedia] = useState<UploadedMedia[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [sharedPrompt, setSharedPrompt] = useState<string>("");
  const [accountName, setAccountName] = useState<string>("");
  const [accountBio, setAccountBio] = useState<string>("");
  const [businessName, setBusinessName] = useState<string>("");
  const MAX_IMAGES = 30;

  // Fetch shared prompt for AI caption generation
  const { data: sharedPromptData, isLoading: isLoadingSharedPrompt } =
    useQuery<SharedPromptResponse>({
      queryKey: ["shared-prompt"],
      queryFn: async () => {
        const response = await fetch("/api/shared-prompt");
        if (!response.ok) {
          throw new Error("Failed to fetch shared prompt");
        }
        return response.json();
      },
    });

  // Effect to update shared prompt state from query data
  useEffect(() => {
    if (sharedPromptData?.success && sharedPromptData.prompt) {
      setSharedPrompt(sharedPromptData.prompt.promptText);
    }
  }, [sharedPromptData]);

  // Check if user is logged in and load account info
  useEffect(() => {
    const fetchUserAndAccountInfo = async () => {
      const userInfoJson = sessionStorage.getItem("userInfo");
      if (!userInfoJson) {
        setLocation(`/auth?returnUrl=${encodeURIComponent("/upload-images")}`);
        return;
      }

      try {
        // First parse user info to get userId
        const userInfo = JSON.parse(userInfoJson);
        const userId = userInfo?.id;

        if (userId) {
          // Directly fetch Instagram account info from API like in PostPreview
          console.log("Fetching Instagram account data for user ID:", userId);
          const accountsResponse = await fetch(
            `/api/instagram-accounts/${userId}`,
          );

          if (accountsResponse.ok) {
            const accountsData = await accountsResponse.json();
            console.log("Raw Instagram account data response:", accountsData);

            if (
              accountsData.success &&
              accountsData.accounts &&
              accountsData.accounts.length > 0
            ) {
              const instagramAccount = accountsData.accounts[0];
              console.log("Instagram account data loaded:", instagramAccount);

              // Set Instagram account information using property names from API response
              setAccountName(instagramAccount.instagramName || "");
              setBusinessName(instagramAccount.businessName || "");
              setAccountBio(instagramAccount.bio || "");

              console.log("Instagram account info set for caption generation:");
              console.log(
                "- Account name:",
                instagramAccount.instagramName || "(empty)",
              );
              console.log(
                "- Business name:",
                instagramAccount.businessName || "(empty)",
              );
              console.log("- Account bio:", instagramAccount.bio || "(empty)");

              return; // Exit since we successfully loaded account info
            }
          }
        }
      } catch (e) {
        console.error("Error loading Instagram account info:", e);
      }
    };

    fetchUserAndAccountInfo();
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
          (file) =>
            file.type.startsWith("image/") || file.type.startsWith("video/"),
        );

        if (droppedFiles.length === 0) {
          toast({
            title: t("toast.visualOnly.title"),
            description: t("toast.visualOnly.description"),
            variant: "destructive",
          });
          return;
        }

        // Check video file size (180MB limit for 3 min video)
        const oversizedVideos = droppedFiles.filter(
          (file) =>
            file.type.startsWith("video/") && file.size > 180 * 1024 * 1024,
        );

        if (oversizedVideos.length > 0) {
          toast({
            title: t("toast.videoLimit.title"),
            description: t("toast.videoLimit.description"),
            variant: "destructive",
          });
          return;
        }

        // Check if total files exceed the limit
        if (selectedFiles.length + droppedFiles.length > MAX_IMAGES) {
          toast({
            title: t("toast.maxImages.title"),
            description: t("toast.maxImages.description", {
              maxImages: MAX_IMAGES,
            }),
            variant: "destructive",
          });
          return;
        }

        setSelectedFiles((prev) => [...prev, ...droppedFiles]);
      }
    };

    dropArea.addEventListener("dragover", handleDragOver);
    dropArea.addEventListener("dragenter", handleDragEnter);
    dropArea.addEventListener("dragleave", handleDragLeave);
    dropArea.addEventListener("drop", handleDrop);

    return () => {
      dropArea.removeEventListener("dragover", handleDragOver);
      dropArea.removeEventListener("dragenter", handleDragEnter);
      dropArea.removeEventListener("dragleave", handleDragLeave);
      dropArea.removeEventListener("drop", handleDrop);
    };
  }, [selectedFiles, toast, t]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const fileArray = Array.from(e.target.files);

      const validFiles = fileArray.filter(
        (file) =>
          file.type.startsWith("image/") || file.type.startsWith("video/"),
      );

      if (validFiles.length === 0) {
        toast({
          title: t("toast.visualOnly.title"),
          description: t("toast.visualOnly.description"),
          variant: "destructive",
        });
        return;
      }

      const oversizedVideos = validFiles.filter(
        (file) =>
          file.type.startsWith("video/") && file.size > 180 * 1024 * 1024,
      );

      if (oversizedVideos.length > 0) {
        toast({
          title: t("toast.videoLimit.title"),
          description: t("toast.videoLimit.description"),
          variant: "destructive",
        });
        return;
      }

      if (selectedFiles.length + validFiles.length > MAX_IMAGES) {
        toast({
          title: t("toast.maxImages.title"),
          description: t("toast.maxImages.description", {
            maxImages: MAX_IMAGES,
          }),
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
        title: t("toast.noImages.title"),
        description: t("toast.noImages.description"),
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

        // If we have a userId, save these images as draft posts
        if (userId) {
          try {
            // Always attempt to generate captions with AI if we have a prompt
            let posts = [];

            if (sharedPrompt && businessName && accountName) {
              console.log(
                "Generating captions for uploaded images using AI...",
              );

              // Generate captions for each image sequentially with rate limiting
              // Generate basic captions to use as fallbacks
              const fallbackCaptions = {
                food: "Savoring delicious food moments. Good food, good mood! #foodie #instafood",
                travel:
                  "Exploring beautiful places and creating unforgettable memories. #travel #wanderlust",
                nature:
                  "Connecting with the beauty of nature. Finding peace in natural surroundings. #nature #outdoors",
                fashion:
                  "Expressing style and personality through fashion. #fashion #style #ootd",
                portrait:
                  "Capturing personality and emotion in every portrait. #portrait #photography",
                art: "Expressing creativity through artistic expression. #art #creative",
                business:
                  "Building success through innovation and hard work. #business #entrepreneurship",
                fitness:
                  "Staying active and healthy. Dedicated to fitness and wellbeing. #fitness #workout",
              };

              // Process images in batches to avoid rate limits
              const BATCH_SIZE = 2; // Process at most 2 images per batch

              for (let i = 0; i < data.images.length; i += BATCH_SIZE) {
                const batch = data.images.slice(i, i + BATCH_SIZE);
                const batchPromises = batch.map(async (image: any) => {
                  try {
                    // Extract a description from filename as a fallback
                    const imageDescription = image.originalName
                      .split(".")[0]
                      .replace(/[_-]/g, " ");

                    // Determine a category based on the filename for fallback
                    let category = "business"; // Default
                    for (const cat of Object.keys(fallbackCaptions)) {
                      if (imageDescription.toLowerCase().includes(cat)) {
                        category = cat;
                        break;
                      }
                    }

                    console.log(
                      `Generating caption for image: ${image.originalName}`,
                    );
                    console.log(
                      `Using account info - Business: ${businessName}, Account: ${accountName}`,
                    );

                    // Add a small delay to avoid hitting rate limits
                    if (i > 0) {
                      await new Promise((resolve) => setTimeout(resolve, 1000));
                    }

                    try {
                      // Call AI service to generate a caption
                      const caption =
                        await generateCaptionWithCollaborativePrompt(
                          imageDescription,
                          sharedPrompt,
                          "Instagram",
                          accountName,
                          accountBio,
                          businessName,
                        );

                      console.log(
                        `Caption generated successfully: ${caption.substring(0, 50)}...`,
                      );

                      return {
                        imageUrl: image.url,
                        caption: caption,
                        hashtags: "",
                      };
                    } catch (aiError) {
                      console.error(
                        `AI error generating caption for ${image.originalName}:`,
                        aiError,
                      );
                      console.log(
                        `Using fallback caption for category: ${category}`,
                      );
                      // Use a fallback caption based on the image category
                      return {
                        imageUrl: image.url,
                        caption: `${businessName || "Business"} presents: ${imageDescription}\n\n${fallbackCaptions[category as keyof typeof fallbackCaptions]}`,
                        hashtags: "",
                      };
                    }
                  } catch (error) {
                    console.error(
                      `Error processing ${image.originalName}:`,
                      error,
                    );
                    // If everything fails, add empty caption
                    return {
                      imageUrl: image.url,
                      caption: "",
                      hashtags: "",
                    };
                  }
                });

                // Wait for the batch to complete before starting the next batch
                const batchResults = await Promise.all(batchPromises);
                posts.push(...batchResults);
              }
            } else {
              console.log(
                "No shared prompt or account info available, using empty captions",
              );
              // If no prompt or account info, use empty captions
              posts = data.images.map((image: UploadedMedia) => ({
                imageUrl: image.url,
                caption: "",
                hashtags: "",
              }));
            }

            // Create draft posts on the server
            const draftResponse = await fetch("/api/draft-posts/batch", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                userId,
                // Instagram account will be created on the server if needed
                instagramAccountId: instagramAccountId,
                posts,
              }),
            });

            if (!draftResponse.ok) {
              console.error(
                "Error saving draft posts. Using session storage as fallback.",
              );
              // Fallback to session storage
              const existingImagesJson =
                sessionStorage.getItem("uploadedImages");
              let existingImages = [];
              if (existingImagesJson) {
                try {
                  existingImages = JSON.parse(existingImagesJson);
                } catch (e) {
                  console.error("Error parsing existing images", e);
                }
              }

              // Try to generate captions even for sessionStorage fallback
              let combinedImages = [...existingImages];

              if (sharedPrompt && businessName && accountName) {
                // Try to generate captions for images before storing in session
                for (const image of data.images) {
                  let caption = "";
                  try {
                    // Extract a description from filename
                    const imageDescription = image.originalName
                      .split(".")[0]
                      .replace(/[_-]/g, " ");
                    caption = await generateCaptionWithCollaborativePrompt(
                      imageDescription,
                      sharedPrompt,
                      "Instagram",
                      accountName,
                      accountBio,
                      businessName,
                    );
                  } catch (e) {
                    console.error(
                      "Error generating caption for session storage fallback:",
                      e,
                    );
                  }
                  combinedImages.push({ ...image, caption: caption || "" });
                }
              } else {
                // No prompt data, store with empty captions
                combinedImages = [
                  ...combinedImages,
                  ...data.images.map((img: UploadedMedia) => ({
                    ...img,
                    caption: "",
                  })),
                ];
              }

              sessionStorage.setItem(
                "uploadedImages",
                JSON.stringify(combinedImages),
              );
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

            // Try to generate captions even for sessionStorage fallback
            let combinedImages = [...existingImages];

            if (sharedPrompt && businessName && accountName) {
              // Try to generate captions for images before storing in session
              for (const image of data.images) {
                let caption = "";
                try {
                  // Extract a description from filename
                  const imageDescription = image.originalName
                    .split(".")[0]
                    .replace(/[_-]/g, " ");
                  caption = await generateCaptionWithCollaborativePrompt(
                    imageDescription,
                    sharedPrompt,
                    "Instagram",
                    accountName,
                    accountBio,
                    businessName,
                  );
                } catch (e) {
                  console.error(
                    "Error generating caption for session storage fallback:",
                    e,
                  );
                }
                combinedImages.push({ ...image, caption: caption || "" });
              }
            } else {
              // No prompt data, store with empty captions
              combinedImages = [
                ...combinedImages,
                ...data.images.map((img: UploadedMedia) => ({
                  ...img,
                  caption: "",
                })),
              ];
            }

            sessionStorage.setItem(
              "uploadedImages",
              JSON.stringify(combinedImages),
            );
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

          // Try to generate captions even for sessionStorage fallback
          let combinedImages = [...existingImages];

          if (sharedPrompt && businessName && accountName) {
            // Try to generate captions for images before storing in session
            for (const image of data.images) {
              let caption = "";
              try {
                // Extract a description from filename
                const imageDescription = image.originalName
                  .split(".")[0]
                  .replace(/[_-]/g, " ");
                caption = await generateCaptionWithCollaborativePrompt(
                  imageDescription,
                  sharedPrompt,
                  "Instagram",
                  accountName,
                  accountBio,
                  businessName,
                );
              } catch (e) {
                console.error(
                  "Error generating caption for session storage fallback:",
                  e,
                );
              }
              combinedImages.push({ ...image, caption: caption || "" });
            }
          } else {
            // No prompt data, store with empty captions
            combinedImages = [
              ...combinedImages,
              ...data.images.map((img: UploadedMedia) => ({
                ...img,
                caption: "",
              })),
            ];
          }

          sessionStorage.setItem(
            "uploadedImages",
            JSON.stringify(combinedImages),
          );
        }

        toast({
          title: t("toast.uploadSuccess.title"),
          description: t("toast.uploadSuccess.description", {
            count: data.images.length,
          }),
        });

        // Redirect to post preview to see all images after a short delay
        setTimeout(() => {
          setLocation("/post-preview");
        }, 2000); // 2-second delay
      } else {
        throw new Error(data.message || "Failed to upload images");
      }
    } catch (error) {
      console.error("Error uploading images:", error);
      toast({
        title: t("toast.uploadError.title"),
        description: t("toast.uploadError.description"),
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
          {t("title")}
        </div>
        <div className="w-24"></div> {/* Empty div for alignment */}
      </div>

      {/* Upload section */}
      <Card className="p-6">
        <div className="text-lg font-medium mb-4">{t("header")}</div>
        <p className="text-sm text-gray-500 mb-6">
          {t("description", { maxImages: MAX_IMAGES })}
          <span className="block mt-1 text-xs text-blue-500">
            {t("videoLimit")}
          </span>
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
            <FiImage
              className={`h-12 w-12 mb-4 ${isDragging ? "text-pink-500" : "text-gray-400"}`}
            />
            <p className="text-sm text-gray-600 mb-2">
              {isDragging ? t("dropzone.dragging") : t("dropzone.default")}
            </p>
            <Button
              onClick={(e) => {
                e.stopPropagation();
                triggerFileInput();
              }}
              className="mt-2 bg-gradient-to-r from-pink-500 to-purple-500 text-white"
            >
              <FiUpload className="h-4 w-4 mr-2" />
              {t("dropzone.button")}
            </Button>
          </div>
        </div>

        {/* Selected files preview */}
        {selectedFiles.length > 0 && (
          <div className="mt-4">
            <div className="text-sm font-medium mb-2">
              {t("selectedMedia.title", {
                count: selectedFiles.length,
                max: MAX_IMAGES,
              })}
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {selectedFiles.map((file, index) => (
                <div key={index} className="relative group">
                  <div className="aspect-square bg-gray-100 rounded-md overflow-hidden">
                    {file.type.startsWith("video/") ? (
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
                  <span className="animate-pulse">
                    {t("uploadButton.loading")}
                  </span>
                  <span className="ml-2">{uploadProgress}%</span>
                </>
              ) : (
                <>
                  <FiCheck className="h-4 w-4 mr-2" />
                  {t("uploadButton.default")}
                </>
              )}
            </Button>
          </div>
        )}
      </Card>
      <FloatingButton />
    </div>
  );
}
