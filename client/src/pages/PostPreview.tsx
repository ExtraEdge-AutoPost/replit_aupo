import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Calendar } from "@/components/ui/calendar";
import { ImageCropper } from "@/components/ui/image-cropper";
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
} from "react-icons/fi";
import {
  FiThumbsUp,
  FiAward,
  FiStar,
  FiCamera,
  FiSmile,
  FiCoffee,
  FiMusic,
} from "react-icons/fi";
import { useAuth } from "@/context/AuthContext";
import GoogleAuth from "../components/GoogleAuth";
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

interface ImageData {
  originalName: string;
  fileName: string;
  width: number;
  height: number;
  url: string;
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
  const {
    isAuthenticated,
    isLoading: authLoading,
    login,
    devLogin,
  } = useAuth();
  const [images, setImages] = useState<ImageData[]>([]);
  const [accountName, setAccountName] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [publishingAll, setPublishingAll] = useState(false);
  const [publishingIndices, setPublishingIndices] = useState<number[]>([]);
  const [imageTitles, setImageTitles] = useState<string[]>([]);
  const [authDialogOpen, setAuthDialogOpen] = useState(false);
  const [selectedPostIndex, setSelectedPostIndex] = useState<number | null>(null);
  
  // New state variables for editing features
  const [postDates, setPostDates] = useState<Date[]>([]);
  const [postCaptions, setPostCaptions] = useState<{caption: string; hashtags: string[]}[]>([]);
  const [editingDateIndex, setEditingDateIndex] = useState<number | null>(null);
  const [editingCaptionIndex, setEditingCaptionIndex] = useState<number | null>(null);
  const [deleteConfirmIndex, setDeleteConfirmIndex] = useState<number | null>(null);
  const [editingImageIndex, setEditingImageIndex] = useState<number | null>(null);
  const [menuOpenIndex, setMenuOpenIndex] = useState<number | null>(null);

  // Fetch account data and images from session storage (set during account setup)
  useEffect(() => {
    const savedImages = sessionStorage.getItem("uploadedImages");
    const savedAccount = sessionStorage.getItem("accountInfo");

    if (savedImages) {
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
      
      // Initialize post captions
      const initialCaptions = parsedImages.map((image: ImageData, index: number) => {
        return generateContentForImage(image.fileName, index);
      });
      setPostCaptions(initialCaptions);
    }

    if (savedAccount) {
      const accountInfo = JSON.parse(savedAccount);
      setAccountName(accountInfo.username || "");
    }

    setLoading(false);
  }, []);

  // Effect to check if user has been authenticated and proceed with publishing
  useEffect(() => {
    // Only run when isAuthenticated changes to true and we have a selected post to publish
    if (isAuthenticated && !authLoading && authDialogOpen) {
      setAuthDialogOpen(false);
      if (selectedPostIndex !== null) {
        publishSinglePost(selectedPostIndex);
      } else {
        publishAllPosts();
      }
    }
  }, [isAuthenticated, authLoading]);

  // Effect to auto-resize textareas when they are first rendered or when titles change
  useEffect(() => {
    const textareas = document.querySelectorAll("textarea");
    textareas.forEach((textarea) => {
      textarea.style.height = "auto";
      textarea.style.height = `${textarea.scrollHeight}px`;
    });
  }, [imageTitles]);
  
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

  const formatCaption = (text: string, hashtags: string[]) => {
    return (
      <>
        {text}
        <div className="mt-1">
          {hashtags.map((tag, index) => (
            <span key={index} className="text-blue-500 mr-1">
              {tag}
            </span>
          ))}
        </div>
      </>
    );
  };

  // Function to handle title text changes
  const handleTitleChange = (index: number, newTitle: string) => {
    const newTitles = [...imageTitles];
    newTitles[index] = newTitle;
    setImageTitles(newTitles);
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
  
  // Function to handle caption edit
  const handleCaptionChange = (index: number, newCaption: string) => {
    const newCaptions = [...postCaptions];
    newCaptions[index] = {
      ...newCaptions[index],
      caption: newCaption
    };
    setPostCaptions(newCaptions);
  };
  
  // Function to handle hashtag edit
  const handleHashtagsChange = (index: number, newHashtags: string) => {
    // Convert comma-separated string to array and trim whitespace
    const hashtagArray = newHashtags.split(',')
      .map(tag => tag.trim())
      .filter(tag => tag.length > 0)
      .map(tag => tag.startsWith('#') ? tag : `#${tag}`);
    
    const newCaptions = [...postCaptions];
    newCaptions[index] = {
      ...newCaptions[index],
      hashtags: hashtagArray
    };
    setPostCaptions(newCaptions);
  };
  
  // Function to save caption edits
  const saveCaptionEdit = (index: number) => {
    setEditingCaptionIndex(null);
    
    toast({
      title: "Caption Updated",
      description: `Caption for post #${index + 1} has been updated.`,
    });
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
    
    toast({
      title: "Schedule Updated",
      description: `Post #${index + 1} is now scheduled for ${date.toLocaleDateString()} at ${date.toLocaleTimeString([], {hour: 'numeric', minute:'2-digit', hour12: true})} KST.`,
    });
  };
  
  // Function to delete a post
  const handleDeletePost = (index: number) => {
    // Remove the post from state
    const newImages = [...images];
    newImages.splice(index, 1);
    setImages(newImages);
    
    const newTitles = [...imageTitles];
    newTitles.splice(index, 1);
    setImageTitles(newTitles);
    
    const newDates = [...postDates];
    newDates.splice(index, 1);
    setPostDates(newDates);
    
    // Update session storage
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

  // Function to show authentication dialog
  const showAuthDialog = (postIndex?: number) => {
    setSelectedPostIndex(postIndex !== undefined ? postIndex : null);
    setAuthDialogOpen(true);
  };

  // Handle publishing after auth
  const handlePublishAfterAuth = (index?: number) => {
    if (index !== undefined) {
      publishSinglePost(index);
    } else {
      publishAllPosts();
    }
  };

  // Function to publish a single post
  const publishSinglePost = async (index: number) => {
    // Add to publishing indices to show loading state
    setPublishingIndices((prev) => [...prev, index]);

    try {
      // Make API call to publish the post
      const response = await fetch(`/api/publish-post/${index}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
      });

      if (response.ok) {
        toast({
          title: "Post Published",
          description: `Post #${index + 1} has been successfully published!`,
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
    if (!isAuthenticated) {
      showAuthDialog();
      return;
    }

    setPublishingAll(true);

    try {
      // Make API call to publish all posts
      const response = await fetch("/api/publish-all-posts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
      });

      if (response.ok) {
        const data = await response.json();
        toast({
          title: "Posts Published",
          description: `All ${images.length} posts have been successfully published!`,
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
      <div className="container mx-auto px-4 py-12 text-center">
        <h1 className="text-2xl font-bold mb-4">No Images Found</h1>
        <p className="mb-8">Please upload images before viewing the preview.</p>
        <Button onClick={() => setLocation("/")}>Back to Home</Button>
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
      <h1 className="text-2xl md:text-3xl font-bold mb-3 md:mb-6 text-center">
        Instagram Posts Preview
      </h1>
      <p className="text-center text-gray-600 text-sm md:text-base mb-2">
        Here's a preview of your {images.length} individual Instagram posts
      </p>
      <p className="text-center text-pink-600 text-xs md:text-sm mb-1 font-medium">
        Click on the text at the bottom of each image to customize the title
      </p>
      <p className="text-center text-gray-600 text-xs mb-1">
        Press Enter to add multiple lines to your title text
      </p>
      <p className="text-center text-pink-600 text-xs md:text-sm mb-1 font-medium">
        Click on the edit icon next to captions or use the menu to edit post content
      </p>
      <p className="text-center text-gray-600 text-xs mb-6 md:mb-8">
        You can edit captions, hashtags, dates, and images before publishing
      </p>

      {/* Mobile view (single column) for small screens, 
          2 columns for medium screens, 
          3 columns for large screens */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 lg:gap-8 mb-8 md:mb-10">
        {images.map((image, index) => {
          // Use postCaptions if available, otherwise generate content
          const { caption, hashtags } = postCaptions[index] || generateContentForImage(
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
                    <div className="absolute right-0 top-full mt-1 bg-white shadow-md rounded-md py-1 z-20 w-40">
                      <button
                        onClick={() => {
                          setMenuOpenIndex(null);
                          setEditingCaptionIndex(index);
                        }}
                        className="w-full text-left px-3 py-2 text-sm text-blue-600 hover:bg-gray-100 flex items-center gap-2"
                      >
                        <FiEdit className="w-4 h-4" />
                        Edit caption
                      </button>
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

              {/* Image with Title Overlay */}
              <div
                className="flex-shrink-0 relative flex justify-center bg-gray-100"
                style={{ minHeight: "200px", maxHeight: "450px" }}
              >
                <img
                  src={`/uploads/${image.fileName}`}
                  alt={image.originalName}
                  className="w-auto h-auto object-contain max-w-full max-h-full"
                  style={{ maxHeight: "450px" }}
                />
                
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
                  <FiBookmark className="w-5 h-5 md:w-6 md:h-6" />
                </div>

                <p className="font-semibold text-xs md:text-sm">
                  {likeCount} likes
                </p>

                <div className="mt-1 text-xs md:text-sm line-clamp-3 md:line-clamp-none">
                  <span className="font-semibold mr-1">{accountName}</span>
                  {editingCaptionIndex === index ? (
                    <div className="mt-1 p-2 border rounded-md bg-gray-50">
                      <textarea
                        value={postCaptions[index]?.caption || caption}
                        onChange={(e) => handleCaptionChange(index, e.target.value)}
                        className="w-full text-xs bg-white border rounded-md p-2 mb-2"
                        placeholder="Enter your caption"
                        rows={3}
                      />
                      <label className="block text-xs font-medium mb-1">Hashtags (comma-separated)</label>
                      <input
                        type="text"
                        value={postCaptions[index]?.hashtags.join(', ') || hashtags.join(', ')}
                        onChange={(e) => handleHashtagsChange(index, e.target.value)}
                        className="w-full text-xs bg-white border rounded-md p-2 mb-2"
                        placeholder="#travel, #nature, #photography"
                      />
                      <div className="flex justify-end gap-2 mt-2">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => setEditingCaptionIndex(null)}
                          className="text-xs h-7 px-2"
                        >
                          Cancel
                        </Button>
                        <Button 
                          variant="default" 
                          size="sm"
                          onClick={() => saveCaptionEdit(index)}
                          className="text-xs h-7 px-2"
                        >
                          Save
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      {formatCaption(
                        postCaptions[index]?.caption || caption, 
                        postCaptions[index]?.hashtags || hashtags
                      )}
                      <button 
                        onClick={() => setEditingCaptionIndex(index)}
                        className="ml-1 inline-flex items-center text-xs text-blue-500 hover:text-blue-700"
                      >
                        <FiEdit className="w-3 h-3 inline ml-1" />
                      </button>
                    </>
                  )}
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
                      maxImages={1}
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
                      <h3 className="font-semibold text-base">Delete Post?</h3>
                      <button 
                        onClick={() => setDeleteConfirmIndex(null)}
                        className="text-gray-500 hover:text-gray-700 p-1 rounded-full"
                      >
                        <FiX className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-gray-600 my-3">
                      Are you sure you want to delete this post? This action cannot be undone.
                    </p>
                    <div className="flex justify-end gap-2">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => setDeleteConfirmIndex(null)}
                        className="text-xs"
                      >
                        Cancel
                      </Button>
                      <Button 
                        variant="destructive" 
                        size="sm"
                        onClick={() => handleDeletePost(index)}
                        className="text-xs"
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Individual Post Publish Button */}
              <div className="px-2 md:px-3 pb-2 md:pb-3 mt-auto">
                <Button
                  onClick={() => {
                    if (!isAuthenticated) {
                      showAuthDialog(index);
                    } else {
                      publishSinglePost(index);
                    }
                  }}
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
                    "Publish This Post"
                  )}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Buttons at the bottom */}
      <div className="flex flex-col sm:flex-row justify-between gap-3 max-w-xs sm:max-w-md mx-auto">
        <Button
          variant="outline"
          onClick={() => setLocation("/")}
          className="text-sm md:text-base h-10 md:h-11"
        >
          Back to Home
        </Button>
        <Button
          onClick={publishAllPosts}
          className="bg-gradient-to-r from-pink-500 to-purple-500 text-sm md:text-base h-10 md:h-11"
          disabled={publishingAll || publishingIndices.length > 0}
        >
          {publishingAll ? (
            <span className="flex items-center justify-center">
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
              Publishing...
            </span>
          ) : (
            "Publish All Posts"
          )}
        </Button>
      </div>

      {/* Authentication Selection Dialog */}
      <AlertDialog open={authDialogOpen} onOpenChange={setAuthDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Authentication Required</AlertDialogTitle>
            <AlertDialogDescription className="mb-4">
              Please sign in with Google to publish{" "}
              {selectedPostIndex !== null
                ? `post #${selectedPostIndex + 1}`
                : "all posts"}
              . Your authentication is required to ensure only you can publish
              to your Instagram account.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {/* Show Google Sign-In Button */}
          <div className="flex justify-center mb-4">
            <div className="w-full max-w-xs">
              {/* Import GoogleAuth component to render the actual Google sign-in button */}
              <div id="googleAuthContainer" className="flex justify-center">
                <GoogleAuth
                  onSuccess={() => {
                    // This will be called after successful authentication
                    setAuthDialogOpen(false);
                    toast({
                      title: "Authentication Success",
                      description: "You've been successfully signed in.",
                    });

                    // Proceed with publishing
                    if (selectedPostIndex !== null) {
                      publishSinglePost(selectedPostIndex);
                    } else {
                      publishAllPosts();
                    }
                  }}
                />
              </div>

              <p className="text-xs text-gray-500 text-center mt-2">
                This will only be used to authenticate your session.
              </p>
            </div>
          </div>

          <AlertDialogFooter className="flex-col sm:flex-row gap-2">
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <Button
              variant="secondary"
              onClick={() => {
                window.open("/api/auth/env-info", "_blank");
                toast({
                  title: "Debug Info",
                  description:
                    "Authentication configuration info opened in a new tab.",
                });
              }}
              size="sm"
              className="text-xs"
            >
              Debug Auth Config
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
