import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { FiHeart, FiMessageCircle, FiSend, FiBookmark, FiMoreHorizontal } from "react-icons/fi";
import { queryClient, apiRequest } from "@/lib/queryClient";

interface ImageData {
  originalName: string;
  fileName: string;
  width: number;
  height: number;
  url: string;
}

export default function PostPreview() {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  const [images, setImages] = useState<ImageData[]>([]);
  const [accountName, setAccountName] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);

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

  const handlePrevImage = () => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : 0));
  };

  const handleNextImage = () => {
    setCurrentIndex((prev) => (prev < images.length - 1 ? prev + 1 : prev));
  };

  const formatCaption = (text: string) => {
    // Convert hashtags to blue text
    return text.split(' ').map((word, index) => {
      if (word.startsWith('#') || word.startsWith('@')) {
        return <span key={index} className="text-blue-500">{word} </span>;
      }
      return word + ' ';
    });
  };

  const publishPost = async () => {
    try {
      toast({
        title: "Post Published",
        description: "Your post has been successfully published!",
      });
      // Can implement actual publishing logic here in the future
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to publish post. Please try again.",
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

  const currentImage = images[currentIndex];

  return (
    <div className="container mx-auto px-4 py-12 max-w-md">
      <h1 className="text-2xl font-bold mb-6 text-center">Instagram Post Preview</h1>
      
      <Card className="overflow-hidden">
        {/* Post Header */}
        <div className="p-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-r from-pink-500 to-orange-500 rounded-full flex items-center justify-center">
              <div className="w-7 h-7 bg-white rounded-full flex items-center justify-center">
                <span className="text-xs font-bold">{accountName.charAt(0).toUpperCase()}</span>
              </div>
            </div>
            <span className="font-semibold">{accountName}</span>
          </div>
          <FiMoreHorizontal />
        </div>
        
        {/* Image Section with Navigation */}
        <div className="relative">
          <img 
            src={`/uploads/${currentImage.fileName}`} 
            alt={currentImage.originalName}
            className="w-full h-auto"
          />
          
          {images.length > 1 && (
            <>
              {currentIndex > 0 && (
                <button 
                  onClick={handlePrevImage}
                  className="absolute left-2 top-1/2 transform -translate-y-1/2 bg-black/50 text-white w-8 h-8 rounded-full flex items-center justify-center"
                >
                  &larr;
                </button>
              )}
              
              {currentIndex < images.length - 1 && (
                <button 
                  onClick={handleNextImage}
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-black/50 text-white w-8 h-8 rounded-full flex items-center justify-center"
                >
                  &rarr;
                </button>
              )}
              
              {/* Pagination Indicators */}
              <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-1">
                {images.map((_, i) => (
                  <div 
                    key={i} 
                    className={`w-1.5 h-1.5 rounded-full ${i === currentIndex ? 'bg-blue-500' : 'bg-gray-300'}`}
                  />
                ))}
              </div>
            </>
          )}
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
          
          <p className="font-semibold text-sm">0 likes</p>
          
          <div className="mt-1 text-sm">
            <span className="font-semibold mr-1">{accountName}</span>
            {formatCaption("Your amazing caption goes here! #instagram #post #preview")}
          </div>
          
          <p className="text-gray-500 text-xs mt-1">APRIL 1, 2025</p>
        </div>
      </Card>
      
      <div className="mt-8 flex justify-between gap-4">
        <Button variant="outline" onClick={() => setLocation("/")}>Back to Home</Button>
        <Button onClick={publishPost}>Publish Post</Button>
      </div>
    </div>
  );
}