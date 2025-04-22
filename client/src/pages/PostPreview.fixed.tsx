import React, { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import {
  FiCalendar,
  FiUser,
  FiPlus,
  FiImage,
  FiDownload,
  FiEdit,
  FiClipboard,
  FiTrash,
  FiCheck,
  FiSend,
  FiShare,
  FiCamera,
  FiStar,
  FiAward,
  FiThumbsUp,
  FiSmile,
  FiCoffee,
  FiMusic,
} from "react-icons/fi";
import html2canvas from 'html2canvas';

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

export default function PostPreview() {
  const [images, setImages] = useState<ImageData[]>([]);
  const [imageTitles, setImageTitles] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [editedCaptions, setEditedCaptions] = useState<{ [key: number]: string }>({});
  const [editedHashtags, setEditedHashtags] = useState<{ [key: number]: string }>({});
  const [scheduleDates, setScheduleDates] = useState<{ [key: number]: Date | null }>({});
  const [editMode, setEditMode] = useState<{ [key: number]: boolean }>({});
  const [trendingKeywords, setTrendingKeywords] = useState<string[]>([]);
  const [publishingIndices, setPublishingIndices] = useState<number[]>([]);
  const [publishingAll, setPublishingAll] = useState(false);
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  // Extract and parse user info from session storage
  const userInfoStr = sessionStorage.getItem("userInfo");
  const userInfo = userInfoStr ? JSON.parse(userInfoStr) : null;

  // Load images from sessionStorage
  useEffect(() => {
    const fetchTrendingKeywords = async () => {
      try {
        console.log("Fetching trending keywords...");
        const response = await fetch("/api/trending-keywords");
        const data: TrendingResponse = await response.json();
        console.log("Received trending keywords:", data);
        if (data.success && data.keywords) {
          setTrendingKeywords(data.keywords);
          console.log("Setting trending keywords:", data.keywords);
        }
      } catch (error) {
        console.error("Error fetching trending keywords:", error);
      }
    };

    fetchTrendingKeywords();

    // Load images from session storage
    const imagesFromSession = sessionStorage.getItem("uploadedImages");
    
    if (imagesFromSession) {
      const parsedImages = JSON.parse(imagesFromSession);
      setImages(parsedImages);
      
      // Generate initial titles for each image
      const titles = parsedImages.map((img: ImageData, index: number) => {
        const fileNameWithoutExtension = img.fileName.split('.')[0];
        return `Photo ${fileNameWithoutExtension.substring(0, 5)}`;
      });
      
      setImageTitles(titles);
    } else if (userInfo) {
      console.log("Falling back to session storage for images");
      // Try to load from server if user is logged in
      const fetchDraftPosts = async () => {
        try {
          const response = await fetch(`/api/draft-posts/${userInfo.id}`);
          
          if (response.ok) {
            const data = await response.json();
            
            if (data.success && data.posts && data.posts.length > 0) {
              setImages(data.posts);
              
              // Set titles from the loaded posts
              const titles = data.posts.map((post: any) => post.caption || "Untitled Post");
              setImageTitles(titles);
              
              // Set up initial edited captions and hashtags
              const captions: { [key: number]: string } = {};
              const hashtags: { [key: number]: string } = {};
              const dates: { [key: number]: Date | null } = {};
              
              data.posts.forEach((post: any, index: number) => {
                if (post.caption) captions[index] = post.caption;
                if (post.hashtags) hashtags[index] = post.hashtags;
                if (post.scheduledFor) dates[index] = new Date(post.scheduledFor);
              });
              
              setEditedCaptions(captions);
              setEditedHashtags(hashtags);
              setScheduleDates(dates);
            }
          }
        } catch (error) {
          console.error("Error fetching draft posts:", error);
        } finally {
          setLoading(false);
        }
      };
      
      fetchDraftPosts();
    } else {
      setLoading(false);
    }
    
    setLoading(false);
  }, []);

  // Function to generate creative content based on image name or properties
  function generateContentForImage(fileName: string, index: number) {
    // Basic caption template with dynamic parts
    const captionTemplates = [
      "Embracing the moment with authentic vibes. #genuine #expressive",
      "Living my truth and sharing it with you all today. #authentic #sharing",
      "This is what creative expression looks like. #creative #selfexpression",
      "Finding beauty in the everyday moments. #perspective #mindfulness",
      "When you let your true self shine through. #authentic #genuine",
    ];
    
    // Get a caption based on the index to ensure consistent results
    const captionIndex = index % captionTemplates.length;
    const caption = captionTemplates[captionIndex];
    
    // Use trending keywords as hashtags if available
    let hashtags = ["#creative", "#expression", "#authentic", "#selfcare"];
    
    if (trendingKeywords && trendingKeywords.length > 0) {
      // Create hashtags from trending keywords
      hashtags = trendingKeywords.slice(0, 4).map(kw => `#${kw.replace(/\s+/g, '')}`);
    }
    
    return {
      caption,
      hashtags
    };
  }

  // Handle editing captions
  const handleCaptionChange = (index: number, value: string) => {
    setEditedCaptions({ ...editedCaptions, [index]: value });
  };

  // Handle editing hashtags
  const handleHashtagsChange = (index: number, value: string) => {
    setEditedHashtags({ ...editedHashtags, [index]: value });
  };

  // Toggle edit mode for a post
  const toggleEditMode = (index: number) => {
    setEditMode({ ...editMode, [index]: !editMode[index] });
  };

  // Function to save changes to a draft post
  const saveDraftChanges = async (index: number) => {
    try {
      const image = images[index];
      
      if (!image.id) {
        console.error("No post ID found for this draft");
        return;
      }
      
      // Prepare the data to update
      const updateData = {
        caption: editedCaptions[index] || image.caption,
        hashtags: editedHashtags[index] || image.hashtags,
        scheduledFor: scheduleDates[index] || null
      };
      
      // Make API call to update the draft post
      const response = await fetch(`/api/draft-posts/${image.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(updateData),
      });
      
      if (response.ok) {
        // Exit edit mode
        toggleEditMode(index);
        
        // Show success message
        toast({
          title: "Changes Saved",
          description: "Your draft has been updated successfully.",
        });
        
        // Update the image in state
        const updatedImages = [...images];
        updatedImages[index] = {
          ...image,
          caption: updateData.caption,
          hashtags: updateData.hashtags,
          scheduledFor: updateData.scheduledFor
        };
        setImages(updatedImages);
      } else {
        throw new Error("Failed to update draft");
      }
    } catch (error) {
      console.error("Error saving draft changes:", error);
      toast({
        title: "Error",
        description: "Failed to save changes. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Function to delete a draft post
  const deleteDraft = async (index: number) => {
    try {
      const image = images[index];
      
      if (!image.id) {
        console.error("No post ID found for this draft");
        return;
      }
      
      // Make API call to delete the draft post
      const response = await fetch(`/api/draft-posts/${image.id}`, {
        method: "DELETE",
      });
      
      if (response.ok) {
        // Remove the image from state
        const updatedImages = images.filter((_, i) => i !== index);
        setImages(updatedImages);
        
        // Show success message
        toast({
          title: "Draft Deleted",
          description: "Your draft has been deleted successfully.",
        });
      } else {
        throw new Error("Failed to delete draft");
      }
    } catch (error) {
      console.error("Error deleting draft:", error);
      toast({
        title: "Error",
        description: "Failed to delete draft. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Helper function to format date for display
  const formatDate = (date: Date | null): string => {
    if (!date) return "Not scheduled";
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Function to schedule a post
  const schedulePost = (index: number, date: Date | null) => {
    setScheduleDates({ ...scheduleDates, [index]: date });
    
    // If we have a real post ID, save this to the server
    const image = images[index];
    if (image.id) {
      saveScheduleToServer(index, date as Date);
    }
  };

  // Function to save schedule to server
  const saveScheduleToServer = async (index: number, scheduledDate: Date) => {
    try {
      const image = images[index];
      
      if (!image.id) {
        console.error("No post ID found for this draft");
        return;
      }
      
      // Make API call to update the draft post
      const response = await fetch(`/api/draft-posts/${image.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          scheduledFor: scheduledDate
        }),
      });
      
      if (response.ok) {
        // Show success message
        toast({
          title: "Post Scheduled",
          description: `Your post has been scheduled for ${formatDate(scheduledDate)}.`,
        });
        
        // Update the image in state
        const updatedImages = [...images];
        updatedImages[index] = {
          ...image,
          scheduledFor: scheduledDate
        };
        setImages(updatedImages);
      } else {
        throw new Error("Failed to schedule post");
      }
    } catch (error) {
      console.error("Error scheduling post:", error);
      toast({
        title: "Error",
        description: "Failed to schedule post. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Function to handle publishing all posts
  const handlePublishAllClick = () => {
    // Check if user is logged in
    if (!userInfo) {
      // Redirect to auth page with return URL
      setLocation(`/auth?returnUrl=${encodeURIComponent('/post-preview')}`);
      return;
    }
    
    // Always proceed with publishing
    publishAllPosts();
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
        console.log("Handling video download");
        await handleVideoDownload(mediaData, titleText);
      } else {
        console.log("Handling image download with text overlay");
        await handleImageDownload(mediaData, titleText);
      }
      
      console.log("Download triggered successfully");
      
      toast({
        title: "Download Complete",
        description: `${isVideo ? 'Video' : 'Image'} has been downloaded`,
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
  
  // Helper function to handle video downloads
  const handleVideoDownload = async (mediaData: ImageData, titleText: string) => {
    try {
      console.log("Downloading video:", mediaData.url);
      
      // For videos, we'll download the original video directly
      toast({
        title: "Video Download Started",
        description: "Note: For videos, text overlay isn't currently supported due to browser limitations.",
      });
      
      // Create download link for the original video
      const downloadLink = document.createElement('a');
      downloadLink.href = mediaData.url;
      downloadLink.download = `${titleText || 'video'}.mp4`;
      
      // Trigger download
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
      
      console.log("Video download link clicked");
    } catch (error) {
      console.error("Error downloading video:", error);
      throw new Error("Failed to download video");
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
      
      {/* Publish All Button (only shown if user is logged in) */}
      {userInfo && (
        <div className="flex justify-center mb-6">
          <Button
            onClick={handlePublishAllClick}
            disabled={publishingAll}
            className="bg-gradient-to-r from-pink-500 to-purple-500 text-white px-6 py-2 rounded-full font-medium flex items-center gap-2 mx-auto transform transition-transform hover:scale-105"
          >
            {publishingAll ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-1"></div>
                Publishing...
              </>
            ) : (
              <>
                <FiSend className="h-4 w-4" />
                Share All Your Creative Expressions
              </>
            )}
          </Button>
        </div>
      )}
      
      {/* Grid of post cards */}
      <div className="grid grid-cols-1 gap-8 mb-8">
        {images.map((image, index) => (
          <Card key={index} className="overflow-hidden">
            <CardContent className="p-0">
              <div className="p-4 md:p-6">
                {/* Post author with random icon */}
                <div className="flex items-center mb-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-pink-400 to-purple-500 flex items-center justify-center text-white mr-3">
                    {React.createElement(
                      iconComponents[index % iconComponents.length],
                      { className: "w-5 h-5" }
                    )}
                  </div>
                  <div>
                    <p className="font-medium">Your Creative Voice</p>
                    <p className="text-sm text-gray-500">
                      {formatDate(scheduleDates[index] || image.scheduledFor || null)}
                    </p>
                  </div>
                </div>

                {/* Caption and content editing */}
                <div className="mb-4">
                  {editMode[index] ? (
                    <div className="space-y-3">
                      <Textarea
                        value={editedCaptions[index] || image.caption || generateContentForImage(image.fileName, index).caption}
                        onChange={(e) => handleCaptionChange(index, e.target.value)}
                        placeholder="Write your authentic caption here..."
                        className="min-h-[100px] focus:border-pink-400"
                      />
                      <Textarea
                        value={editedHashtags[index] || image.hashtags || generateContentForImage(image.fileName, index).hashtags.join(' ')}
                        onChange={(e) => handleHashtagsChange(index, e.target.value)}
                        placeholder="Add your hashtags here..."
                        className="min-h-[80px] focus:border-pink-400"
                      />
                      <div className="flex justify-end gap-2 mt-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => toggleEditMode(index)}
                        >
                          Cancel
                        </Button>
                        <Button 
                          size="sm"
                          className="bg-gradient-to-r from-pink-500 to-purple-500 text-white"
                          onClick={() => saveDraftChanges(index)}
                        >
                          <FiCheck className="mr-2 h-4 w-4" />
                          Save Changes
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <p className="text-gray-800 mb-2">
                        {editedCaptions[index] || image.caption || generateContentForImage(image.fileName, index).caption}
                      </p>
                      <div className="flex flex-wrap gap-1 mb-2">
                        {(editedHashtags[index]?.split(' ') || image.hashtags?.split(' ') || generateContentForImage(image.fileName, index).hashtags).map((tag: string, tagIndex: number) => (
                          <Badge key={tagIndex} variant="secondary" className="bg-gray-100">
                            {tag.startsWith('#') ? tag : `#${tag}`}
                          </Badge>
                        ))}
                      </div>
                      <div className="flex justify-end gap-2 mt-2">
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => toggleEditMode(index)}
                          className="text-gray-600 hover:text-purple-600"
                        >
                          <FiEdit className="mr-1 h-4 w-4" />
                          Edit
                        </Button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Image/video preview container */}
                <div className="relative flex justify-center rounded-lg overflow-hidden bg-gray-50 mb-4">
                  {image.isVideo || image.type === 'video' || image.url.toLowerCase().endsWith('.mp4') ? (
                    <video 
                      controls 
                      className="w-full max-h-[500px] object-contain"
                      poster={`${image.url}?poster=true`}
                    >
                      <source src={image.url} type="video/mp4" />
                      Your browser does not support the video tag.
                    </video>
                  ) : (
                    <img
                      src={image.url}
                      alt={image.originalName}
                      className="w-full max-h-[500px] object-contain"
                    />
                  )}
                  <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-50 text-white p-2 text-center">
                    {imageTitles[index]}
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex flex-wrap gap-2 justify-between">
                  {/* Left side buttons */}
                  <div className="flex flex-wrap gap-2">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => handleShareCreativeVoice(index)}
                      className="border-pink-200 text-pink-700 hover:bg-pink-50"
                    >
                      <FiShare className="mr-1 h-4 w-4" />
                      Share Your Creative Voice
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => copyCaption(index)}
                      className="border-purple-200 text-purple-700 hover:bg-purple-50"
                    >
                      <FiClipboard className="mr-1 h-4 w-4" />
                      Copy Caption
                    </Button>
                  </div>
                  
                  {/* Right side buttons - only show if user is logged in */}
                  {userInfo && (
                    <div className="flex gap-2">
                      {image.id && (
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => deleteDraft(index)}
                          className="text-red-600 hover:bg-red-50 hover:text-red-700"
                        >
                          <FiTrash className="mr-1 h-4 w-4" />
                          Delete
                        </Button>
                      )}
                      
                      <Button 
                        variant="default" 
                        size="sm"
                        onClick={() => publishSinglePost(index)}
                        disabled={publishingIndices.includes(index)}
                        className="bg-gradient-to-r from-pink-500 to-purple-500 text-white"
                      >
                        {publishingIndices.includes(index) ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-1"></div>
                            Publishing...
                          </>
                        ) : (
                          <>
                            <FiSend className="mr-1 h-4 w-4" />
                            Publish Now
                          </>
                        )}
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}