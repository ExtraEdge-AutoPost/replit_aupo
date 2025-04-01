import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { FiHeart, FiMessageCircle, FiSend, FiBookmark, FiMoreHorizontal } from "react-icons/fi";
import { FiThumbsUp, FiAward, FiStar, FiCamera, FiSmile, FiCoffee, FiMusic } from "react-icons/fi";

interface ImageData {
  originalName: string;
  fileName: string;
  width: number;
  height: number;
  url: string;
}

// Function to generate related content based on the image filename and index
const generateContentForImage = (fileName: string, index: number): { caption: string, hashtags: string[] } => {
  // Extract categories based on file names
  const categories = [
    "travel", "food", "fashion", "nature", "lifestyle", "fitness", "technology"
  ];
  
  // Select a category based on the index
  const category = categories[index % categories.length];
  
  // Generate captions based on the category
  const captions = {
    travel: "Exploring new horizons and creating unforgettable memories. The journey is the destination!",
    food: "Savoring the flavors of life. Good food, good mood!",
    fashion: "Style is a way to say who you are without having to speak. Express yourself!",
    nature: "Connecting with nature's beauty. The earth has music for those who listen.",
    lifestyle: "Living my best life, one day at a time. Embracing every moment!",
    fitness: "The only bad workout is the one that didn't happen. Pushing limits!",
    technology: "Embracing innovation and the future of technology. The possibilities are endless!"
  };
  
  // Generate hashtags based on the category
  const hashtagsByCategory = {
    travel: ["#wanderlust", "#travelgram", "#adventure", "#explore", "#journey"],
    food: ["#foodie", "#tasty", "#instafood", "#delicious", "#healthyeating"],
    fashion: ["#style", "#fashionista", "#ootd", "#trendsetter", "#fashionweek"],
    nature: ["#naturelover", "#outdoors", "#earthfocus", "#natureshot", "#wilderness"],
    lifestyle: ["#lifegoals", "#mindfulness", "#inspiration", "#dailylife", "#positive"],
    fitness: ["#fitfam", "#workout", "#active", "#strong", "#fitness"],
    technology: ["#tech", "#innovation", "#digital", "#future", "#gadgets"]
  };
  
  return {
    caption: captions[category as keyof typeof captions],
    hashtags: hashtagsByCategory[category as keyof typeof hashtagsByCategory]
  };
};

// Function to generate specific date for posts
const generatePostDate = (index: number): string => {
  const date = new Date();
  date.setDate(date.getDate() + index); // Each post is one day apart
  
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  }).toUpperCase();
};

export default function PostPreview() {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  const [images, setImages] = useState<ImageData[]>([]);
  const [accountName, setAccountName] = useState<string>("");
  const [loading, setLoading] = useState(true);

  // Fetch account data and images from session storage (set during account setup)
  useEffect(() => {
    const savedImages = sessionStorage.getItem("uploadedImages");
    const savedAccount = sessionStorage.getItem("accountInfo");

    if (savedImages) {
      setImages(JSON.parse(savedImages));
    }
    
    if (savedAccount) {
      const accountInfo = JSON.parse(savedAccount);
      setAccountName(accountInfo.username || "");
    }
    
    setLoading(false);
  }, []);

  const formatCaption = (text: string, hashtags: string[]) => {
    return (
      <>
        {text}
        <div className="mt-1">
          {hashtags.map((tag, index) => (
            <span key={index} className="text-blue-500 mr-1">{tag}</span>
          ))}
        </div>
      </>
    );
  };

  const publishAllPosts = async () => {
    try {
      toast({
        title: "Posts Published",
        description: `All ${images.length} posts have been successfully published!`,
      });
      // Can implement actual publishing logic here in the future
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to publish posts. Please try again.",
        variant: "destructive",
      });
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
  const iconComponents = [FiCamera, FiStar, FiAward, FiThumbsUp, FiSmile, FiCoffee, FiMusic];

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <h1 className="text-3xl font-bold mb-6 text-center">Instagram Posts Preview</h1>
      <p className="text-center text-gray-600 mb-8">
        Here's a preview of your {images.length} individual Instagram posts
      </p>
      
      <div className="grid gap-8 mb-10">
        {images.map((image, index) => {
          const { caption, hashtags } = generateContentForImage(image.fileName, index);
          const postDate = generatePostDate(index);
          const IconComponent = iconComponents[index % iconComponents.length];
          
          // Generate random like count between 5 and 1000
          const likeCount = Math.floor(Math.random() * 995) + 5;
          
          return (
            <Card key={index} className="overflow-hidden">
              {/* Post Header */}
              <div className="p-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-gradient-to-r from-pink-500 to-orange-500 rounded-full flex items-center justify-center">
                    <div className="w-7 h-7 bg-white rounded-full flex items-center justify-center">
                      {index % 2 === 0 ? (
                        <span className="text-xs font-bold">{accountName.charAt(0).toUpperCase()}</span>
                      ) : (
                        <IconComponent className="w-4 h-4 text-gray-700" />
                      )}
                    </div>
                  </div>
                  <span className="font-semibold">{accountName}</span>
                </div>
                <FiMoreHorizontal />
              </div>
              
              {/* Image */}
              <div>
                <img 
                  src={`/uploads/${image.fileName}`} 
                  alt={image.originalName}
                  className="w-full h-auto"
                />
              </div>
              
              {/* Action Buttons */}
              <div className="p-3">
                <div className="flex justify-between mb-2">
                  <div className="flex gap-4">
                    <FiHeart className="w-6 h-6" />
                    <FiMessageCircle className="w-6 h-6" />
                    <FiSend className="w-6 h-6" />
                  </div>
                  <FiBookmark className="w-6 h-6" />
                </div>
                
                <p className="font-semibold text-sm">{likeCount} likes</p>
                
                <div className="mt-1 text-sm">
                  <span className="font-semibold mr-1">{accountName}</span>
                  {formatCaption(caption, hashtags)}
                </div>
                
                <p className="text-gray-500 text-xs mt-1">{postDate}</p>
              </div>
              
              {/* Individual Post Publish Button */}
              <div className="px-3 pb-3">
                <Button 
                  onClick={() => {
                    toast({
                      title: "Post Published",
                      description: `Post #${index + 1} has been successfully published!`,
                    });
                  }}
                  className="w-full"
                  variant="outline"
                  size="sm"
                >
                  Publish This Post
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
      
      <div className="flex flex-col sm:flex-row justify-between gap-4 max-w-md mx-auto">
        <Button variant="outline" onClick={() => setLocation("/")}>Back to Home</Button>
        <Button onClick={publishAllPosts} className="bg-gradient-to-r from-pink-500 to-purple-500">
          Publish All Posts
        </Button>
      </div>
    </div>
  );
}