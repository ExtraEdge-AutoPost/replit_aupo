import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { FiUser, FiMail, FiCalendar, FiLogOut, FiImage } from "react-icons/fi";

export default function Profile() {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  const [userData, setUserData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get user data from session storage
    const userInfo = sessionStorage.getItem("userInfo");
    if (userInfo) {
      try {
        const parsedUserInfo = JSON.parse(userInfo);
        setUserData(parsedUserInfo);
      } catch (error) {
        console.error("Error parsing user info:", error);
      }
    } else {
      // Redirect to login if not logged in
      setLocation("/auth?returnUrl=/profile");
    }
    setLoading(false);
  }, [setLocation]);

  const handleLogout = () => {
    // Clear user data from session storage
    sessionStorage.removeItem("userInfo");
    
    toast({
      title: "Logged Out",
      description: "You have been successfully logged out",
    });
    
    // Redirect to home
    setLocation("/");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-6 h-6 border-2 border-gray-300 border-t-black rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!userData) {
    return null; // Will redirect in useEffect
  }

  return (
    <div className="container max-w-3xl mx-auto px-4 py-8">
      <Card className="w-full">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="w-20 h-20 bg-gradient-to-r from-pink-500 to-purple-500 rounded-full flex items-center justify-center">
              {userData.profilePicture ? (
                <img 
                  src={userData.profilePicture} 
                  alt={userData.username} 
                  className="w-18 h-18 rounded-full object-cover"
                />
              ) : (
                <span className="text-3xl font-bold text-white">
                  {userData.username ? userData.username.charAt(0).toUpperCase() : "U"}
                </span>
              )}
            </div>
          </div>
          <CardTitle className="text-2xl font-bold">
            {userData.username || "User"}
          </CardTitle>
          <CardDescription>
            Member since {new Date(userData.createdAt || Date.now()).toLocaleDateString()}
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-4">
          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="text-sm font-medium text-gray-500 mb-3">Account Information</h3>
            
            <div className="space-y-3">
              <div className="flex items-start">
                <div className="flex-shrink-0 mt-1">
                  <FiUser className="h-5 w-5 text-gray-400" />
                </div>
                <div className="ml-3">
                  <p className="text-sm font-medium text-gray-700">Username</p>
                  <p className="text-sm text-gray-500">{userData.username}</p>
                </div>
              </div>
              
              {userData.email && (
                <div className="flex items-start">
                  <div className="flex-shrink-0 mt-1">
                    <FiMail className="h-5 w-5 text-gray-400" />
                  </div>
                  <div className="ml-3">
                    <p className="text-sm font-medium text-gray-700">Email</p>
                    <p className="text-sm text-gray-500">{userData.email}</p>
                  </div>
                </div>
              )}
              
              <div className="flex items-start">
                <div className="flex-shrink-0 mt-1">
                  <FiCalendar className="h-5 w-5 text-gray-400" />
                </div>
                <div className="ml-3">
                  <p className="text-sm font-medium text-gray-700">Member Since</p>
                  <p className="text-sm text-gray-500">{new Date(userData.createdAt || Date.now()).toLocaleDateString()}</p>
                </div>
              </div>
            </div>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Button 
              variant="outline" 
              className="flex items-center justify-center gap-2"
              onClick={() => setLocation("/post-preview")}
            >
              <FiImage className="h-4 w-4" />
              <span>My Posts</span>
            </Button>
            
            <Button 
              variant="destructive" 
              className="flex items-center justify-center gap-2"
              onClick={handleLogout}
            >
              <FiLogOut className="h-4 w-4" />
              <span>Log Out</span>
            </Button>
          </div>
        </CardContent>
        
        <CardFooter className="justify-center pt-2">
          <Button
            variant="ghost"
            onClick={() => setLocation("/")}
            className="text-sm"
          >
            Back to Home
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}