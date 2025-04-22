import { useState, useEffect, useRef } from "react";
import { useLocation, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Calendar } from "@/components/ui/calendar";
import { ImageCropper } from "@/components/ui/image-cropper";
import html2canvas from "html2canvas";
import {
  FiHeart,
  FiMessageCircle,
  FiSend,
  FiBookmark,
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
  FiType,
  FiTag,
  FiHash,
  FiCheck,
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
  DialogClose
} from "@/components/ui/dialog";
import { useQuery } from '@tanstack/react-query';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

interface ImageData {
  originalName: string;
  fileName: string;
  width: number;
  height: number;
  url: string;
  id?: number; // The post ID from the server for draft posts
  caption?: string; // Caption from server for draft posts
  hashtags?: string; // Hashtags from server for draft posts
  scheduledFor?: Date | null; // Scheduled date from server
  isVideo?: boolean; // Whether the file is a video
  duration?: number | null; // For videos, the length in seconds
  type?: 'image' | 'video'; // Type of media
}

interface TrendingResponse {
  success: boolean;
  keywords: string[];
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

// Helper function to draw rounded rectangles (defined at module level to avoid strict mode errors)
function drawRoundedRect(
  ctx: CanvasRenderingContext2D, 
  x: number, 
  y: number, 
  width: number, 
  height: number, 
  radius: number
) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
  ctx.fill();
}

export default function PostPreview() {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  const [images, setImages] = useState<ImageData[]>([]);
  const [accountName, setAccountName] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [publishingAll, setPublishingAll] = useState(false);
  const [publishingIndices, setPublishingIndices] = useState<number[]>([]);
  const [imageTitles, setImageTitles] = useState<string[]>([]);
  const [userId, setUserId] = useState<number | null>(null);
  const [userInfo, setUserInfo] = useState<any>(null);
  // State variables for editing features
  const [postDates, setPostDates] = useState<Date[]>([]);
  const [editingDateIndex, setEditingDateIndex] = useState<number | null>(null);
  const [deleteConfirmIndex, setDeleteConfirmIndex] = useState<number | null>(null);
  const [editingImageIndex, setEditingImageIndex] = useState<number | null>(null);
  const [menuOpenIndex, setMenuOpenIndex] = useState<number | null>(null);
  const [editingCaptionIndex, setEditingCaptionIndex] = useState<number | null>(null);
  const [editedCaptions, setEditedCaptions] = useState<{[key: number]: string}>({});
  const [textGenerateIndex, setTextGenerateIndex] = useState<number | null>(null);
  const [selectedKeywords, setSelectedKeywords] = useState<{[key: number]: string[]}>({});
  const [captionText, setCaptionText] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"trending" | "related">("trending");
  const [trendingKeywords, setTrendingKeywords] = useState<string[]>([]);

  // Fetch trending keywords
  const { data: trendingData, isLoading: isLoadingTrends, error: trendsError } = useQuery<TrendingResponse>({
    queryKey: ['trending-keywords'],
    queryFn: async () => {
      console.log('Fetching trending keywords...');
      const response = await fetch('/api/trending-keywords');
      if (!response.ok) {
        throw new Error('Failed to fetch trending keywords');
      }
      const data = await response.json();
      console.log('Received trending keywords:', data);
      return data;
    }
  });

  // Update trending keywords when data is loaded
  useEffect(() => {
    if (trendingData?.success) {
      console.log('Setting trending keywords:', trendingData.keywords);
      setTrendingKeywords(trendingData.keywords);
    }
  }, [trendingData]);

  // No pagination needed - we'll show all posts at once
  
  // Fetch account data and draft posts from server
  useEffect(() => {
    const fetchDraftPosts = async () => {
      try {
        // Get user and account info from session storage
        const savedAccount = sessionStorage.getItem("accountInfo");
        const userInfoJson = sessionStorage.getItem("userInfo");
        
        let userId = null;
        
        // First try to get userId from user info
        if (userInfoJson) {
          try {
            const userInfo = JSON.parse(userInfoJson);
            userId = userInfo.id;
            setAccountName(userInfo.username || "");
          } catch (e) {
            console.error("Error parsing user info", e);
          }
        }
        
        // If no userId from userInfo, get it from account info
        if (!userId && savedAccount) {
          try {
            const accountInfo = JSON.parse(savedAccount);
            userId = accountInfo.userId;
            setAccountName(accountInfo.username || accountInfo.accountName || "");
          } catch (e) {
            console.error("Error parsing account info", e);
          }
        }
        
        // If we have a userId, fetch draft posts from server
        if (userId) {
          const response = await fetch(`/api/draft-posts/${userId}`);
          
          if (!response.ok) {
            throw new Error("Failed to fetch draft posts");
          }
          
          const data = await response.json();
          
          if (data.success && Array.isArray(data.posts) && data.posts.length > 0) {
            // Map the posts to the image format the component expects
            const draftImages = data.posts.map((post: any) => ({
              url: post.imageUrl,
              originalName: post.imageUrl.split('/').pop() || 'image.jpg',
              fileName: post.imageUrl.split('/').pop() || 'image.jpg',
              width: 500, // Default values since we don't have this info
              height: 500,
              id: post.id, // Keep track of the post ID for updates
              caption: post.caption,
              hashtags: post.hashtags,
              scheduledFor: post.scheduledFor ? new Date(post.scheduledFor) : null
            }));
            
            setImages(draftImages);
            
            // Initialize titles with default values based on image count
            setImageTitles(
              draftImages.map((_: any, index: number) => `Photo ${index + 1}`),
            );
            
            // Use scheduledFor dates if available, otherwise create new ones
            const initialDates = draftImages.map((post: any, index: number) => {
              if (post.scheduledFor) {
                return new Date(post.scheduledFor);
              }
              
              // Create default dates one day apart if no scheduled date
              const date = new Date();
              date.setDate(date.getDate() + index);
              
              // Set time to 10:00 AM KST
              // KST is UTC+9
              const kstOffset = 9 * 60; // KST offset in minutes
              const localOffset = date.getTimezoneOffset(); // Local offset in minutes
              const totalOffsetMinutes = kstOffset + localOffset; // Total offset to add
              
              // Set to 10:00 AM KST
              date.setHours(10, 0, 0, 0); // Set to 10:00:00.000
              date.setMinutes(date.getMinutes() + totalOffsetMinutes);
              
              return date;
            });
            
            setPostDates(initialDates);
            
            // Initialize edited captions from post data
            const captionsMap: {[key: number]: string} = {};
            draftImages.forEach((image: any, index: number) => {
              if (image.caption) {
                captionsMap[index] = image.caption;
              }
            });
            setEditedCaptions(captionsMap);
          } else {
            // Fallback to session storage if no draft posts found
            fallbackToSessionStorage();
          }
        } else {
          // If no userId, fallback to session storage
          fallbackToSessionStorage();
        }
      } catch (error) {
        console.error("Error fetching draft posts:", error);
        // Fallback to session storage on error
        fallbackToSessionStorage();
      }
      
      setLoading(false);
    };
    
    const fallbackToSessionStorage = () => {
      console.log("Falling back to session storage for images");
      const savedImages = sessionStorage.getItem("uploadedImages");
      const savedAccount = sessionStorage.getItem("accountInfo");
      
      if (savedImages) {
        try {
          const parsedImages = JSON.parse(savedImages);
          setImages(parsedImages);
          
          // Initialize titles with default values based on image count
          setImageTitles(
            parsedImages.map((_: any, index: number) => `Photo ${index + 1}`),
          );
          
          // Initialize post dates (each one day apart from today, at 10 AM KST)
          const initialDates = parsedImages.map((_: any, index: number) => {
            const date = new Date();
            date.setDate(date.getDate() + index);
            
            // Set time to 10:00 AM KST
            // KST is UTC+9
            const kstOffset = 9 * 60; // KST offset in minutes
            const localOffset = date.getTimezoneOffset(); // Local offset in minutes
            const totalOffsetMinutes = kstOffset + localOffset; // Total offset to add
            
            // Set to 10:00 AM KST
            date.setHours(10, 0, 0, 0); // Set to 10:00:00.000
            date.setMinutes(date.getMinutes() + totalOffsetMinutes);
            
            return date;
          });
          
          setPostDates(initialDates);
        } catch (e) {
          console.error("Error parsing saved images", e);
        }
      }
      
      if (savedAccount) {
        try {
          const accountInfo = JSON.parse(savedAccount);
          setAccountName(accountInfo.username || "");
        } catch (e) {
          console.error("Error parsing account info", e);
        }
      }
    };
    
    fetchDraftPosts();
  }, []);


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
    const savedAccount = sessionStorage.getItem("accountInfo");
    if (savedAccount) {
      const accountInfo = JSON.parse(savedAccount);
      if (accountInfo.userId) {
        setUserId(accountInfo.userId);
      }
    }
    
    // Get user info from session storage
    const userInfoString = sessionStorage.getItem("userInfo");
    if (userInfoString) {
      try {
        const parsedUserInfo = JSON.parse(userInfoString);
        setUserInfo(parsedUserInfo);
      } catch (error) {
        console.error("Error parsing user info", error);
      }
    }
  }, []);
  
  // Effect to set editingTime when editingDateIndex changes
  useEffect(() => {
    if (editingDateIndex !== null && postDates[editingDateIndex]) {
      const currentDate = postDates[editingDateIndex];
      setEditingTime({
        hour: currentDate.getHours().toString().padStart(2, '0'),
        minute: currentDate.getMinutes().toString().padStart(2, '0')
      });
    }
  }, [editingDateIndex, postDates]);

  const formatCaption = (text: string, hashtags: string[], index: number) => {
    // If this caption is being edited, show a textarea instead
    if (editingCaptionIndex === index) {
      const currentCaption = editedCaptions[index] !== undefined 
        ? editedCaptions[index] 
        : `${text} ${hashtags.join(' ')}`;
        
      return (
        <textarea
          value={currentCaption}
          onChange={(e) => handleCaptionChange(index, e.target.value)}
          className="w-full bg-gray-50 text-xs md:text-sm p-1 resize-none focus:outline-none focus:ring-1 focus:ring-blue-500 rounded mt-1"
          rows={3}
          onBlur={() => {
            // Save to server when done editing
            if (editingCaptionIndex !== null) {
              saveCaptionToServer(editingCaptionIndex);
            }
            setEditingCaptionIndex(null);
          }}
          autoFocus
          onFocus={(e) => {
            // Move cursor to end of text when focused
            const val = e.target.value;
            e.target.value = '';
            e.target.value = val;
          }}
        />
      );
    }
    
    // Otherwise show the formatted caption with merged hashtags
    const displayText = editedCaptions[index] !== undefined
      ? editedCaptions[index]
      : `${text} ${hashtags.join(' ')}`;
      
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
    const updatedCaptions = {...editedCaptions};
    updatedCaptions[index] = newCaption;
    setEditedCaptions(updatedCaptions);
  };
  
  // Function to save caption changes to the server
  const saveCaptionToServer = async (index: number) => {
    // Check if we have a post ID from the draft post
    const image = images[index];
    if (!image || !image.id) {
      console.log("No post ID found, can't update caption on server");
      return;
    }
    
    const postId = image.id;
    const caption = editedCaptions[index] || "";
    
    try {
      const response = await fetch(`/api/draft-posts/${postId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          caption
        })
      });
      
      if (!response.ok) {
        console.error("Failed to update caption on server");
      }
    } catch (error) {
      console.error("Error updating caption on server:", error);
    }
  };
  
  // Effect to update caption text when keywords change
  useEffect(() => {
    if (textGenerateIndex !== null) {
      const keywords = selectedKeywords[textGenerateIndex] || [];
      const keywordText = keywords.map(k => `#${k}`).join(' ');
      setCaptionText(keywordText);
    } else {
      setCaptionText("");
    }
  }, [selectedKeywords, textGenerateIndex]);

  // Function to handle keyword selection
  const handleKeywordSelect = (index: number, keyword: string) => {
    // Update selected keywords for this post
    const updatedKeywords = { ...selectedKeywords };
    if (!updatedKeywords[index]) {
      updatedKeywords[index] = [];
    }
    
    // Add keyword if not already selected, remove if already there (toggle)
    if (updatedKeywords[index].includes(keyword)) {
      updatedKeywords[index] = updatedKeywords[index].filter(k => k !== keyword);
    } else {
      updatedKeywords[index].push(keyword);
    }
    
    setSelectedKeywords(updatedKeywords);
  };
  
  // Function to handle caption text input change
  const handleCaptionTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setCaptionText(e.target.value);
  };
  
  // Function to apply selected keywords to caption
  const applyKeywordsToCaption = (index: number) => {
    // Get current caption or use empty string
    const currentCaption = editedCaptions[index] || "";
    
    // Use the captionText directly which contains the selected keywords
    const newCaption = currentCaption + (currentCaption ? ' ' : '') + captionText;
    
    // Update caption state
    const updatedCaptions = {...editedCaptions};
    updatedCaptions[index] = newCaption;
    setEditedCaptions(updatedCaptions);
    
    // Save to server
    saveCaptionToServer(index);
    
    // Close dialog and reset keywords
    setTextGenerateIndex(null);
    
    toast({
      title: "Magic Complete!",
      description: `Added keywords to your caption successfully!`,
    });
  };
  
  // State to store temporary time values while editing
  const [editingTime, setEditingTime] = useState<{hour: string, minute: string}>({
    hour: "10",
    minute: "00"
  });
  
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
        hour: date.getHours().toString().padStart(2, '0'),
        minute: date.getMinutes().toString().padStart(2, '0')
      });
    }
  };
  
  // Function to handle time changes
  const handleTimeChange = (index: number) => {
    const hour = parseInt(editingTime.hour, 10);
    const minute = parseInt(editingTime.minute, 10);
    
    if (isNaN(hour) || hour < 0 || hour > 23 || isNaN(minute) || minute < 0 || minute > 59) {
      toast({
        title: "Invalid Time",
        description: "Please enter a valid time (00-23 for hour, 00-59 for minute).",
        variant: "destructive"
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
    
    // Save scheduling to server if we have a post ID
    saveScheduleToServer(index, date);
    
    toast({
      title: "Schedule Updated",
      description: `Post #${index + 1} is now scheduled for ${date.toLocaleDateString()} at ${date.toLocaleTimeString([], {hour: 'numeric', minute:'2-digit', hour12: true})} KST.`,
    });
  };
  
  // Function to save schedule to server
  const saveScheduleToServer = async (index: number, scheduledDate: Date) => {
    // Check if we have a post ID from the draft post
    const image = images[index];
    if (!image || !image.id) {
      console.log("No post ID found, can't update schedule on server");
      return;
    }
    
    const postId = image.id;
    
    try {
      const response = await fetch(`/api/draft-posts/${postId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          scheduledFor: scheduledDate.toISOString()
        })
      });
      
      if (!response.ok) {
        console.error("Failed to update schedule on server");
      }
    } catch (error) {
      console.error("Error updating schedule on server:", error);
    }
  };
  
  // Function to delete a post
  const handleDeletePost = async (index: number) => {
    // Get the post ID if available
    const image = images[index];
    const postId = image?.id;
    
    // If post has an ID, it's a server-stored draft that needs to be deleted
    if (postId) {
      try {
        const response = await fetch(`/api/draft-posts/${postId}`, {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json"
          }
        });
        
        if (!response.ok) {
          console.error("Failed to delete post from server");
          toast({
            title: "Error",
            description: "Failed to delete the post from server, but removed from your view.",
            variant: "destructive",
          });
        }
      } catch (error) {
        console.error("Error deleting post from server:", error);
      }
    }
    
    // Remove the post from state regardless of server response
    const newImages = [...images];
    newImages.splice(index, 1);
    setImages(newImages);
    
    const newTitles = [...imageTitles];
    newTitles.splice(index, 1);
    setImageTitles(newTitles);
    
    const newDates = [...postDates];
    newDates.splice(index, 1);
    setPostDates(newDates);
    
    // Also update session storage as fallback
    sessionStorage.setItem('uploadedImages', JSON.stringify(newImages));
    
    toast({
      title: "Post Deleted",
      description: `Post #${index + 1} has been removed.`,
    });
    
    setDeleteConfirmIndex(null);
  };
  
  // Function to handle temporary image change
  const [pendingImages, setPendingImages] = useState<{index: number, files: File[]}[]>([]);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  
  const handleImageSelect = (newImages: File[]) => {
    if (newImages && newImages.length > 0) {
      setPendingImages([{ index: editingImageIndex as number, files: newImages }]);
      
      // Auto-process the image when selected
      if (editingImageIndex !== null) {
        handleImageChange(editingImageIndex);
      }
    }
  };
  
  // Function to process and replace the image
  const handleImageChange = (index: number) => {
    // Find pending image for this index
    const pendingImage = pendingImages.find(p => p.index === index);
    if (!pendingImage || !pendingImage.files.length) return;
    
    setIsProcessingImage(true);
    
    // Upload the new image
    const formData = new FormData();
    formData.append('images', pendingImage.files[0]);
    
    // Show loading state
    toast({
      title: "Processing Image",
      description: "Please wait while we process your new image...",
    });
    
    fetch('/api/upload-images', {
      method: 'POST',
      body: formData,
    })
      .then(response => response.json())
      .then(data => {
        if (data.success && data.images.length > 0) {
          // Replace the image at the specified index
          const newImagesArray = [...images];
          newImagesArray[index] = data.images[0];
          setImages(newImagesArray);
          
          // Update session storage
          sessionStorage.setItem('uploadedImages', JSON.stringify(newImagesArray));
          
          toast({
            title: "Image Updated",
            description: `Image for post #${index + 1} has been replaced.`,
          });
          
          // Clear the pending image
          setPendingImages(pendingImages.filter(p => p.index !== index));
        } else {
          toast({
            title: "Error",
            description: "Failed to process the new image.",
            variant: "destructive",
          });
        }
      })
      .catch(error => {
        console.error('Error uploading new image:', error);
        toast({
          title: "Error",
          description: "Failed to upload the image. Please try again.",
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

  // Function to download the media (image or video) with text overlay
  const downloadImageWithText = async (index: number) => {
    try {
      console.log("Starting download process for index:", index);
      
      // Get media data
      const mediaData = images[index];
      const titleText = imageTitles[index];
      
      if (!mediaData || !mediaData.url) {
        console.error("Media or URL not found for index:", index);
        throw new Error("Media data not found");
      }
      
      console.log("Using media URL:", mediaData.url);
      
      // Check if it's a video (mp4, webm, etc.)
      const isVideo = 
        mediaData.isVideo || 
        mediaData.type === 'video' || 
        mediaData.url.toLowerCase().endsWith('.mp4') || 
        mediaData.url.toLowerCase().endsWith('.webm') || 
        mediaData.url.toLowerCase().endsWith('.mov');
      
      if (isVideo) {
        console.log("Handling video download with text overlay");
        await handleVideoDownload(mediaData, titleText);
      } else {
        console.log("Handling image download with text overlay");
        await handleImageDownload(mediaData, titleText);
      }
      
      console.log("Download triggered successfully");
      
      toast({
        title: "Download Complete",
        description: `${isVideo ? 'Video' : 'Image'} with title has been downloaded`,
      });
    } catch (error) {
      console.error("Error in downloadImageWithText:", error);
      toast({
        title: "Download Failed",
        description: error instanceof Error ? error.message : "There was an error downloading your media",
        variant: "destructive"
      });
    }
  };
  
  // Helper function to handle image downloads
  const handleImageDownload = async (mediaData: ImageData, titleText: string) => {
    // Create a new canvas element
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error("Could not get canvas context");
    }
    
    // Load the image
    const imageElement = new Image();
    imageElement.crossOrigin = 'anonymous'; // Enable CORS
    
    // Wait for the image to load
    await new Promise<void>((resolve, reject) => {
      imageElement.onload = () => {
        console.log("Image loaded successfully with dimensions:", imageElement.width, "x", imageElement.height);
        resolve();
      };
      imageElement.onerror = (e) => {
        console.error("Error loading image:", e);
        reject(new Error("Failed to load image"));
      };
      
      // Set the source to the image URL
      imageElement.src = mediaData.url;
      console.log("Attempting to load image from URL:", imageElement.src);
    });
    
    // Set canvas dimensions to image dimensions
    canvas.width = imageElement.width;
    canvas.height = imageElement.height;
    
    // Draw the image on the canvas
    ctx.drawImage(imageElement, 0, 0);
    
    // Add text overlay with the title
    if (titleText) {
      // Add a semi-transparent black background at the bottom
      const textBgHeight = Math.round(canvas.height * 0.1); // 10% of the image height
      const fontSize = Math.round(textBgHeight * 0.6); // 60% of the background height
      
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.fillRect(0, canvas.height - textBgHeight, canvas.width, textBgHeight);
      
      // Add the text
      ctx.fillStyle = 'white';
      ctx.font = `500 ${fontSize}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        titleText,
        canvas.width / 2,
        canvas.height - (textBgHeight / 2)
      );
      
      console.log("Title overlay added successfully:", titleText);
    }
    
    // Convert canvas to data URL
    const dataUrl = canvas.toDataURL('image/png');
    
    // Create download link
    const downloadLink = document.createElement('a');
    downloadLink.href = dataUrl;
    downloadLink.download = `${titleText || 'image'}.png`;
    
    // Trigger download
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
  };
  
  // Helper function to handle video downloads with text overlay
  const handleVideoDownload = async (mediaData: ImageData, titleText: string) => {
    try {
      console.log("Processing video with text overlay:", mediaData.url);
      
      // Create canvas and video elements
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const video = document.createElement('video');
      
      if (!ctx) {
        throw new Error("Could not get canvas context");
      }

      // Check if MediaRecorder is supported
      if (!window.MediaRecorder) {
        throw new Error("Your browser doesn't support MediaRecorder. Please try a modern browser.");
      }
      
      // Get supported MIME types for initial recording
      const mimeType = 'video/webm;codecs=vp8';
      
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        throw new Error("WebM video format is not supported. Please try a different browser.");
      }
      
      // Load the video
      video.src = mediaData.url;
      video.crossOrigin = 'anonymous';
      
      // Show initial loading toast
      toast({
        title: "Starting Video Processing",
        description: "Loading video and preparing for text overlay...",
      });
      
      await new Promise((resolve, reject) => {
        video.onloadedmetadata = () => {
          // Set canvas size to video dimensions
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          resolve(null);
        };
        video.onerror = () => reject(new Error("Failed to load video"));
        video.load();
      });
      
      // Create a MediaRecorder to capture the canvas
      const stream = canvas.captureStream();
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 8000000 // 8 Mbps for better quality
      });
      
      const chunks: Blob[] = [];
      mediaRecorder.ondataavailable = (e) => chunks.push(e.data);
      
      // Create a promise that resolves when recording is complete
      const recordingComplete = new Promise<Blob>((resolve) => {
        mediaRecorder.onstop = () => {
          const webmBlob = new Blob(chunks, { type: mimeType });
          resolve(webmBlob);
        };
      });
      
      // Start recording
      mediaRecorder.start(1000); // Capture in 1-second chunks
      
      // Play video and draw frames with text
      video.play();
      
      const drawFrame = () => {
        // Draw video frame
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Add text overlay
        if (titleText) {
          const textBgHeight = Math.round(canvas.height * 0.1);
          const fontSize = Math.round(textBgHeight * 0.6);
          
          // Add semi-transparent background
          ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
          ctx.fillRect(0, canvas.height - textBgHeight, canvas.width, textBgHeight);
          
          // Add text
          ctx.fillStyle = 'white';
          ctx.font = `500 ${fontSize}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(
            titleText,
            canvas.width / 2,
            canvas.height - (textBgHeight / 2)
          );
        }
        
        // Calculate and show progress
        const progress = Math.round((video.currentTime / video.duration) * 100);
        if (progress % 10 === 0) { // Update every 10%
          toast({
            title: "Processing Progress",
            description: `${progress}% complete...`,
          });
        }
        
        if (!video.ended) {
          requestAnimationFrame(drawFrame);
        } else {
          mediaRecorder.stop();
        }
      };
      
      drawFrame();
      
      // Wait for recording to complete
      const webmBlob = await recordingComplete;
      
      // Convert WebM to MP4 using FFmpeg
      toast({
        title: "Converting Video",
        description: "Converting to MP4 format for Instagram compatibility...",
      });
      
      const ffmpeg = new FFmpeg();
      
      // Load FFmpeg
      await ffmpeg.load();
      
      // Write WebM file to FFmpeg's virtual filesystem
      ffmpeg.writeFile('input.webm', await fetchFile(webmBlob));
      
      // Convert to MP4
      await ffmpeg.exec([
        '-i', 'input.webm',
        '-c:v', 'libx264',
        '-preset', 'fast',
        '-crf', '22',
        '-c:a', 'aac',
        '-b:a', '128k',
        'output.mp4'
      ]);
      
      // Read the output MP4 file
      const mp4Data = await ffmpeg.readFile('output.mp4');
      const mp4Blob = new Blob([mp4Data], { type: 'video/mp4' });
      
      // Create download link for MP4
      const url = URL.createObjectURL(mp4Blob);
      const downloadLink = document.createElement('a');
      downloadLink.href = url;
      downloadLink.download = `${titleText || 'video'}_with_overlay.mp4`;
      
      // Trigger download
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
      
      // Cleanup
      URL.revokeObjectURL(url);
      video.remove();
      await ffmpeg.terminate();
      
      toast({
        title: "Video Processing Complete",
        description: "Your Instagram-ready MP4 video has been downloaded!",
      });
      
    } catch (error) {
      console.error("Error processing video:", error);
      toast({
        title: "Video Processing Failed",
        description: error instanceof Error ? error.message : "There was an error processing your video",
        variant: "destructive"
      });
    }
  };
  
  // Function to copy the caption to clipboard
  const copyCaption = (index: number) => {
    try {
      // Get the caption text
      const image = images[index];
      const caption = editedCaptions[index] || (
        image.caption || 
        (generateContentForImage(image.fileName, index).caption + ' ' + 
        generateContentForImage(image.fileName, index).hashtags.join(' '))
      );
      
      // Copy to clipboard
      navigator.clipboard.writeText(caption);
      
      toast({
        title: "Caption Copied",
        description: "Caption has been copied to clipboard",
      });
    } catch (error) {
      console.error("Error copying caption:", error);
      toast({
        title: "Copy Failed",
        description: "There was an error copying the caption",
        variant: "destructive"
      });
    }
  };

  // Function to handle Share Your Creative Voice button
  const handleShareCreativeVoice = (index: number) => {
    // First download the image with text
    downloadImageWithText(index);
    
    // Then copy the caption
    setTimeout(() => copyCaption(index), 500);
  };

  // Function to publish a single post
  const publishSinglePost = async (index: number) => {
    // Check if user is logged in
    const userInfo = sessionStorage.getItem("userInfo");
    
    if (!userInfo) {
      // Redirect to auth page with return URL
      setLocation(`/auth?returnUrl=${encodeURIComponent('/post-preview')}`);
      return;
    }
    
    // Add to publishing indices to show loading state
    setPublishingIndices((prev) => [...prev, index]);

    try {
      // Make API call to publish the post
      const response = await fetch(`/api/publish-post/${index}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        const data = await response.json();
        
        // Show the toast notification
        toast({
          title: "Your Voice Has Been Shared!",
          description: `Your creative expression is now inspiring others in the world. Keep sharing your authentic self!`,
        });
      } else {
        throw new Error("Failed to publish post");
      }
    } catch (error) {
      console.error("Error publishing post:", error);
      toast({
        title: "Error",
        description: "Failed to publish post. Please try again.",
        variant: "destructive",
      });
    } finally {
      // Remove from publishing indices when done
      setPublishingIndices((prev) => prev.filter((i) => i !== index));
    }
  };

  const publishAllPosts = async () => {
    // Check if user is logged in
    const userInfo = sessionStorage.getItem("userInfo");
    
    if (!userInfo) {
      // Redirect to auth page with return URL
      setLocation(`/auth?returnUrl=${encodeURIComponent('/post-preview')}`);
      return;
    }
    
    // Always proceed with publishing
    setPublishingAll(true);

    try {
      // Make API call to publish all posts
      const response = await fetch("/api/publish-all-posts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        const data = await response.json();
        toast({
          title: "Your Creative Collection is Live!",
          description: `All ${images.length} of your authentic moments are now inspiring your community. Your voice matters!`,
        });
      } else {
        throw new Error("Failed to publish posts");
      }
    } catch (error) {
      console.error("Error publishing posts:", error);
      toast({
        title: "Error",
        description: "Failed to publish posts. Please try again.",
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
        {/* Navigation header with logo and user profile */}
        <div className="flex justify-between items-center mb-6">
          <Link href="/">
            <div className="text-2xl font-semibold flex items-center cursor-pointer">
              <div className="bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
                Auto Post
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
                    {userInfo.username || "Profile"}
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
            Your Creative Journey Begins Here
          </h1>
          <p className="text-gray-600 max-w-md mx-auto mb-8">
            Express yourself authentically by sharing meaningful moments that resonate with your inner voice and inspire genuine connections.
          </p>
          <Button
            onClick={() => setLocation("/upload-images")}
            className="bg-gradient-to-r from-pink-500 to-purple-500 text-white px-8 py-3 rounded-full text-lg font-medium flex items-center gap-2 mx-auto"
          >
            <FiPlus className="h-5 w-5" />
            Begin Your Creative Expression
          </Button>
        </div>
      </div>
    );
  }

  // Icons to use for the user avatar backgrounds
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
      {/* Navigation header with logo and user profile */}
      <div className="flex justify-between items-center mb-6">
        <Link href="/">
          <div className="text-2xl font-semibold flex items-center cursor-pointer">
            <div className="bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
              Auto Post
            </div>
          </div>
        </Link>
        
        <div className="flex items-center gap-4">
          {/* Create New Posts Button */}
          <Button
            onClick={() => setLocation("/upload-images")}
            className="bg-gradient-to-r from-pink-500 to-purple-500 text-white text-sm h-9 flex items-center gap-1"
          >
            <FiPlus className="h-4 w-4" />
            Share Your Story
          </Button>
          
          {userInfo && (
            <Link href="/profile">
              <div className="flex items-center space-x-2 group cursor-pointer">
                <div className="w-8 h-8 bg-gradient-to-r from-pink-500 to-purple-500 rounded-full flex items-center justify-center transition-transform group-hover:scale-110">
                  <FiUser className="text-white" />
                </div>
                <span className="text-sm font-medium group-hover:text-pink-600">
                  {userInfo.username || "Profile"}
                </span>
              </div>
            </Link>
          )}
        </div>
      </div>
      
      <h1 className="text-2xl md:text-3xl font-bold mb-3 md:mb-6 text-center bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
        ✨ Your Creative Voice Collection ✨
      </h1>
      <p className="text-center text-gray-600 text-sm md:text-base mb-2">
        {images.length} authentic moments ready to connect with hearts and inspire your community
      </p>
      <p className="text-center text-pink-600 text-xs md:text-sm mb-1 font-medium">
        Sprinkle some stardust! Tap any caption to add your personal sparkle ✍️
      </p>
      <p className="text-center text-gray-600 text-xs mb-3">
        Press Enter for multi-line spells that captivate your audience ✨
      </p>
        
      {/* Publish All Posts button - moved to top */}
      <div className="flex justify-center mb-6 md:mb-8">
        <Button
          onClick={publishAllPosts}
          className="bg-gradient-to-r from-pink-500 to-purple-500 text-sm md:text-base h-10 md:h-11 w-full max-w-xs"
          disabled={publishingAll || publishingIndices.length > 0}
        >
          {publishingAll ? (
            <span className="flex items-center justify-center">
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
              Publishing...
            </span>
          ) : (
            "Share Your Journey with the World"
          )}
        </Button>
      </div>

      {/* Mobile view (single column) for small screens, 
          2 columns for medium screens, 
          3 columns for large screens */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 lg:gap-8 mb-4 md:mb-6">
        {images.map((image, index) => {
          const { caption, hashtags } = generateContentForImage(
            image.fileName,
            index,
          );
          const postDate = generatePostDate(index);
          const IconComponent = iconComponents[index % iconComponents.length];

          // Generate random like count between 5 and 1000
          const likeCount = Math.floor(Math.random() * 995) + 5;

          return (
            <Card key={index} className="overflow-hidden h-full flex flex-col relative">
              {/* Post Header */}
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
                
                {/* More menu with delete option */}
                <div className="relative">
                  <button 
                    onClick={() => {
                      // Toggle the menu open state
                      if (menuOpenIndex === index) {
                        setMenuOpenIndex(null);
                      } else {
                        setMenuOpenIndex(index);
                      }
                    }}
                    className="hover:bg-gray-100 rounded-full p-1"
                  >
                    <FiMoreHorizontal className="w-5 h-5 md:w-6 md:h-6" />
                  </button>
                  
                  {/* Menu popover */}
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
                        Delete post
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Media with Title Overlay */}
              <div
                className="flex-shrink-0 relative flex justify-center bg-gray-100"
                style={{ minHeight: "200px", maxHeight: "450px" }}
              >
                {/* Display video if it's a video file, otherwise display image */}
                {(image.isVideo || image.type === 'video' || image.fileName.match(/\.(mp4|mov|webm|avi|mkv)$/i)) ? (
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
                
                {/* Edit image button in top right corner */}
                <button 
                  onClick={() => setEditingImageIndex(index)}
                  className="absolute top-2 right-2 bg-white/80 hover:bg-white text-blue-500 hover:text-blue-700 rounded-full p-2 shadow-md"
                  aria-label="Change image"
                >
                  <FiEdit className="w-4 h-4" />
                </button>
                
                {/* Title text with opaque background */}
                <div className="absolute bottom-0 left-0 right-0 flex justify-center mb-2 sm:mb-3 md:mb-4 px-2">
                  <div className="bg-black/70 px-2 sm:px-3 py-1 rounded max-w-[90%]">
                    <textarea
                      value={imageTitles[index]}
                      onChange={(e) => handleTitleChange(index, e.target.value)}
                      className="bg-transparent text-white text-center font-medium resize-none overflow-hidden
                        focus:outline-none w-full placeholder-white/70"
                      style={{ fontSize: "20px", lineHeight: "1.3" }}
                      placeholder="Add title text"
                      aria-label={`Title for image ${index + 1}`}
                      spellCheck="false"
                      rows={1} // Start with a single row
                      onInput={(e) => {
                        // Auto-resize the textarea to fit content
                        const target = e.target as HTMLTextAreaElement;
                        target.style.height = "auto";
                        target.style.height = `${target.scrollHeight}px`;
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="p-2 md:p-3 flex-grow">
                <div className="flex justify-between mb-2">
                  <div className="flex gap-3 md:gap-4">
                    <FiHeart className="w-5 h-5 md:w-6 md:h-6" />
                    <FiMessageCircle className="w-5 h-5 md:w-6 md:h-6" />
                    <FiSend className="w-5 h-5 md:w-6 md:h-6" />
                  </div>
                  <Dialog open={textGenerateIndex === index} onOpenChange={(open) => !open && setTextGenerateIndex(null)}>
                    <DialogTrigger asChild>
                      <button onClick={() => setTextGenerateIndex(index)} className="focus:outline-none">
                        <FiFileText className="w-5 h-5 md:w-6 md:h-6 hover:text-pink-500 transition-colors" />
                      </button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md">
                      <DialogHeader>
                        <DialogTitle>Amplify Your Creative Voice</DialogTitle>
                        <DialogDescription>
                          Choose words that resonate with your story and help your authentic voice reach the right audience
                        </DialogDescription>
                      </DialogHeader>
                      
                      {/* Tab selector */}
                      <div className="flex border-b space-x-2 mt-4">
                        <button
                          onClick={() => setActiveTab("trending")}
                          className={`px-4 py-2 text-sm font-medium transition-colors relative ${
                            activeTab === "trending" 
                              ? "text-gray-900" 
                              : "text-gray-500 hover:text-gray-900"
                          }`}
                        >
                          Trend now
                          {activeTab === "trending" && (
                            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-pink-500"></span>
                          )}
                        </button>
                        <button
                          onClick={() => setActiveTab("related")}
                          className={`px-4 py-2 text-sm font-medium transition-colors relative ${
                            activeTab === "related" 
                              ? "text-gray-900" 
                              : "text-gray-500 hover:text-gray-900"
                          }`}
                        >
                          Related keywords
                          {activeTab === "related" && (
                            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-pink-500"></span>
                          )}
                        </button>
                      </div>
                      
                      <div className="flex flex-wrap gap-2 mt-4">
                        {/* Show trending keywords tab */}
                        {activeTab === "trending" && (
                          <>
                            {isLoadingTrends ? (
                              <div className="flex justify-center py-4">
                                <div className="w-6 h-6 border-2 border-gray-300 border-t-black rounded-full animate-spin"></div>
                              </div>
                            ) : trendsError ? (
                              <div className="text-center text-red-500 py-4">
                                Failed to load trending keywords. Please try again later.
                              </div>
                            ) : (
                              <div className="flex flex-wrap gap-2 mt-4">
                                {trendingKeywords.length > 0 ? (
                                  trendingKeywords.map((keyword, idx) => (
                                    <button 
                                      key={idx}
                                      className={`px-4 py-2 rounded-full text-sm font-medium ${
                                        selectedKeywords[index]?.includes(keyword) 
                                          ? 'bg-gray-800 text-white' 
                                          : 'bg-gray-200 text-gray-800'
                                      }`}
                                      onClick={() => handleKeywordSelect(index, keyword)}
                                    >
                                      {keyword}
                                    </button>
                                  ))
                                ) : (
                                  <div className="text-center text-gray-500 py-4">
                                    No trending keywords available at the moment.
                                  </div>
                                )}
                              </div>
                            )}
                          </>
                        )}
                        
                        {/* Show related keywords tab */}
                        {activeTab === "related" && (
                          <>
                            <button 
                              className={`px-4 py-2 rounded-full text-sm font-medium ${
                                selectedKeywords[index]?.includes('nature') 
                                  ? 'bg-gray-800 text-white' 
                                  : 'bg-gray-200 text-gray-800'
                              }`}
                              onClick={() => handleKeywordSelect(index, 'nature')}
                            >
                              압구정
                            </button>
                            
                            <button 
                              className={`px-4 py-2 rounded-full text-sm font-medium ${
                                selectedKeywords[index]?.includes('lifestyle') 
                                  ? 'bg-gray-800 text-white' 
                                  : 'bg-gray-200 text-gray-800'
                              }`}
                              onClick={() => handleKeywordSelect(index, 'lifestyle')}
                            >
                              레이어드컷
                            </button>
                            
                            <button 
                              className={`px-4 py-2 rounded-full text-sm font-medium ${
                                selectedKeywords[index]?.includes('technology') 
                                  ? 'bg-gray-800 text-white' 
                                  : 'bg-gray-200 text-gray-800'
                              }`}
                              onClick={() => handleKeywordSelect(index, 'technology')}
                            >
                              여성 레이어드컷
                            </button>
                            
                            <button 
                              className={`px-4 py-2 rounded-full text-sm font-medium ${
                                selectedKeywords[index]?.includes('art') 
                                  ? 'bg-gray-800 text-white' 
                                  : 'bg-gray-200 text-gray-800'
                              }`}
                              onClick={() => handleKeywordSelect(index, 'art')}
                            >
                              남성 히피펌
                            </button>
                            
                            <button 
                              className={`px-4 py-2 rounded-full text-sm font-medium ${
                                selectedKeywords[index]?.includes('music') 
                                  ? 'bg-gray-800 text-white' 
                                  : 'bg-gray-200 text-gray-800'
                              }`}
                              onClick={() => handleKeywordSelect(index, 'music')}
                            >
                              C컬
                            </button>
                            
                            <button 
                              className={`px-4 py-2 rounded-full text-sm font-medium ${
                                selectedKeywords[index]?.includes('business') 
                                  ? 'bg-gray-800 text-white' 
                                  : 'bg-gray-200 text-gray-800'
                              }`}
                              onClick={() => handleKeywordSelect(index, 'business')}
                            >
                              남주혁 머리
                            </button>
                            
                            <button 
                              className={`px-4 py-2 rounded-full text-sm font-medium ${
                                selectedKeywords[index]?.includes('vacation') 
                                  ? 'bg-gray-800 text-white' 
                                  : 'bg-gray-200 text-gray-800'
                              }`}
                              onClick={() => handleKeywordSelect(index, 'vacation')}
                            >
                              바바샵
                            </button>
                            
                            <button 
                              className={`px-4 py-2 rounded-full text-sm font-medium ${
                                selectedKeywords[index]?.includes('trend1') 
                                  ? 'bg-gray-800 text-white' 
                                  : 'bg-gray-200 text-gray-800'
                              }`}
                              onClick={() => handleKeywordSelect(index, 'trend1')}
                            >
                              글램웨이브
                            </button>
                            
                            <button 
                              className={`px-4 py-2 rounded-full text-sm font-medium ${
                                selectedKeywords[index]?.includes('trend2') 
                                  ? 'bg-gray-800 text-white' 
                                  : 'bg-gray-200 text-gray-800'
                              }`}
                              onClick={() => handleKeywordSelect(index, 'trend2')}
                            >
                              발레아쥬
                            </button>
                          </>
                        )}
                      </div>
                      
                      <div className="mt-6">
                        <textarea
                          value={captionText}
                          onChange={handleCaptionTextChange}
                          className="w-full p-3 border border-gray-300 rounded-lg min-h-[100px] text-sm"
                          placeholder="Your selected keywords will appear here. You can edit them or add more text."
                        />
                      </div>
                      
                      <DialogFooter className="mt-4">
                        <Button 
                          onClick={() => applyKeywordsToCaption(index)}
                          className="w-full bg-gradient-to-r from-pink-500 to-purple-500"
                        >
                          Let's do some magic
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>

                <div className="mt-1 text-xs md:text-sm line-clamp-3 md:line-clamp-none">
                  <span className="font-semibold mr-1">{accountName}</span>
                  {formatCaption(caption, hashtags, index)}
                </div>

                {/* Post Date with Edit Button */}
                <div className="flex items-center justify-between mt-1">
                  <div className="flex items-center gap-1 w-full">
                    {editingDateIndex === index ? (
                      <p className="text-gray-500 text-xs">
                        Select a new date and time:
                      </p>
                    ) : (
                      <button
                        onClick={() => setEditingDateIndex(index)}
                        className="text-gray-500 hover:text-gray-700 hover:bg-gray-50 text-xs text-left flex items-center group w-full rounded px-1 py-0.5 transition-colors"
                        aria-label="Edit schedule date"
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
                              at {postDates[index].toLocaleTimeString("en-US", {
                                hour: "numeric",
                                minute: "2-digit",
                                hour12: true,
                              })}
                            </span>
                            <span className="ml-1 text-xs text-blue-500">(KST)</span>
                            <FiCalendar className="w-3 h-3 ml-1 text-blue-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                          </div>
                        ) : (
                          <div className="flex items-center">
                            <span>{postDate}</span>
                            <FiCalendar className="w-3 h-3 ml-1 text-blue-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                          </div>
                        )}
                      </button>
                    )}
                  </div>
                </div>
                
                {/* Date Picker Overlay */}
                {editingDateIndex === index && (
                  <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-10">
                    <div className="bg-white rounded-md p-3 w-[90%] max-w-xs">
                      <div className="flex justify-between items-center mb-2">
                        <h3 className="font-semibold text-base">Schedule Post</h3>
                        <button 
                          onClick={() => setEditingDateIndex(null)}
                          className="text-gray-500 hover:text-gray-700 p-1 rounded-full"
                        >
                          <FiX className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-xs text-gray-600 mb-2">
                        Choose date and time for publishing (KST):
                      </p>
                      <Calendar
                        mode="single"
                        selected={postDates[index]}
                        onSelect={(date) => handleDateChange(index, date)}
                        className="rounded border p-1 mb-3"
                        disabled={(date) => date < new Date()}
                      />
                      
                      {/* Time Picker */}
                      <div className="mb-3">
                        <label className="block text-sm font-medium mb-1 text-gray-700">
                          Time (24-hour format, KST)
                        </label>
                        <div className="flex items-center gap-2">
                          <div className="relative">
                            <input 
                              type="text"
                              value={editingTime.hour}
                              onChange={(e) => setEditingTime({...editingTime, hour: e.target.value})}
                              className="w-16 p-2 border rounded-md text-center"
                              placeholder="HH"
                              maxLength={2}
                              aria-label="Hour"
                            />
                            <span className="text-xs text-gray-500 absolute -bottom-5 left-0 right-0 text-center">Hour</span>
                          </div>
                          <span className="text-xl">:</span>
                          <div className="relative">
                            <input 
                              type="text"
                              value={editingTime.minute}
                              onChange={(e) => setEditingTime({...editingTime, minute: e.target.value})}
                              className="w-16 p-2 border rounded-md text-center"
                              placeholder="MM"
                              maxLength={2}
                              aria-label="Minute"
                            />
                            <span className="text-xs text-gray-500 absolute -bottom-5 left-0 right-0 text-center">Minute</span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="text-xs text-gray-600 mt-4 mb-2 pt-2 border-t">
                        <span className="font-medium text-blue-500">Note:</span> All times are in Korean Standard Time (KST).
                      </div>
                      
                      <div className="flex justify-end mt-3 gap-2">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => setEditingDateIndex(null)}
                          className="text-xs"
                        >
                          Cancel
                        </Button>
                        <Button 
                          variant="default" 
                          size="sm"
                          onClick={() => handleTimeChange(index)}
                          className="text-xs"
                        >
                          Save Schedule
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
                
                {/* Image Editor - Now displayed as an overlay */}
              </div>

              {/* Image Editor Overlay */}
              {editingImageIndex === index && (
                <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-10">
                  <div className="bg-white rounded-md p-3 w-[90%] max-w-xs">
                    <div className="flex justify-between items-center mb-2">
                      <h3 className="font-semibold text-base">Change Image</h3>
                      <button 
                        onClick={() => {
                          setEditingImageIndex(null);
                          // Clear any pending image for this index
                          setPendingImages(pendingImages.filter(p => p.index !== index));
                        }}
                        className="text-gray-500 hover:text-gray-700 p-1 rounded-full"
                      >
                        <FiX className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-gray-600 mb-2">
                      Upload a new image to replace the current one.
                    </p>
                    <ImageCropper 
                      onImagesChange={handleImageSelect}
                      maxFiles={1}
                      allowVideos={true}
                    />
                    {/* Buttons removed as requested */}
                  </div>
                </div>
              )}

              {/* Confirm Delete Dialog */}
              {deleteConfirmIndex === index && (
                <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-10">
                  <div className="bg-white rounded-md p-3 w-[90%] max-w-xs">
                    <div className="flex justify-between items-center">
                      <h3 className="font-semibold text-base">Release This Creative Moment?</h3>
                      <button 
                        onClick={() => setDeleteConfirmIndex(null)}
                        className="text-gray-500 hover:text-gray-700 p-1 rounded-full"
                      >
                        <FiX className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-gray-600 my-3">
                      Are you ready to let go of this creative expression? Sometimes making space allows new inspirations to flow. This moment will no longer be in your collection.
                    </p>
                    <div className="flex justify-end gap-2">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => setDeleteConfirmIndex(null)}
                        className="text-xs"
                      >
                        Keep This Moment
                      </Button>
                      <Button 
                        variant="destructive" 
                        size="sm"
                        onClick={() => handleDeletePost(index)}
                        className="text-xs"
                      >
                        Let It Go
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Individual Post Publish Button */}
              <div className="px-2 md:px-3 pb-2 md:pb-3 mt-auto">
                <Button
                  onClick={() => handleShareCreativeVoice(index)}
                  className="w-full text-xs md:text-sm h-8 md:h-9"
                  variant="outline"
                  size="sm"
                  disabled={publishingIndices.includes(index) || publishingAll}
                >
                  {publishingIndices.includes(index) ? (
                    <span className="flex items-center justify-center">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                      Publishing...
                    </span>
                  ) : (
                    "Share Your Creative Voice"
                  )}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      {/* No load more button - showing all posts at once */}

      {/* Space at the bottom for balance */}
      <div className="h-10 md:h-12"></div>

      {/* Publishing section */}
    </div>
  );
}
