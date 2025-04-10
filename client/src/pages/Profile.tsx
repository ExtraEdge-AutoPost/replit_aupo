import { useState, useEffect } from "react";
import { useLocation, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input"; 
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { FiUser, FiMail, FiLogOut, FiX, FiEdit, FiCheck, FiInstagram, FiTrash2 } from "react-icons/fi";

export default function Profile() {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  const [userData, setUserData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editedUsername, setEditedUsername] = useState("");
  const [editedAccountName, setEditedAccountName] = useState("");

  useEffect(() => {
    // Get user data from session storage
    const userInfo = sessionStorage.getItem("userInfo");
    if (userInfo) {
      try {
        const parsedUserInfo = JSON.parse(userInfo);
        setUserData(parsedUserInfo);
        setEditedUsername(parsedUserInfo.username || "");
        setEditedAccountName(parsedUserInfo.instagramAccountName || "");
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

  const saveProfileChanges = () => {
    if (editedUsername.trim() === "") {
      toast({
        title: "Error",
        description: "Username cannot be empty",
        variant: "destructive"
      });
      return;
    }
    
    // Update the user data in session storage
    const updatedUserData = {
      ...userData,
      username: editedUsername,
      instagramAccountName: editedAccountName
    };
    
    setUserData(updatedUserData);
    sessionStorage.setItem("userInfo", JSON.stringify(updatedUserData));
    
    setIsEditing(false);
    
    toast({
      title: "Profile Updated",
      description: "Your profile information has been updated"
    });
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

  // Function to handle account deletion
  const handleDeleteAccount = () => {
    if (confirm("Are you sure you want to delete your account? This action cannot be undone.")) {
      // Clear all user data from session storage
      sessionStorage.removeItem("userInfo");
      sessionStorage.removeItem("accountInfo");
      sessionStorage.removeItem("uploadedImages");
      
      toast({
        title: "Account Deleted",
        description: "Your account has been deleted successfully",
      });
      
      // Redirect to home
      setLocation("/");
    }
  };

  return (
    <div className="container max-w-3xl mx-auto px-4 py-8 relative">
      {/* Logo in the top left */}
      <Link href="/">
        <div className="absolute left-6 top-6 text-xl font-semibold flex items-center cursor-pointer">
          <div className="bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
            InstaAuto
          </div>
        </div>
      </Link>
      
      {/* Close button (X) */}
      <Button
        variant="ghost"
        className="absolute right-6 top-6 p-2 rounded-full h-auto"
        onClick={() => setLocation("/post-preview")}
      >
        <FiX className="h-5 w-5" />
      </Button>
      
      <Card className="w-full mt-8">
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
          <CardTitle className="text-2xl font-bold mb-2">
            {userData.username || "User"}
          </CardTitle>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {isEditing ? (
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-sm font-medium text-gray-500">Edit Profile</h3>
                <div className="flex space-x-2">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="h-8 px-2"
                    onClick={() => setIsEditing(false)}
                  >
                    <FiX className="h-4 w-4" />
                  </Button>
                  <Button 
                    variant="default" 
                    size="sm" 
                    className="h-8 px-3 bg-gradient-to-r from-pink-500 to-purple-500"
                    onClick={saveProfileChanges}
                  >
                    <FiCheck className="h-4 w-4 mr-1" />
                    Save
                  </Button>
                </div>
              </div>
              
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1 block">
                    Username
                  </label>
                  <Input
                    value={editedUsername}
                    onChange={(e) => setEditedUsername(e.target.value)}
                    placeholder="Your username"
                    className="max-w-md"
                  />
                </div>
                
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1 block">
                    Instagram Account Name
                  </label>
                  <Input
                    value={editedAccountName}
                    onChange={(e) => setEditedAccountName(e.target.value)}
                    placeholder="Your Instagram account name"
                    className="max-w-md"
                  />
                </div>
                
                {/* Account setup data display */}
                {sessionStorage.getItem("accountInfo") && (
                  <div>
                    <h4 className="text-sm font-medium text-gray-700 mb-1">Account Setup Information</h4>
                    <div className="bg-gray-100 p-3 rounded text-xs text-gray-600">
                      <pre className="whitespace-pre-wrap overflow-auto">
                        {JSON.parse(sessionStorage.getItem("accountInfo") || "{}")}
                      </pre>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="flex justify-between mb-3">
                <h3 className="text-sm font-medium text-gray-500">Account Information</h3>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-7 px-2 -mt-1"
                  onClick={() => setIsEditing(true)}
                >
                  <FiEdit className="h-3.5 w-3.5 mr-1" />
                  Edit
                </Button>
              </div>
              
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
                    <FiInstagram className="h-5 w-5 text-gray-400" />
                  </div>
                  <div className="ml-3">
                    <p className="text-sm font-medium text-gray-700">Instagram Account</p>
                    <p className="text-sm text-gray-500">
                      {userData.instagramAccountName || "Not set"}
                    </p>
                  </div>
                </div>
                
                {/* Display account setup information */}
                {sessionStorage.getItem("accountInfo") && (
                  <div className="mt-4 border-t pt-3">
                    <p className="text-sm font-medium text-gray-700 mb-1">Account Setup Details</p>
                    <div className="bg-gray-100 p-2 rounded text-xs">
                      {Object.entries(JSON.parse(sessionStorage.getItem("accountInfo") || "{}")).map(([key, value]) => (
                        <div key={key} className="mb-1">
                          <span className="font-medium">{key}: </span>
                          <span>{String(value)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
          
          <div className="flex flex-col sm:flex-row justify-between pt-4">
            {/* Logout as a small subtle button */}
            <Button 
              variant="ghost" 
              size="sm"
              className="text-gray-500 hover:text-gray-700 text-xs"
              onClick={handleLogout}
            >
              <FiLogOut className="h-3 w-3 mr-1" />
              <span>Log out</span>
            </Button>
            
            {/* Delete account button */}
            <Button 
              variant="outline" 
              size="sm"
              className="text-red-500 hover:text-red-700 border-red-200 hover:bg-red-50 mt-2 sm:mt-0 text-xs"
              onClick={handleDeleteAccount}
            >
              <FiTrash2 className="h-3 w-3 mr-1" />
              <span>Delete account</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}