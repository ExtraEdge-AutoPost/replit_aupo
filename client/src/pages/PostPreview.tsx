import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Calendar } from "@/components/ui/calendar";
import { ImageCropper } from "@/components/ui/image-cropper";
import DownloadButton from "@/components/DownloadButton.enhanced";
import { KeywordButton } from "@/components/ui/keyword-button";
import {
  FiHeart,
  FiMessageCircle,
  FiSend,
  FiMoreHorizontal,
  FiCalendar,
  FiEdit,
  FiTrash2,
  FiX,
  FiUser,
  FiPlus,
  FiThumbsUp,
  FiAward,
  FiStar,
  FiCamera,
  FiSmile,
  FiCoffee,
  FiMusic,
  FiImage,
  FiFileText,
  FiPenTool,
  FiSave,
  FiCopy,
} from "react-icons/fi";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useMutation } from "@tanstack/react-query";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { FloatingButton } from "@/components/ui/floating-button";

interface ImageData {
  originalName: string;
  fileName: string;
  width: number;
  height: number;
  url: string;
  id?: number; // The post ID from the server for draft posts
  caption?: string; // Caption from server for draft posts
  headline?: string; // Headline from server for draft posts
  main_content?: string; // Main content from server for draft posts
  hashtags?: string; // Hashtags from server for draft posts
  scheduledFor?: Date | null; // Scheduled date from server
  isVideo?: boolean; // Whether the file is a video
  duration?: number | null; // For videos, the length in seconds
  type?: "image" | "video"; // Type of media
}

interface TrendingResponse {
  success: boolean;
  keywords: string[];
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

interface AccountPromptResponse {
  success: boolean;
  prompt: string | null;
}

// Function to generate related content based on the image filename and index
const generateContentForImage = (
  fileName: string,
  index: number,
): { caption: string; hashtags: string[] } => {
  // Extract categories based on file names
  const categories = [
    "travel",
    "food",
    "fashion",
    "nature",
    "lifestyle",
    "fitness",
    "technology",
  ];

  // Select a category based on the index
  const category = categories[index % categories.length];

  // Generate captions based on the category
  const captions = {
    travel:
      "Exploring new horizons and creating unforgettable memories. The journey is the destination!",
    food: "Savoring the flavors of life. Good food, good mood!",
    fashion:
      "Style is a way to say who you are without having to speak. Express yourself!",
    nature:
      "Connecting with nature's beauty. The earth has music for those who listen.",
    lifestyle:
      "Living my best life, one day at a time. Embracing every moment!",
    fitness:
      "The only bad workout is the one that didn't happen. Pushing limits!",
    technology:
      "Embracing innovation and the future of technology. The possibilities are endless!",
  };

  // Generate hashtags based on the category
  const hashtagsByCategory = {
    travel: [
      "#wanderlust",
      "#travelgram",
      "#adventure",
      "#explore",
      "#journey",
    ],
    food: ["#foodie", "#tasty", "#instafood", "#delicious", "#healthyeating"],
    fashion: [
      "#style",
      "#fashionista",
      "#ootd",
      "#trendsetter",
      "#fashionweek",
    ],
    nature: [
      "#naturelover",
      "#outdoors",
      "#earthfocus",
      "#natureshot",
      "#wilderness",
    ],
    lifestyle: [
      "#lifegoals",
      "#mindfulness",
      "#inspiration",
      "#dailylife",
      "#positive",
    ],
    fitness: ["#fitfam", "#workout", "#active", "#strong", "#fitness"],
    technology: ["#tech", "#innovation", "#digital", "#future", "#gadgets"],
  };

  return {
    caption: captions[category as keyof typeof captions],
    hashtags: hashtagsByCategory[category as keyof typeof hashtagsByCategory],
  };
};

// Function to generate specific date for posts
const generatePostDate = (index: number): string => {
  const date = new Date();
  date.setDate(date.getDate() + index); // Each post is one day apart

  return date
    .toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    })
    .toUpperCase();
};

export default function PostPreview() {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [images, setImages] = useState<ImageData[]>([]);
  const [accountName, setAccountName] = useState<string>("");
  const [accountBio, setAccountBio] = useState<string>("");
  const [businessName, setBusinessName] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [publishingAll, setPublishingAll] = useState(false);
  const [publishingIndices, setPublishingIndices] = useState<number[]>([]);
  const [imageTitles, setImageTitles] = useState<string[]>([]);
  const [userId, setUserId] = useState<number | null>(null);
  const [userInfo, setUserInfo] = useState<any>(null);
  const [postDates, setPostDates] = useState<Date[]>([]);
  const [editingDateIndex, setEditingDateIndex] = useState<number | null>(null);
  const [deleteConfirmIndex, setDeleteConfirmIndex] = useState<number | null>(
    null,
  );
  const [editingImageIndex, setEditingImageIndex] = useState<number | null>(
    null,
  );
  const [menuOpenIndex, setMenuOpenIndex] = useState<number | null>(null);
  const [editingCaptionIndex, setEditingCaptionIndex] = useState<number | null>(
    null,
  );
  const [editedCaptions, setEditedCaptions] = useState<{
    [key: number]: string;
  }>({});
  const [textGenerateIndex, setTextGenerateIndex] = useState<number | null>(
    null,
  );
  const [selectedKeywords, setSelectedKeywords] = useState<{
    [key: number]: string[];
  }>({});
  const [captionText, setCaptionText] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"trending" | "related">(
    "trending",
  );
  const [trendingKeywords, setTrendingKeywords] = useState<string[]>([]);
  const [editingTime, setEditingTime] = useState<{
    hour: string;
    minute: string;
  }>({
    hour: "10",
    minute: "00",
  });
  const [pendingImages, setPendingImages] = useState<
    { index: number; files: File[] }[]
  >([]);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [sharedPrompt, setSharedPrompt] = useState<string>("");
  const [isEditingPrompt, setIsEditingPrompt] = useState(false);
  const [generatingCaptions, setGeneratingCaptions] = useState<{
    [key: number]: boolean;
  }>({});
  const [customPrompt, setCustomPrompt] = useState<string>(""); // Add custom prompt state
  const [isEditingCustomPrompt, setIsEditingCustomPrompt] = useState(false); // Add custom prompt editing state
  const [accountPrompt, setAccountPrompt] = useState<string>(""); // Account-specific prompt
  const [isEditingAccountPrompt, setIsEditingAccountPrompt] = useState(false); // Account prompt editing state
  const [currentInstagramAccountId, setCurrentInstagramAccountId] = useState<
    number | null
  >(null); // Current account ID

  // Fetch trending keywords
  const {
    data: trendingData,
    isLoading: isLoadingTrends,
    error: trendsError,
  } = useQuery<TrendingResponse>({
    queryKey: ["trending-keywords"],
    queryFn: async () => {
      const response = await fetch("/api/trending-keywords");
      if (!response.ok) {
        throw new Error(t("error.fetchTrendingKeywords"));
      }
      return response.json();
    },
  });

  // Fetch shared prompt
  const {
    data: sharedPromptData,
    isLoading: isLoadingSharedPrompt,
    error: sharedPromptError,
    refetch: refetchSharedPrompt,
  } = useQuery<SharedPromptResponse>({
    queryKey: ["shared-prompt"],
    queryFn: async () => {
      const response = await fetch("/api/shared-prompt");
      if (!response.ok) {
        throw new Error(t("error.fetchSharedPrompt"));
      }
      return response.json();
    },
  });

  // Save shared prompt mutation
  const saveSharedPromptMutation = useMutation({
    mutationFn: async (promptText: string) => {
      const response = await fetch("/api/shared-prompt", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          promptText,
          lastUpdatedBy: userId,
        }),
      });

      if (!response.ok) {
        throw new Error(t("error.saveSharedPrompt"));
      }

      return response.json();
    },
    onSuccess: () => {
      setIsEditingPrompt(false);
      refetchSharedPrompt();
      toast({
        title: t("sharedPrompt.saveSuccess.title", "Prompt Saved"),
        description: t(
          "sharedPrompt.saveSuccess.description",
          "Your prompt is now available to all users.",
        ),
      });
    },
    onError: (error) => {
      toast({
        title: t("sharedPrompt.saveError.title", "Save Failed"),
        description: t(
          "sharedPrompt.saveError.description",
          "Could not save the shared prompt.",
        ),
        variant: "destructive",
      });
      console.error("Error saving shared prompt:", error);
    },
  });

  useEffect(() => {
    if (trendingData?.success) {
      setTrendingKeywords(trendingData.keywords);
    }
  }, [trendingData]);

  // Effect to update shared prompt state from query data
  useEffect(() => {
    if (sharedPromptData?.success && sharedPromptData.prompt) {
      setSharedPrompt(sharedPromptData.prompt.promptText);
    }
  }, [sharedPromptData]);

  // Fetch account data and draft posts from server
  useEffect(() => {
    const fetchDraftPosts = async () => {
      try {
        const savedAccount = sessionStorage.getItem("accountInfo");
        const userInfoJson = sessionStorage.getItem("userInfo");
        let userId = null;

        if (userInfoJson) {
          try {
            const userInfo = JSON.parse(userInfoJson);
            userId = userInfo.id;
            setAccountName(userInfo.username || "");
          } catch (e) {
            console.error(t("error.parsingUserInfo"), e);
          }
        }

        if (!userId && savedAccount) {
          try {
            const accountInfo = JSON.parse(savedAccount);
            userId = accountInfo.userId;
            setAccountName(
              accountInfo.username || accountInfo.accountName || "",
            );
          } catch (e) {
            console.error(t("error.parsingAccountInfo"), e);
          }
        }

        if (userId) {
          // First, fetch Instagram account information to get bio and business name
          try {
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
                console.log(
                  "Raw Instagram account object properties:",
                  Object.keys(instagramAccount),
                );

                // Check all properties to see what we actually have in the account object
                for (const key in instagramAccount) {
                  console.log(
                    `Instagram account property "${key}":`,
                    instagramAccount[key],
                  );
                }

                // Set Instagram account information using correct property names
                // We need to be careful about the exact property names coming from the server
                setAccountName(
                  instagramAccount.username ||
                    instagramAccount.accountName ||
                    "",
                );
                setBusinessName(instagramAccount.businessName || "");
                setAccountBio(instagramAccount.bio || "");
                setCurrentInstagramAccountId(instagramAccount.id);

                console.log("Instagram account info set to:");
                console.log(
                  "- Account ID:",
                  instagramAccount.id || "(unknown)",
                );
                console.log(
                  "- Account name:",
                  instagramAccount.username ||
                    instagramAccount.accountName ||
                    "(empty)",
                );
                console.log(
                  "- Business name:",
                  instagramAccount.businessName || "(empty)",
                );
                console.log(
                  "- Account bio:",
                  instagramAccount.bio || "(empty)",
                );
              } else {
                console.log(
                  "No Instagram accounts found in response or empty accounts array",
                );
              }
            } else {
              console.error(
                "Failed to fetch Instagram accounts, response status:",
                accountsResponse.status,
              );
            }
          } catch (error) {
            console.error("Error fetching Instagram account data:", error);
          }

          // Then fetch the draft posts
          const response = await fetch(`/api/draft-posts/${userId}`);
          if (!response.ok) {
            throw new Error(t("error.fetchDraftPosts"));
          }
          const data = await response.json();

          if (
            data.success &&
            Array.isArray(data.posts) &&
            data.posts.length > 0
          ) {
            const draftImages = data.posts.map((post: any) => {
              const isVideo = /\.(mp4|mov|webm|avi|mkv)$/i.test(
                post.imageUrl || "",
              );
              return {
                url: post.imageUrl,
                originalName: post.imageUrl.split("/").pop() || "media.unknown", // More generic default
                fileName: post.imageUrl.split("/").pop() || "media.unknown", // More generic default
                width: 500, // Placeholder, ideally backend provides this
                height: 500, // Placeholder, ideally backend provides this
                id: post.id,
                caption: post.caption,
                headline: post.headline,
                main_content: post.main_content,
                hashtags: post.hashtags,
                scheduledFor: post.scheduledFor
                  ? new Date(post.scheduledFor)
                  : null,
                isVideo: isVideo, // Set based on extension
                type: isVideo ? "video" : ("image" as "video" | "image"), // Set type
                // duration: null, // Ideally backend provides this for videos
              };
            });
            setImages(draftImages);
            setImageTitles(
              draftImages.map(
                (post: any, index: number) =>
                  post.headline || t("imageTitleDefault", { index: index + 1 }),
              ),
            );
            const initialDates = draftImages.map((post: any, index: number) => {
              if (post.scheduledFor) return new Date(post.scheduledFor);
              const date = new Date();
              date.setDate(date.getDate() + index);
              const kstOffset = 9 * 60;
              const localOffset = date.getTimezoneOffset();
              const totalOffsetMinutes = kstOffset + localOffset;
              date.setHours(10, 0, 0, 0);
              date.setMinutes(date.getMinutes() + totalOffsetMinutes);
              return date;
            });
            setPostDates(initialDates);
            // Create a caption map from database content and ensure non-empty values
            const captionsMap: { [key: number]: string } = {};
            draftImages.forEach((image: any, index: number) => {
              // Use main_content if available, otherwise use caption
              // Only add content that exists and isn't empty
              if (image.main_content && image.main_content.trim() !== "") {
                captionsMap[index] = image.main_content;
                console.log(
                  `Loaded existing main_content from database for image ${index}: "${image.main_content.substring(0, 30)}..."`,
                );
              } else if (image.caption && image.caption.trim() !== "") {
                captionsMap[index] = image.caption;
                console.log(
                  `Loaded existing caption from database for image ${index}: "${image.caption.substring(0, 30)}..."`,
                );
              }
            });
            setEditedCaptions(captionsMap);

            // Mark captions as already loaded if any exist to prevent regeneration
            if (Object.keys(captionsMap).length > 0) {
              console.log(
                "Using existing captions from database - caption generation skipped",
              );
            }
          } else {
            fallbackToSessionStorage();
          }
        } else {
          fallbackToSessionStorage();
        }
      } catch (error) {
        console.error(t("error.fetchDraftPostsGeneric"), error);
        fallbackToSessionStorage();
      }
      setLoading(false);
    };

    const fallbackToSessionStorage = () => {
      console.log(t("log.fallbackToSessionStorage"));
      const savedImages = sessionStorage.getItem("uploadedImages");
      const savedAccount = sessionStorage.getItem("accountInfo");
      if (savedImages) {
        try {
          const parsedImages = JSON.parse(savedImages);
          setImages(parsedImages);
          setImageTitles(
            parsedImages.map(
              (image: any, index: number) =>
                image.headline || t("imageTitleDefault", { index: index + 1 }),
            ),
          );
          const initialDates = parsedImages.map((_: any, index: number) => {
            const date = new Date();
            date.setDate(date.getDate() + index);
            const kstOffset = 9 * 60;
            const localOffset = date.getTimezoneOffset();
            const totalOffsetMinutes = kstOffset + localOffset;
            date.setHours(10, 0, 0, 0);
            date.setMinutes(date.getMinutes() + totalOffsetMinutes);
            return date;
          });
          setPostDates(initialDates);
        } catch (e) {
          console.error(t("error.parsingSavedImages"), e);
        }
      }
      if (savedAccount) {
        try {
          const accountInfo = JSON.parse(savedAccount);
          setAccountName(accountInfo.username || "");
          if (accountInfo.bio) {
            setAccountBio(accountInfo.bio);
          }
          if (accountInfo.businessName) {
            setBusinessName(accountInfo.businessName);
          }
        } catch (e) {
          console.error(t("error.parsingAccountInfo"), e);
        }
      }
    };

    fetchDraftPosts();
  }, [t]);

  // Effect to auto-resize textareas when they are first rendered or when titles change
  useEffect(() => {
    const textareas = document.querySelectorAll("textarea");
    textareas.forEach((textarea) => {
      textarea.style.height = "auto";
      textarea.style.height = `${textarea.scrollHeight}px`;
    });
  }, [imageTitles]);

  // Effect to get user ID from session storage
  useEffect(() => {
    let foundUserId: number | null = null;
    const userInfoString = sessionStorage.getItem("userInfo");
    if (userInfoString) {
      try {
        const parsedUserInfo = JSON.parse(userInfoString);
        setUserInfo(parsedUserInfo); // Keep setting userInfo state
        if (parsedUserInfo && parsedUserInfo.id) {
          foundUserId = parsedUserInfo.id; // Prioritize userInfo.id
        }
      } catch (error) {
        console.error(t("error.parsingUserInfo"), error);
      }
    }

    // Fallback to accountInfo only if userId wasn't found in userInfo
    // Also extract bio here
    const savedAccount = sessionStorage.getItem("accountInfo");
    if (savedAccount) {
      try {
        const accountInfo = JSON.parse(savedAccount);
        if (foundUserId === null && accountInfo.userId) {
          foundUserId = accountInfo.userId; // Use accountInfo.userId as fallback
        }
        // Set accountName, accountBio and businessName from accountInfo if available
        if (accountInfo.username) {
          setAccountName(accountInfo.username);
        }
        if (accountInfo.bio) {
          setAccountBio(accountInfo.bio);
        }
        if (accountInfo.businessName) {
          setBusinessName(accountInfo.businessName);
        }
      } catch (e) {
        console.error(t("error.parsingAccountInfo"), e);
      }
    }

    setUserId(foundUserId); // Set the userId state
  }, [t]);

  // Effect to set editingTime when editingDateIndex changes
  useEffect(() => {
    if (editingDateIndex !== null && postDates[editingDateIndex]) {
      const currentDate = postDates[editingDateIndex];
      setEditingTime({
        hour: currentDate.getHours().toString().padStart(2, "0"),
        minute: currentDate.getMinutes().toString().padStart(2, "0"),
      });
    }
  }, [editingDateIndex, postDates]);

  // --- Caption Generation Effect ---
  useEffect(() => {
    const generateInitialCaptions = async () => {
      if (images.length > 0 && userInfo) {
        console.log("Starting initial caption generation check...");

        // Create context from user/account info
        const context = `Business Name: ${userInfo?.businessName || "N/A"}, Bio: ${userInfo?.bio || "N/A"}`;

        // Prepare indices that need caption generation
        const indicesToGenerate = images.reduce((acc, img, index) => {
          // Check if the image already has a main_content or caption from the database
          const hasExistingContent =
            (img.main_content && img.main_content.trim() !== "") ||
            (img.caption && img.caption.trim() !== "");

          // Only generate captions for images without content from database and not already generating
          if (
            !hasExistingContent &&
            (editedCaptions[index] === undefined ||
              editedCaptions[index] === "") &&
            !generatingCaptions[index]
          ) {
            acc.push(index);
          } else if (
            hasExistingContent &&
            (editedCaptions[index] === undefined ||
              editedCaptions[index] === "")
          ) {
            // If image has content from database but not in state, update state without generating
            const updatedCaptions = { ...editedCaptions };
            // Prefer main_content if available, otherwise use caption
            updatedCaptions[index] = img.main_content || img.caption || ""; // Add fallback empty string to satisfy TypeScript
            setEditedCaptions(updatedCaptions);
          }
          return acc;
        }, [] as number[]);

        if (indicesToGenerate.length === 0) {
          console.log("No captions need generation.");
          return; // All captions exist or are being generated
        }

        // Set loading state for relevant indices
        setGeneratingCaptions((prev) => {
          const newState = { ...prev };
          indicesToGenerate.forEach((idx) => {
            newState[idx] = true;
          });
          return newState;
        });

        // Map over indices and generate captions concurrently
        const captionPromises = indicesToGenerate.map(async (index) => {
          // --- Start Variable Data Gathering ---
          console.log("---- Debug: Instagram Account Info ----");
          console.log("UserInfo object:", userInfo);
          console.log("Business Name:", businessName);
          console.log("Account Bio:", accountBio);
          console.log("Account Name:", accountName);
          console.log("-----------------------------------");

          const currentImage = images[index];
          // Use state variables that should have been populated from Instagram account
          const variables = {
            businessName: businessName || "", // This should have been set from Instagram account
            accountName: accountName || "", // This should have been set from Instagram account
            accountBio: accountBio || "", // This should have been set from Instagram account
            imageDescription: currentImage?.originalName || "image", // Simple description for now
            selectedKeywords: selectedKeywords[index]?.join(", ") || "", // Join selected keywords
            imageTitle: imageTitles[index] || "", // Use the specific image title if set
          };

          // Add the same style of debug logs as in generateCaptionWithCollaborativePrompt
          console.log("--- Generating Caption from PostPreview Page ---");
          console.log("Variables being sent to generate-preview-caption:");
          console.log(
            `  Business Name: ${variables.businessName || "(empty)"}`,
          );
          console.log(`  Account Name: ${variables.accountName || "(empty)"}`);
          console.log(`  Account Bio: ${variables.accountBio || "(empty)"}`);
          console.log(`  Image Description: ${variables.imageDescription}`);
          console.log(
            `  Selected Keywords: ${variables.selectedKeywords || "(none)"}`,
          );
          console.log(`  Image Title: ${variables.imageTitle || "(none)"}`);
          // --- End Variable Data Gathering ---

          try {
            console.log(
              `Generating caption for image index ${index} with variables:`,
              variables,
            ); // Log variables
            const response = await fetch("/api/ai/generate-preview-caption", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              // Send the structured variable data instead of just imageContext
              body: JSON.stringify({ variables: variables }),
            });

            if (!response.ok) {
              const errorData = await response.json().catch(() => ({})); // Catch JSON parse errors too
              throw new Error(
                errorData.error || `HTTP error! status: ${response.status}`,
              );
            }

            const data = await response.json();
            console.log(
              `Generated caption for image index ${index}: ${data.caption}`,
            );
            return { index, caption: data.caption };
          } catch (error) {
            console.error(
              `Failed to generate caption for image index ${index}:`,
              error,
            );
            toast({
              title: t("error.captionGenerationFailed.title"),
              description: `${t("error.captionGenerationFailed.description")} ${error instanceof Error ? error.message : ""}`,
              variant: "destructive",
            });
            return { index, caption: "" }; // Set empty caption on error
          } finally {
            // Loading state for this specific index will be turned off after Promise.all
          }
        });

        // Wait for all promises
        const results = await Promise.all(captionPromises);

        // Update captions state and turn off loading indicators
        const loadingUpdates: { [key: number]: boolean } = {}; // Store updates here
        const newCaptionsData: { [key: number]: string } = {}; // Store new captions here

        results.forEach((result) => {
          if (result) {
            // Ensure result is not undefined
            newCaptionsData[result.index] = result.caption; // Update with generated or empty caption
            loadingUpdates[result.index] = false; // Mark this index as done loading
          }
        });

        // Update captions state once with all results
        setEditedCaptions((prevCaptions) => ({
          ...prevCaptions,
          ...newCaptionsData,
        }));

        // Save generated captions to server
        for (const result of results) {
          // Check if result is valid and has a post ID
          if (result && images[result.index]?.id) {
            try {
              const postId = images[result.index].id;
              console.log(`Saving generated caption for post ID ${postId}`);
              // Use the caption directly from the result for saving
              await fetch(`/api/draft-posts/${postId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ caption: result.caption }),
              });
            } catch (error) {
              console.error(
                `Error saving caption to server for index ${result.index}:`,
                error,
              );
            }
          }
        }

        // Update loading state for all processed indices at once
        setGeneratingCaptions((prevLoading) => {
          // Create a new object combining previous state and updates
          return { ...prevLoading, ...loadingUpdates };
        });

        console.log("Caption generation attempt finished.");
      }
    };

    // Check conditions before running
    // Let it run whenever images/userInfo are ready
    if (images.length > 0 && userInfo) {
      generateInitialCaptions();
    }
    // Dependencies: Run when images, userInfo, account info change
  }, [
    images,
    userInfo,
    t,
    toast,
    editedCaptions,
    businessName,
    accountName,
    accountBio,
  ]);
  
  // Effect to load account prompt data when available
  useEffect(() => {
    if (currentInstagramAccountId) {
      // Fetch account prompt data from server
      fetch(`/api/account-prompt/${currentInstagramAccountId}`)
        .then((response) => {
          if (!response.ok) {
            throw new Error("Failed to fetch account prompt");
          }
          return response.json();
        })
        .then((data) => {
          if (data.success && data.prompt) {
            // Set both customPrompt and accountPrompt to the same value
            setCustomPrompt(data.prompt);

            console.log("Loaded account-specific prompt:", data.prompt);
          }
        })
        .catch((error) => {
          console.error("Error fetching account prompt:", error);
        });
    }
  }, [currentInstagramAccountId]);

  // Effect to update caption text when keywords change
  useEffect(() => {
    if (textGenerateIndex !== null) {
      const keywords = selectedKeywords[textGenerateIndex] || [];
      const keywordText = keywords.map((k) => `#${k}`).join(" ");
      setCaptionText(keywordText);
    } else {
      setCaptionText("");
    }
  }, [selectedKeywords, textGenerateIndex]);
  
  const formatCaption = (text: string, hashtags: string[], index: number) => {
    if (editingCaptionIndex === index) {
      const currentCaption =
        editedCaptions[index] !== undefined
          ? editedCaptions[index]
          : `${text} ${hashtags.join(" ")}`;
      return (
        <textarea
          value={currentCaption}
          onChange={(e) => handleCaptionChange(index, e.target.value)}
          className="w-full bg-gray-50 text-xs md:text-sm p-1 resize-none focus:outline-none focus:ring-1 focus:ring-blue-500 rounded mt-1"
          rows={3}
          onBlur={() => {
            if (editingCaptionIndex !== null)
              saveCaptionToServer(editingCaptionIndex);
            setEditingCaptionIndex(null);
          }}
          autoFocus
          onFocus={(e) => {
            const val = e.target.value;
            e.target.value = "";
            e.target.value = val;
          }}
          placeholder={t("captionPlaceholder")}
        />
      );
    }
    const displayText =
      editedCaptions[index] !== undefined
        ? editedCaptions[index]
        : `${text} ${hashtags.join(" ")}`;
    return (
      <div
        className="cursor-pointer"
        onClick={() => setEditingCaptionIndex(index)}
      >
        {displayText}
      </div>
    );
  };

  // Function to handle title text changes
  const handleTitleChange = (index: number, newTitle: string) => {
    const newTitles = [...imageTitles];
    newTitles[index] = newTitle;
    setImageTitles(newTitles);
  };

  // Function to handle caption text changes
  const handleCaptionChange = (index: number, newCaption: string) => {
    const updatedCaptions = { ...editedCaptions };
    updatedCaptions[index] = newCaption;
    setEditedCaptions(updatedCaptions);
  };

  // Function to save caption changes to the server
  const saveCaptionToServer = async (index: number) => {
    const image = images[index];
    if (!image || !image.id) {
      console.log(t("log.noPostIdCaption"));
      return;
    }
    const postId = image.id;

    // Get the raw caption text that the user entered
    const rawCaptionText = editedCaptions[index] || "";

    // Format the caption with the proper tags for parsing on the server
    // Put the entire content in <main_content> tags
    const formattedCaption = `<main_content>${rawCaptionText}</main_content>`;

    console.log(
      `Saving formatted caption for post ID ${postId}:`,
      formattedCaption,
    );

    try {
      const response = await fetch(`/api/draft-posts/${postId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caption: formattedCaption }),
      });

      if (!response.ok) {
        console.error(t("error.updateCaptionServer"));
      } else {
        // Update our local image state with the returned post data
        const data = await response.json();
        if (data.success && data.post) {
          // Create a new images array with the updated post data
          const updatedImages = [...images];
          updatedImages[index] = {
            ...images[index],
            caption: data.post.caption,
            headline: data.post.headline,
            main_content: data.post.main_content,
            hashtags: data.post.hashtags,
          };
          setImages(updatedImages);

          // Log the updates
          console.log(
            `Updated post at index ${index} with main_content: "${data.post.main_content?.substring(0, 30)}..."`,
          );

          // Toast to confirm the change was saved
          toast({
            title: "Caption Updated",
            description: "Your caption has been saved.",
            duration: 2000,
          });
        }
      }
    } catch (error) {
      console.error(t("error.updateCaptionServerError"), error);
      toast({
        title: "Error",
        description: "Failed to save caption. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Function to handle keyword selection
  const handleKeywordSelect = (index: number, keyword: string) => {
    // Update selected keywords for this post
    const updatedKeywords = { ...selectedKeywords };
    if (!updatedKeywords[index]) {
      updatedKeywords[index] = [];
    }

    // Add keyword if not already selected, remove if already there (toggle)
    if (updatedKeywords[index].includes(keyword)) {
      updatedKeywords[index] = updatedKeywords[index].filter(
        (k) => k !== keyword,
      );
    } else {
      updatedKeywords[index].push(keyword);
    }

    setSelectedKeywords(updatedKeywords);
  };

  // Function to handle caption text input change
  const handleCaptionTextChange = (
    e: React.ChangeEvent<HTMLTextAreaElement>,
  ) => {
    setCaptionText(e.target.value);
  };

  // Function to apply selected keywords to caption
  const applyKeywordsToCaption = (index: number) => {
    const currentCaption = editedCaptions[index] || "";
    const newCaption =
      currentCaption + (currentCaption ? " " : "") + captionText;
    const updatedCaptions = { ...editedCaptions };
    updatedCaptions[index] = newCaption;
    setEditedCaptions(updatedCaptions);
    saveCaptionToServer(index);
    setTextGenerateIndex(null);
    toast({
      title: t("toast.magicComplete.title"),
      description: t("toast.magicComplete.description"),
    });
  };

  // Function to handle date changes
  const handleDateChange = (index: number, date: Date | undefined) => {
    if (date) {
      const newDates = [...postDates];

      // Keep the time from the original date if it exists
      if (postDates[index]) {
        date.setHours(postDates[index].getHours());
        date.setMinutes(postDates[index].getMinutes());
      }

      newDates[index] = date;
      setPostDates(newDates);

      // Set the editing time to match the selected date's time
      setEditingTime({
        hour: date.getHours().toString().padStart(2, "0"),
        minute: date.getMinutes().toString().padStart(2, "0"),
      });
    }
  };

  // Function to handle time changes
  const handleTimeChange = (index: number) => {
    const hour = parseInt(editingTime.hour, 10);
    const minute = parseInt(editingTime.minute, 10);
    if (
      isNaN(hour) ||
      hour < 0 ||
      hour > 23 ||
      isNaN(minute) ||
      minute < 0 ||
      minute > 59
    ) {
      toast({
        title: t("toast.invalidTime.title"),
        description: t("toast.invalidTime.description"),
        variant: "destructive",
      });
      return;
    }
    const newDates = [...postDates];
    const date = new Date(postDates[index]);
    date.setHours(hour);
    date.setMinutes(minute);
    newDates[index] = date;
    setPostDates(newDates);
    setEditingDateIndex(null);
    saveScheduleToServer(index, date);
    toast({
      title: t("toast.scheduleUpdated.title"),
      description: t("toast.scheduleUpdated.description", {
        index: index + 1,
        date: date.toLocaleDateString("en-US"),
        time: date.toLocaleTimeString([], {
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
        }),
      }),
    });
  };

  // Function to save schedule to server
  const saveScheduleToServer = async (index: number, scheduledDate: Date) => {
    const image = images[index];
    if (!image || !image.id) {
      console.log(t("log.noPostIdSchedule"));
      return;
    }
    const postId = image.id;
    try {
      const response = await fetch(`/api/draft-posts/${postId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scheduledFor: scheduledDate.toISOString() }),
      });
      if (!response.ok) console.error(t("error.updateScheduleServer"));
    } catch (error) {
      console.error(t("error.updateScheduleServerError"), error);
    }
  };

  // Function to handle shared prompt editing
  const handleEditPrompt = () => {
    setIsEditingPrompt(true);
  };

  // Function to save the shared prompt
  const handleSavePrompt = () => {
    if (!userId) {
      toast({
        title: t("sharedPrompt.loginRequired.title", "Login Required"),
        description: t(
          "sharedPrompt.loginRequired.description",
          "Please log in to save a shared prompt.",
        ),
        variant: "destructive",
      });
      return;
    }

    saveSharedPromptMutation.mutate(sharedPrompt);
  };

  // Function to handle prompt text changes
  const handlePromptChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setSharedPrompt(e.target.value);
  };

  // Function to handle account prompt changes
  const handleAccountPromptChange = (
    e: React.ChangeEvent<HTMLTextAreaElement>,
  ) => {
    setAccountPrompt(e.target.value);
  };

  // Function to handle custom prompt editing
  const handleEditCustomPrompt = () => {
    setIsEditingCustomPrompt(true);
  };

  // Function to handle custom prompt cancellation
  const handleCancelCustomPrompt = () => {
    setIsEditingCustomPrompt(false);
  };

  // Function to save the custom prompt
  const handleSaveCustomPrompt = () => {
    if (!currentInstagramAccountId) {
      toast({
        title: t("customPrompt.error.title", "No Account Selected"),
        description: t(
          "customPrompt.error.description",
          "Please select an Instagram account first.",
        ),
        variant: "destructive",
      });
      return;
    }

    // Save to server using the account-prompt endpoint
    fetch(`/api/account-prompt/${currentInstagramAccountId}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        promptText: customPrompt,
      }),
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to save account prompt");
        }
        return response.json();
      })
      .then((data) => {
        if (data.success) {
          setIsEditingCustomPrompt(false);
          toast({
            title: t("customPrompt.saveSuccess.title", "Account Prompt Saved"),
            description: t(
              "customPrompt.saveSuccess.description",
              "Your account-specific prompt has been saved.",
            ),
          });
        } else {
          throw new Error(data.message || "Failed to save account prompt");
        }
      })
      .catch((error) => {
        console.error("Error saving account prompt:", error);
        toast({
          title: t("customPrompt.saveError.title", "Save Failed"),
          description: t(
            "customPrompt.saveError.description",
            "Could not save the account prompt.",
          ),
          variant: "destructive",
        });
      });
  };

  // Function to handle custom prompt text changes
  const handleCustomPromptChange = (
    e: React.ChangeEvent<HTMLTextAreaElement>,
  ) => {
    setCustomPrompt(e.target.value);
  };

  // Helper function to render prompt text with variable highlighting
  const renderPromptWithVariables = (text: string) => {
    const parts = text.split(/(\%subject\%|\%summary\%|\%business\%)/g);
    return parts.map((part, index) => {
      if (part === "%subject%") {
        return (
          <span
            key={index}
            className="bg-blue-100 text-blue-800 px-1 py-0.5 rounded-sm font-medium mx-0.5"
          >
            {accountName || t("sharedPrompt.variable.subject", "Account Name")}
          </span>
        );
      } else if (part === "%summary%") {
        return (
          <span
            key={index}
            className="bg-green-100 text-green-800 px-1 py-0.5 rounded-sm font-medium mx-0.5"
          >
            {accountBio || t("sharedPrompt.variable.summary", "Bio/Summary")}
          </span>
        );
      } else if (part === "%business%") {
        return (
          <span
            key={index}
            className="bg-amber-100 text-amber-800 px-1 py-0.5 rounded-sm font-medium mx-0.5"
          >
            {businessName ||
              t("sharedPrompt.variable.business", "Business Name")}
          </span>
        );
      } else {
        return part; // Return plain text part
      }
    });
  };

  // Function to delete a post
  const handleDeletePost = async (index: number) => {
    const image = images[index];
    const postId = image?.id;
    if (postId) {
      try {
        const response = await fetch(`/api/draft-posts/${postId}`, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
        });
        if (!response.ok) {
          console.error(t("error.deletePostServer"));
          toast({
            title: t("toast.deleteErrorServer.title"),
            description: t("toast.deleteErrorServer.description"),
            variant: "destructive",
          });
        }
      } catch (error) {
        console.error(t("error.deletePostServerError"), error);
      }
    }
    const newImages = [...images];
    newImages.splice(index, 1);
    setImages(newImages);
    const newTitles = [...imageTitles];
    newTitles.splice(index, 1);
    setImageTitles(newTitles);
    const newDates = [...postDates];
    newDates.splice(index, 1);
    setPostDates(newDates);
    sessionStorage.setItem("uploadedImages", JSON.stringify(newImages));
    toast({
      title: t("toast.postDeleted.title"),
      description: t("toast.postDeleted.description", { index: index + 1 }),
    });
    setDeleteConfirmIndex(null);
  };

  // Function to handle temporary image change
  const handleImageSelect = (newImages: File[]) => {
    if (newImages && newImages.length > 0) {
      setPendingImages([
        { index: editingImageIndex as number, files: newImages },
      ]);

      // Auto-process the image when selected
      if (editingImageIndex !== null) {
        handleImageChange(editingImageIndex);
      }
    }
  };

  // Function to process and replace the image
  const handleImageChange = (index: number) => {
    const pendingImage = pendingImages.find((p) => p.index === index);
    if (!pendingImage || !pendingImage.files.length) return;
    setIsProcessingImage(true);
    const formData = new FormData();
    formData.append("images", pendingImage.files[0]);
    toast({
      title: t("toast.processingImage.title"),
      description: t("toast.processingImage.description"),
    });
    fetch("/api/upload-images", { method: "POST", body: formData })
      .then((response) => response.json())
      .then((data) => {
        if (data.success && data.images.length > 0) {
          const newImagesArray = [...images];
          newImagesArray[index] = data.images[0];
          setImages(newImagesArray);
          sessionStorage.setItem(
            "uploadedImages",
            JSON.stringify(newImagesArray),
          );
          toast({
            title: t("toast.imageUpdated.title"),
            description: t("toast.imageUpdated.description", {
              index: index + 1,
            }),
          });
          setPendingImages(pendingImages.filter((p) => p.index !== index));
        } else {
          toast({
            title: t("toast.imageError.title"),
            description: t("toast.imageError.description"),
            variant: "destructive",
          });
        }
      })
      .catch((error) => {
        console.error(t("error.uploadImageError"), error);
        toast({
          title: t("toast.uploadError.title"),
          description: t("toast.uploadError.description"),
          variant: "destructive",
        });
      })
      .finally(() => {
        setIsProcessingImage(false);
        setEditingImageIndex(null);
      });
  };

  // Handle publishing for individual post
  const handlePublish = (index?: number) => {
    if (index !== undefined) {
      publishSinglePost(index);
    } else {
      publishAllPosts();
    }
  };

  // Function to publish a single post
  const publishSinglePost = async (index: number) => {
    const userInfo = sessionStorage.getItem("userInfo");
    if (!userInfo) {
      setLocation(`/auth?returnUrl=${encodeURIComponent("/post-preview")}`);
      return;
    }
    // Redirect to Connect Meta account page instead of publishing
    //setLocation("/connect-meta");
    
    const { id: postId } = images[index];
    // fetch publish-post
    try {
      const response = await fetch(`/api/publish-post/${postId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      }); 
      if (!response.ok) { throw new Error("Failed to publish post response");}
      const result = await response.json();
      if (result.success) { 
        setPublishingIndices((prev) => [...prev, index]);
        toast({
          title: t("toast.publishSingleSuccess.title"),
          description: t("toast.publishSingleSuccess.description"),
        });
        console.log(`publishSinglePost success : ${JSON.stringify(result)}`);
      }
      else throw new Error(`Failed to publish post : ${result.error}`); 
    } catch (error) {
      console.error(`[publishSinglePost Err] - ${error}`);
      toast({
        title: t("toast.publishError.title"),
        description: t("toast.publishError.description"),
        variant: "destructive",
      });
    }
  };

  const publishAllPosts = async () => {
    const userInfo = sessionStorage.getItem("userInfo");
    if (!userInfo) {
      setLocation(`/auth?returnUrl=${encodeURIComponent("/post-preview")}`);
      return;
    }

    // Redirect to Connect Meta account page instead of publishing
    setLocation("/connect-meta");
    return;

    // The code below is now unreachable, kept for reference
    setPublishingAll(true);
    try {
      // const response = await fetch("/api/publish-all-posts", { method: "POST", headers: {"Content-Type": "application/json"} }); // Assuming endpoint exists
      // Mock success for now
      await new Promise((resolve) => setTimeout(resolve, 2000)); // Simulate network delay
      // if (response.ok) { const data = await response.json();
      toast({
        title: t("toast.publishAllSuccess.title"),
        description: t("toast.publishAllSuccess.description", {
          count: images.length,
        }),
      });
      // } else { throw new Error("Failed to publish posts"); }
    } catch (error) {
      console.error(t("error.publishAllError"), error);
      toast({
        title: t("toast.publishError.title"),
        description: t("toast.publishError.description"),
        variant: "destructive",
      });
    } finally {
      setPublishingAll(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-6 h-6 border-2 border-gray-300 border-t-black rounded-full animate-spin"></div>
      </div>
    );
  }

  if (images.length === 0) {
    return (
      <div className="container mx-auto px-4 py-6 md:py-8 max-w-4xl">
        <div className="flex justify-between items-center mb-6">
          <Link href={userInfo ? "/post-preview" : "/"}>
            <div className="text-2xl font-semibold flex items-center cursor-pointer">
              <div className="bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
                {t("common:appName")}
              </div>
            </div>
          </Link>
          <div className="flex items-center gap-4">
            {userInfo && (
              <Link href="/profile">
                <div className="flex items-center space-x-2 group cursor-pointer">
                  <div className="w-8 h-8 bg-gradient-to-r from-pink-500 to-purple-500 rounded-full flex items-center justify-center transition-transform group-hover:scale-110">
                    <FiUser className="text-white" />
                  </div>
                  <span className="text-sm font-medium group-hover:text-pink-600">
                    {userInfo.username || t("profileLink")}
                  </span>
                </div>
              </Link>
            )}
          </div>
        </div>
        <div className="text-center py-8 md:py-16">
          <div className="mb-6 flex justify-center">
            <div className="w-24 h-24 md:w-32 md:h-32 bg-gray-100 rounded-full flex items-center justify-center">
              <FiImage className="w-12 h-12 md:w-16 md:h-16 text-gray-300" />
            </div>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold mb-4 bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
            {t("postPreview.emptyState.title")}
          </h1>
          <p className="text-gray-600 max-w-md mx-auto mb-8">
            {t("emptyState.description")}
          </p>
          <Button
            onClick={() => setLocation("/upload-images")}
            className="bg-gradient-to-r from-pink-500 to-purple-500 text-white px-8 py-3 rounded-full text-lg font-medium flex items-center gap-2 mx-auto"
          >
            <FiPlus className="h-5 w-5" />
            {t("emptyState.button")}
          </Button>
        </div>
      </div>
    );
  }

  const iconComponents = [
    FiCamera,
    FiStar,
    FiAward,
    FiThumbsUp,
    FiSmile,
    FiCoffee,
    FiMusic,
  ];

  return (
    <div className="container mx-auto px-4 py-6 md:py-8 max-w-4xl">
      <div className="flex justify-between items-center mb-6">
        <Link href={userInfo ? "/post-preview" : "/"}>
          <div className="text-2xl font-semibold flex items-center cursor-pointer">
            <div className="bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
              {t("common:appName")}
            </div>
          </div>
        </Link>
        <div className="flex items-center gap-4">
          <Button
            onClick={() => setLocation("/upload-images")}
            className="bg-gradient-to-r from-pink-500 to-purple-500 text-white text-sm h-9 flex items-center gap-1"
          >
            <FiPlus className="h-4 w-4" />
            {t("postPreview.shareStoryButton")}
          </Button>
          {userInfo && (
            <Link href="/profile">
              <div className="flex items-center space-x-2 group cursor-pointer">
                <div className="w-8 h-8 bg-gradient-to-r from-pink-500 to-purple-500 rounded-full flex items-center justify-center transition-transform group-hover:scale-110">
                  <FiUser className="text-white" />
                </div>
                <span className="text-sm font-medium group-hover:text-pink-600">
                  {userInfo.username || t("profileLink")}
                </span>
              </div>
            </Link>
          )}
        </div>
      </div>
      <h1 className="text-2xl md:text-3xl font-bold mb-3 md:mb-6 text-center bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
        {t("postPreview.pageTitle")}
      </h1>
      <p className="text-center text-gray-600 text-sm md:text-base mb-2">
        {t("postPreview.pageSubtitle", { count: images.length })}
      </p>
      <p className="text-center text-pink-600 text-xs md:text-sm mb-1 font-medium">
        {t("postPreview.captionEditHint")}
      </p>
      <p className="text-center text-gray-600 text-xs mb-3">
        {t("postPreview.captionEditHintEnter")}
      </p>
      <div className="flex justify-center mb-6 md:mb-8">
        <Button
          onClick={publishAllPosts}
          className="bg-gradient-to-r from-pink-500 to-purple-500 text-sm md:text-base h-10 md:h-11 w-full max-w-xs"
          disabled={publishingAll || publishingIndices.length > 0}
        >
          {publishingAll ? (
            <span className="flex items-center justify-center">
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
              {t("publishingButton.publishing")}
            </span>
          ) : (
            t("postPreview.publishAllButton")
          )}
        </Button>
      </div>

      {/* Shared Prompt Section */}
      <div className="mb-8 bg-gray-50 rounded-lg p-4 border border-gray-200">
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-lg font-medium text-gray-800 flex items-center">
            <FiPenTool className="mr-2 text-pink-500" />
            {t("sharedPrompt.title", "Collaborative Prompt")}
          </h3>
          {isEditingPrompt ? (
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setIsEditingPrompt(false)}
                className="text-gray-500"
              >
                <FiX className="w-4 h-4 mr-1" />
                {t("sharedPrompt.cancel", "Cancel")}
              </Button>
              <Button
                size="sm"
                onClick={handleSavePrompt}
                className="bg-gradient-to-r from-pink-500 to-purple-500 text-white"
                disabled={saveSharedPromptMutation.isPending}
              >
                {saveSharedPromptMutation.isPending ? (
                  <span className="flex items-center">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-1"></div>
                    {t("sharedPrompt.saving", "Saving...")}
                  </span>
                ) : (
                  <>
                    <FiSave className="w-4 h-4 mr-1" />
                    {t("sharedPrompt.save", "Save")}
                  </>
                )}
              </Button>
            </div>
          ) : (
            <Button
              size="sm"
              variant="outline"
              onClick={handleEditPrompt}
              className="text-pink-600 border-pink-300 hover:bg-pink-50"
            >
              <FiEdit className="w-4 h-4 mr-1" />
              {t("sharedPrompt.edit", "Edit")}
            </Button>
          )}
        </div>

        <div className="mb-1 text-sm text-gray-500">
          {isLoadingSharedPrompt ? (
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin"></div>
              <span>{t("sharedPrompt.loading", "Loading prompt...")}</span>
            </div>
          ) : sharedPromptError ? (
            <div className="text-red-500">
              {t("sharedPrompt.error", "Failed to load shared prompt")}
            </div>
          ) : (
            <div className="text-xs text-gray-500 mb-2">
              {sharedPromptData?.prompt ? (
                <>
                  {t("sharedPrompt.lastUpdated", "Last updated")}:{" "}
                  {new Date(sharedPromptData.prompt.updatedAt).toLocaleString()}
                </>
              ) : (
                t(
                  "sharedPrompt.noPromptYet",
                  "No shared prompt yet. Be the first to create one!",
                )
              )}
            </div>
          )}
        </div>

        {isEditingPrompt ? (
          <>
            <textarea
              value={sharedPrompt}
              onChange={handlePromptChange}
              className="w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-pink-500 focus:border-transparent min-h-[100px] text-sm"
              placeholder={t(
                "sharedPrompt.placeholder",
                "Enter a prompt that others can use and build upon...",
              )}
            />
            <div className="mt-2 p-2 bg-blue-50 border border-blue-100 rounded text-xs text-gray-600">
              <p className="font-medium mb-1">
                {t(
                  "sharedPrompt.variableHelp.title",
                  "You can use these variables in your prompt:",
                )}
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li>
                  <span className="bg-blue-100 text-blue-800 px-1 py-0.5 rounded-sm font-medium">
                    %subject%
                  </span>{" "}
                  - {t("sharedPrompt.variableHelp.subject", "Account name")}
                </li>
                <li>
                  <span className="bg-green-100 text-green-800 px-1 py-0.5 rounded-sm font-medium">
                    %summary%
                  </span>{" "}
                  - {t("sharedPrompt.variableHelp.summary", "Bio/Summary")}
                </li>
                <li>
                  <span className="bg-amber-100 text-amber-800 px-1 py-0.5 rounded-sm font-medium">
                    %business%
                  </span>{" "}
                  - {t("sharedPrompt.variableHelp.business", "Business name")}
                </li>
              </ul>
            </div>
          </>
        ) : (
          <div className="bg-white border border-gray-200 rounded-md p-3 text-sm min-h-[80px] max-h-[150px] overflow-y-auto whitespace-pre-wrap">
            {sharedPrompt ? (
              renderPromptWithVariables(sharedPrompt)
            ) : (
              <span className="text-gray-400 italic">
                {t("sharedPrompt.empty", "No prompt has been shared yet.")}
              </span>
            )}
          </div>
        )}

        {!isEditingPrompt && sharedPrompt && (
          <>
            <div className="mt-2 text-xs text-gray-500 border-t border-gray-200 pt-2">
              <span className="italic">
                {t(
                  "sharedPrompt.variables.hint",
                  "Variables in the prompt will be replaced with your account information:",
                )}
              </span>{" "}
              <span className="bg-blue-100 text-blue-800 px-1 py-0.5 rounded-sm font-medium mx-0.5">
                %subject%
              </span>{" "}
              <span className="bg-green-100 text-green-800 px-1 py-0.5 rounded-sm font-medium mx-0.5">
                %summary%
              </span>{" "}
              <span className="bg-amber-100 text-amber-800 px-1 py-0.5 rounded-sm font-medium mx-0.5">
                %business%
              </span>
            </div>
            <div className="mt-3 flex justify-end">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  // Copy prompt to clipboard
                  navigator.clipboard.writeText(sharedPrompt);
                  toast({
                    title: t("sharedPrompt.copied.title", "Copied!"),
                    description: t(
                      "sharedPrompt.copied.description",
                      "Prompt copied to clipboard",
                    ),
                  });
                }}
                className="text-xs"
              >
                <FiCopy className="w-3 h-3 mr-1" />
                {t("sharedPrompt.copy", "Copy to clipboard")}
              </Button>
            </div>
          </>
        )}
      </div>

      {/* Custom Prompt Section */}
      <div className="mb-8 bg-gray-50 rounded-lg p-4 border border-gray-200">
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-lg font-medium text-gray-800 flex items-center">
            <FiPenTool className="mr-2 text-purple-500" />
            {t("customPrompt.title", "Custom Prompt")}
          </h3>
          {isEditingCustomPrompt ? (
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={handleCancelCustomPrompt}
                className="text-gray-500"
              >
                <FiX className="w-4 h-4 mr-1" />
                {t("customPrompt.cancel", "Cancel")}
              </Button>
              <Button
                size="sm"
                onClick={handleSaveCustomPrompt}
                className="bg-gradient-to-r from-pink-500 to-purple-500 text-white"
              >
                {/* Add loading state if needed */}
                <FiSave className="w-4 h-4 mr-1" />
                {t("customPrompt.save", "Save")}
              </Button>
            </div>
          ) : (
            <Button
              size="sm"
              variant="outline"
              onClick={handleEditCustomPrompt}
              className="text-purple-600 border-purple-300 hover:bg-purple-50"
            >
              <FiEdit className="w-4 h-4 mr-1" />
              {t("customPrompt.edit", "Edit")}
            </Button>
          )}
        </div>

        {isEditingCustomPrompt ? (
          <>
            <textarea
              value={customPrompt}
              onChange={handleCustomPromptChange}
              className="w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-pink-500 focus:border-transparent min-h-[100px] text-sm"
              placeholder={t(
                "customPrompt.placeholder",
                "Enter your custom prompt...",
              )}
            />
            <div className="mt-2 p-2 bg-blue-50 border border-blue-100 rounded text-xs text-gray-600">
              <p className="font-medium mb-1">
                {t(
                  "customPrompt.variableHelp.title",
                  "You can use these variables in your prompt:",
                )}
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li>
                  <span className="bg-blue-100 text-blue-800 px-1 py-0.5 rounded-sm font-medium">
                    %subject%
                  </span>{" "}
                  - {t("customPrompt.variableHelp.subject", "Account name")}
                </li>
                <li>
                  <span className="bg-green-100 text-green-800 px-1 py-0.5 rounded-sm font-medium">
                    %summary%
                  </span>{" "}
                  - {t("customPrompt.variableHelp.summary", "Bio/Summary")}
                </li>
                <li>
                  <span className="bg-amber-100 text-amber-800 px-1 py-0.5 rounded-sm font-medium">
                    %business%
                  </span>{" "}
                  - {t("customPrompt.variableHelp.business", "Business name")}
                </li>
              </ul>
            </div>
          </>
        ) : (
          <div className="bg-white border border-gray-200 rounded-md p-3 text-sm min-h-[80px] max-h-[150px] overflow-y-auto whitespace-pre-wrap">
            {customPrompt ? (
              renderPromptWithVariables(customPrompt)
            ) : (
              <span className="text-gray-400 italic">
                {t("customPrompt.empty", "Enter your custom prompt here.")}
              </span>
            )}
          </div>
        )}

        {!isEditingCustomPrompt && customPrompt && (
          <>
            <div className="mt-2 text-xs text-gray-500 border-t border-gray-200 pt-2">
              <span className="italic">
                {t(
                  "customPrompt.variables.hint",
                  "Variables in the prompt will be replaced with your account information:",
                )}
              </span>{" "}
              <span className="bg-blue-100 text-blue-800 px-1 py-0.5 rounded-sm font-medium mx-0.5">
                %subject%
              </span>{" "}
              <span className="bg-green-100 text-green-800 px-1 py-0.5 rounded-sm font-medium mx-0.5">
                %summary%
              </span>{" "}
              <span className="bg-amber-100 text-amber-800 px-1 py-0.5 rounded-sm font-medium mx-0.5">
                %business%
              </span>
            </div>
            <div className="mt-3 flex justify-end">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  try {
                    navigator.clipboard.writeText(customPrompt);
                    toast({
                      title: t("customPrompt.copied.title", "Copied!"),
                      description: t(
                        "customPrompt.copied.description",
                        "Custom prompt copied to clipboard",
                      ),
                    });
                    console.log("Custom prompt copied to clipboard."); // Add log
                  } catch (err) {
                    console.error("Failed to copy custom prompt: ", err); // Add error log
                    toast({
                      title: t("customPrompt.copyError.title", "Copy Failed"),
                      description: t(
                        "customPrompt.copyError.description",
                        "Could not copy the custom prompt to clipboard.",
                      ),
                      variant: "destructive",
                    });
                  }
                }}
                className="text-xs"
              >
                <FiCopy className="w-3 h-3 mr-1" />
                {t("customPrompt.copy", "Copy to clipboard")}
              </Button>
            </div>
          </>
        )}
      </div>

      {/* Existing Post Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6 lg:gap-8">
        {images.map((image, index) => {
          const { caption, hashtags } = generateContentForImage(
            image.fileName,
            index,
          );
          const IconComponent = iconComponents[index % iconComponents.length];

          return (
            <Card
              key={index}
              className="overflow-hidden h-full flex flex-col relative"
            >
              {/* card-header */}
              <div className="p-2 md:p-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 md:w-8 md:h-8 bg-gradient-to-r from-pink-500 to-orange-500 rounded-full flex items-center justify-center">
                    <div className="w-6 h-6 md:w-7 md:h-7 bg-white rounded-full flex items-center justify-center">
                      {index % 2 === 0 ? (
                        <span className="text-xs font-bold">
                          {accountName.charAt(0).toUpperCase()}
                        </span>
                      ) : (
                        <IconComponent className="w-3 h-3 md:w-4 md:h-4 text-gray-700" />
                      )}
                    </div>
                  </div>
                  <span className="font-semibold text-sm md:text-base">
                    {accountName}
                  </span>
                </div>

                <div className="relative">
                  <button
                    onClick={() =>
                      setMenuOpenIndex(menuOpenIndex === index ? null : index)
                    }
                    className="hover:bg-gray-100 rounded-full p-1"
                    aria-label={t("postPreview.aria.moreOptions")}
                  >
                    <FiMoreHorizontal className="w-5 h-5 md:w-6 md:h-6" />
                  </button>

                  {menuOpenIndex === index && (
                    <div className="absolute right-0 top-full mt-1 bg-white shadow-md rounded-md py-1 z-20 w-32">
                      <button
                        onClick={() => {
                          setMenuOpenIndex(null);
                          setDeleteConfirmIndex(index);
                        }}
                        className="w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-gray-100 flex items-center gap-2"
                      >
                        <FiTrash2 className="w-4 h-4" />
                        {t("postPreview.deletePostButton")}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* image-area */}
              <div
                className="flex-shrink-0 relative flex justify-center bg-gray-100"
                style={{ minHeight: "200px", maxHeight: "450px" }}
              >
                {image.isVideo ||
                image.type === "video" ||
                image.fileName.match(/\.(mp4|mov|webm|avi|mkv)$/i) ? (
                  <video
                    src={image.url || `/uploads/${image.fileName}`}
                    className="w-auto h-auto object-contain max-w-full max-h-full"
                    style={{ maxHeight: "450px" }}
                    controls
                    preload="metadata"
                  />
                ) : (
                  <img
                    src={image.url || `/uploads/${image.fileName}`}
                    alt={image.originalName}
                    className="w-auto h-auto object-contain max-w-full max-h-full"
                    style={{ maxHeight: "450px" }}
                  />
                )}

                <button
                  onClick={() => setEditingImageIndex(index)}
                  className="absolute top-2 right-2 bg-white/80 hover:bg-white text-blue-500 hover:text-blue-700 rounded-full p-2 shadow-md"
                  aria-label={t("aria.changeImage")}
                >
                  <FiEdit className="w-4 h-4" />
                </button>

                <div className="absolute bottom-0 left-0 right-0 flex justify-center mb-2 sm:mb-3 md:mb-4 px-2">
                  <div className="bg-black/70 px-2 sm:px-3 py-1 rounded max-w-[90%]">
                    <textarea
                      value={imageTitles[index]}
                      onChange={(e) => handleTitleChange(index, e.target.value)}
                      className="bg-transparent text-white text-center font-medium resize-none overflow-hidden focus:outline-none w-full placeholder-white/70"
                      style={{ fontSize: "20px", lineHeight: "1.3" }}
                      placeholder={t("imageTitlePlaceholder")}
                      aria-label={t("aria.imageTitle", { index: index + 1 })}
                      spellCheck="false"
                      rows={1}
                      onInput={(e) => {
                        const target = e.target as HTMLTextAreaElement;
                        target.style.height = "auto";
                        target.style.height = `${target.scrollHeight}px`;
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* iconbtn & caption-area */}
              <div className="p-2 md:p-3 flex-grow">
                <div className="flex justify-between mb-2">
                  <div className="flex gap-3 md:gap-4">
                    <FiHeart className="w-5 h-5 md:w-6 md:h-6" />
                    <FiMessageCircle className="w-5 h-5 md:w-6 md:h-6" />
                    <FiSend className="w-5 h-5 md:w-6 md:h-6" />
                  </div>

                  {/* keywordsDialog */}
                  <Dialog
                    open={textGenerateIndex === index}
                    onOpenChange={(open) => !open && setTextGenerateIndex(null)}
                  >
                    <DialogTrigger asChild>
                      <button
                        onClick={() => setTextGenerateIndex(index)}
                        className="focus:outline-none"
                      >
                        <FiFileText className="w-5 h-5 md:w-6 md:h-6 hover:text-pink-500 transition-colors" />
                      </button>
                    </DialogTrigger>

                    <DialogContent className="w-full overflow-x-auto overflow-y-auto p-6">
                      <DialogHeader>
                        <DialogTitle>{t("keywordsDialog.title")}</DialogTitle>
                        <DialogDescription>
                          {t("keywordsDialog.description")}
                        </DialogDescription>
                      </DialogHeader>

                      {/* Tab Navigation */}
                      <div className="flex border-b space-x-2 mt-4">
                        {["trending", "related"].map((tab) => (
                          <button
                            key={tab}
                            onClick={() =>
                              setActiveTab(tab as "trending" | "related")
                            }
                            className={`px-4 py-2 text-sm font-medium transition-colors relative ${
                              activeTab === tab
                                ? "text-gray-900"
                                : "text-gray-500 hover:text-gray-900"
                            }`}
                          >
                            {t(
                              `keywordsDialog.tab${tab.charAt(0).toUpperCase() + tab.slice(1)}`,
                            )}
                            {activeTab === tab && (
                              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-pink-500"></span>
                            )}
                          </button>
                        ))}
                      </div>

                      {/* Keyword Selection */}
                      <div className="flex flex-wrap gap-2 mt-4">
                        {activeTab === "trending" ? (
                          isLoadingTrends ? (
                            <div className="flex justify-center py-4">
                              <div className="w-6 h-6 border-2 border-gray-300 border-t-black rounded-full animate-spin" />
                            </div>
                          ) : trendsError ? (
                            <div className="text-center text-red-500 py-4">
                              {t("keywordsDialog.trendingError")}
                            </div>
                          ) : trendingKeywords.length > 0 ? (
                            trendingKeywords.map((keyword, idx) => (
                              <KeywordButton
                                key={idx}
                                keyword={keyword}
                                index={index}
                                selectedKeywords={selectedKeywords}
                                handleKeywordSelect={handleKeywordSelect}
                              />
                            ))
                          ) : (
                            <div className="text-center text-gray-500 py-4">
                              {t("keywordsDialog.noTrendingKeywords")}
                            </div>
                          )
                        ) : (
                          [
                            "압구정",
                            "레이어드컷",
                            "여성 레이어드컷",
                            "남성 히피펌",
                            "C컬",
                            "남주혁 머리",
                            "바바샵",
                            "글램웨이브",
                            "발레아쥬",
                          ].map((keyword, idx) => (
                            <KeywordButton
                              key={idx}
                              keyword={keyword}
                              index={index}
                              selectedKeywords={selectedKeywords}
                              handleKeywordSelect={handleKeywordSelect}
                            />
                          ))
                        )}
                      </div>

                      {/* Caption Input */}
                      <div className="mt-6">
                        <textarea
                          value={captionText}
                          onChange={handleCaptionTextChange}
                          className="w-full p-3 border border-gray-300 rounded-lg min-h-[100px] text-sm resize-none overflow-auto"
                          placeholder={t("keywordsDialog.captionPlaceholder")}
                        />
                      </div>

                      <DialogFooter className="mt-4">
                        <Button
                          onClick={() => applyKeywordsToCaption(index)}
                          className="w-full bg-gradient-to-r from-pink-500 to-purple-500"
                        >
                          {t("keywordsDialog.applyButton")}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
                <div className="mt-1 text-xs md:text-sm line-clamp-3 md:line-clamp-none">
                  <span className="font-semibold mr-1">{accountName}</span>
                  {generatingCaptions[index] ? (
                    <div className="space-y-2 mt-2">
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-3/4" />
                    </div>
                  ) : (
                    <Textarea
                      value={
                        editedCaptions[index] ??
                        image.main_content ??
                        image.caption ??
                        ""
                      }
                      onChange={(e) =>
                        handleCaptionChange(index, e.target.value)
                      }
                      onBlur={() => saveCaptionToServer(index)}
                      placeholder={t("captionPlaceholder")}
                      className="w-full min-h-[80px] text-sm resize-none bg-gray-50 border-gray-200 focus:ring-purple-500 focus:border-purple-500"
                      disabled={
                        publishingAll || publishingIndices.includes(index)
                      }
                    />
                  )}
                </div>
                <div className="flex items-center justify-between mt-1">
                  <div className="flex items-center gap-1 w-full">
                    {editingDateIndex === index ? (
                      <p className="text-gray-500 text-xs">
                        {t("schedule.selectDateTime")}
                      </p>
                    ) : (
                      <button
                        onClick={() => setEditingDateIndex(index)}
                        className="text-gray-500 hover:text-gray-700 hover:bg-gray-50 text-xs text-left flex items-center group w-full rounded px-1 py-0.5 transition-colors"
                        aria-label={t("aria.editSchedule")}
                      >
                        {postDates[index] ? (
                          <div className="flex items-center flex-wrap">
                            <span className="uppercase">
                              {postDates[index].toLocaleDateString("en-US", {
                                month: "long",
                                day: "numeric",
                                year: "numeric",
                              })}
                            </span>
                            <span className="ml-1">
                              at{" "}
                              {postDates[index].toLocaleTimeString("en-US", {
                                hour: "numeric",
                                minute: "2-digit",
                                hour12: true,
                              })}
                            </span>
                            <span className="ml-1 text-xs text-blue-500">
                              {t("schedule.timezone")}
                            </span>
                            <FiCalendar className="w-3 h-3 ml-1 text-blue-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                          </div>
                        ) : (
                          <div className="flex items-center">
                            <span>{t("schedule.fallbackDate")}</span>
                            <FiCalendar className="w-3 h-3 ml-1 text-blue-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                          </div>
                        )}
                      </button>
                    )}
                  </div>
                </div>
                {editingDateIndex === index && (
                  <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-10">
                    <div className="bg-white rounded-md p-3 w-[90%] max-w-xs">
                      <div className="flex justify-between items-center mb-2">
                        <h3 className="font-semibold text-base">
                          {t("scheduleDialog.title")}
                        </h3>
                        <button
                          onClick={() => setEditingDateIndex(null)}
                          className="text-gray-500 hover:text-gray-700 p-1 rounded-full"
                        >
                          <FiX className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-xs text-gray-600 mb-2">
                        {t("scheduleDialog.description")}
                      </p>
                      <Calendar
                        mode="single"
                        selected={postDates[index]}
                        onSelect={(date) => handleDateChange(index, date)}
                        className="rounded border p-1 mb-3"
                        disabled={(date) => date < new Date()}
                      />
                      <div className="mb-3">
                        <label className="block text-sm font-medium mb-1 text-gray-700">
                          {t("scheduleDialog.timeLabel")}
                        </label>
                        <div className="flex items-center gap-2">
                          <div className="relative">
                            <input
                              type="text"
                              value={editingTime.hour}
                              onChange={(e) =>
                                setEditingTime({
                                  ...editingTime,
                                  hour: e.target.value,
                                })
                              }
                              className="w-16 p-2 border rounded-md text-center"
                              placeholder={t("scheduleDialog.hourPlaceholder")}
                              maxLength={2}
                              aria-label={t("aria.hour")}
                            />
                            <span className="text-xs text-gray-500 absolute -bottom-5 left-0 right-0 text-center">
                              {t("scheduleDialog.hourLabel")}
                            </span>
                          </div>
                          <span className="text-xl">:</span>
                          <div className="relative">
                            <input
                              type="text"
                              value={editingTime.minute}
                              onChange={(e) =>
                                setEditingTime({
                                  ...editingTime,
                                  minute: e.target.value,
                                })
                              }
                              className="w-16 p-2 border rounded-md text-center"
                              placeholder={t(
                                "scheduleDialog.minutePlaceholder",
                              )}
                              maxLength={2}
                              aria-label={t("aria.minute")}
                            />
                            <span className="text-xs text-gray-500 absolute -bottom-5 left-0 right-0 text-center">
                              {t("scheduleDialog.minuteLabel")}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="text-xs text-gray-600 mt-4 mb-2 pt-2 border-t">
                        <span className="font-medium text-blue-500">
                          {t("scheduleDialog.notePrefix")}
                        </span>{" "}
                        {t("scheduleDialog.noteSuffix")}
                      </div>
                      <div className="flex justify-end mt-3 gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEditingDateIndex(null)}
                          className="text-xs"
                        >
                          {t("common:cancel")}
                        </Button>
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => handleTimeChange(index)}
                          className="text-xs"
                        >
                          {t("scheduleDialog.saveButton")}
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Download Image with Text */}
              <div className="px-2 md:px-3 pb-2 md:pb-3 mt-auto flex flex-col gap-2">
                <div className="bg-gradient-to-r from-pink-500 to-purple-500 rounded-md p-0.5">
                  <DownloadButton
                    mediaUrl={image.url}
                    mediaType={image.isVideo ? "video" : "image"}
                    overlayText={
                      imageTitles[index] ||
                      t("imageTitleDefault", { index: index + 1 })
                    }
                    caption={
                      editedCaptions[index] ||
                      image.main_content ||
                      image.caption ||
                      ""
                    }
                    className="w-full text-xs md:text-sm h-8 md:h-9 bg-white text-pink-600 hover:bg-gray-50"
                  />
                </div>
                <Button
                  onClick={() => publishSinglePost(index)}
                  className="w-full text-xs md:text-sm h-8 md:h-9"
                  variant="outline"
                  size="sm"
                  disabled={publishingIndices.includes(index) || publishingAll}
                >
                  {publishingIndices.includes(index) ? (
                    <span className="flex items-center justify-center">
                      <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2"></div>
                      {t("publishingButton.publishing")}
                    </span>
                  ) : (
                    t("publishSingleButton")
                  )}
                </Button>
              </div>

              {editingImageIndex === index && (
                <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-10">
                  <div className="bg-white rounded-md p-3 w-[90%] max-w-xs">
                    <div className="flex justify-between items-center mb-2">
                      <h3 className="font-semibold text-base">
                        {t("editImageDialog.title")}
                      </h3>
                      <button
                        onClick={() => {
                          setEditingImageIndex(null);
                          setPendingImages(
                            pendingImages.filter((p) => p.index !== index),
                          );
                        }}
                        className="text-gray-500 hover:text-gray-700 p-1 rounded-full"
                      >
                        <FiX className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-gray-600 mb-2">
                      {t("editImageDialog.description")}
                    </p>
                    <ImageCropper
                      onImagesChange={handleImageSelect}
                      maxFiles={1}
                      allowVideos={true}
                    />
                  </div>
                </div>
              )}

              {deleteConfirmIndex === index && (
                <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-10">
                  <div className="bg-white rounded-md p-3 w-[90%] max-w-xs">
                    <div className="flex justify-between items-center">
                      <h3 className="font-semibold text-base">
                        {t("deleteDialog.title")}
                      </h3>
                      <button
                        onClick={() => setDeleteConfirmIndex(null)}
                        className="text-gray-500 hover:text-gray-700 p-1 rounded-full"
                      >
                        <FiX className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-gray-600 my-3">
                      {t("deleteDialog.description")}
                    </p>
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setDeleteConfirmIndex(null)}
                        className="text-xs"
                      >
                        {t("deleteDialog.cancelButton")}
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDeletePost(index)}
                        className="text-xs"
                      >
                        {t("deleteDialog.confirmButton")}
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </div>
      <FloatingButton />
    </div>
  );
}
