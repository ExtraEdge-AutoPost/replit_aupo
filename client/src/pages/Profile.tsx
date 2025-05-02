import { useState, useEffect } from "react";
import { useLocation, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { FiMail, FiLogOut, FiX, FiInstagram, FiTrash2, FiEdit, FiCheck, FiLink } from "react-icons/fi";
import { auth } from "../pages/Firebase";
import { signOut } from "firebase/auth";
import { useTranslation } from "react-i18next";
import { FloatingButton } from "@/components/ui/floating-button";

export default function Profile() {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  const { t } = useTranslation('profile');
  const [userData, setUserData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [editingField, setEditingField] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");

  useEffect(() => {
    const fetchUserData = async () => {
      // Get user data from session storage
      const userInfo = sessionStorage.getItem("userInfo");
      if (userInfo) {
        try {
          const parsedUserInfo = JSON.parse(userInfo);
          
          // Check if the user has an Instagram account
          if (parsedUserInfo.id) {
            try {
              // Fetch the user's Instagram accounts
              const response = await fetch(`/api/user/${parsedUserInfo.id}`);
              if (response.ok) {
                const userData = await response.json();
                
                if (userData.success && userData.user) {
                  setUserData({
                    ...parsedUserInfo,
                    ...userData.user
                  });
                  
                  // Also check for Instagram accounts
                  const accountsResponse = await fetch(`/api/instagram-accounts/${parsedUserInfo.id}`);
                  if (accountsResponse.ok) {
                    const accountsData = await accountsResponse.json();
                    
                    if (accountsData.success && accountsData.accounts && accountsData.accounts.length > 0) {
                      // Set Instagram account data in user data
                      setUserData((prevState: any) => ({
                        ...prevState,
                        instagramAccountId: accountsData.accounts[0].id,
                        instagramAccount: accountsData.accounts[0]
                      }));
                    } else {
                      // No Instagram account found, create one automatically
                      await createInstagramAccount(parsedUserInfo.id, parsedUserInfo.username);
                    }
                  }
                } else {
                  setUserData(parsedUserInfo);
                }
              } else {
                setUserData(parsedUserInfo);
              }
            } catch (error) {
              console.error("Error fetching user data:", error);
              setUserData(parsedUserInfo);
            }
          } else {
            setUserData(parsedUserInfo);
          }
        } catch (error) {
          console.error("Error parsing user info:", error);
        }
      } else {
        // Redirect to login if not logged in
        setLocation("/auth?returnUrl=/profile");
      }
      setLoading(false);
    };
    
    fetchUserData();
  }, [setLocation]);

  const handleLogout = () => {
    if (auth) {
      signOut(auth)
        .then(() => {
          console.log("Logout successful");
          sessionStorage.removeItem("userInfo");
          sessionStorage.removeItem("accountInfo");
          sessionStorage.removeItem("uploadedImages");
          
          toast({
            title: t('toast.logout.title'),
            description: t('toast.logout.description'),
          });
          
          setLocation("/");
        })
        .catch((error: any) => {
          console.error("Logout failed:", error);
          toast({
            title: t('toast.logoutError.title'),
            description: t('toast.logoutError.description'),
            variant: "destructive",
          });
        });
    } else {
      sessionStorage.removeItem("userInfo");
      sessionStorage.removeItem("accountInfo");
      sessionStorage.removeItem("uploadedImages");
      
      toast({
        title: t('toast.logout.title'),
        description: t('toast.logout.description'),
      });
      
      setLocation("/");
    }
  };

  // Function to handle field editing
  const startEditing = (field: string, initialValue: string) => {
    setEditingField(field);
    setEditValue(initialValue);
  };

  // Function to save an edited field
  const saveField = async () => {
    if (editingField && editValue.trim()) {
      // Handle regular account fields 
      // Get current account info
      const accountInfo = JSON.parse(sessionStorage.getItem("accountInfo") || "{}");
      
      // Update the field
      accountInfo[editingField] = editValue;
      
      // Save back to session storage
      sessionStorage.setItem("accountInfo", JSON.stringify(accountInfo));
      
      // If username was updated, also update in user data
      if (editingField === "username") {
        const updatedUserData = {...userData, username: editValue};
        setUserData(updatedUserData);
        sessionStorage.setItem("userInfo", JSON.stringify(updatedUserData));
      }
      
      toast({
        title: "Profile Enhanced",
        description: `Your ${editingField} has been updated. Your creative voice matters!`,
      });
      
      // Reset editing state
      setEditingField(null);
      setEditValue("");
    } else {
      setEditingField(null);
    }
  };
  
  // Function to save Instagram account fields
  const saveInstagramField = async (field: string) => {
    if (editValue.trim() && userData.instagramAccount) {
      try {
        // Prepare update data
        const updateData: any = {};
        updateData[field] = editValue;
        
        // Make API call to update the Instagram account
        const response = await fetch(`/api/instagram-accounts/${userData.instagramAccount.id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(updateData)
        });
        
        if (!response.ok) {
          throw new Error("Failed to update Instagram account");
        }
        
        const data = await response.json();
        
        if (data.success && data.account) {
          // Update user data with new Instagram account data
          setUserData((prevState: any) => ({
            ...prevState,
            instagramAccount: {
              ...prevState.instagramAccount,
              [field]: editValue
            }
          }));
          
          toast({
            title: "Account Updated",
            description: `Your Instagram account ${field} has been updated successfully.`,
          });
        }
      } catch (error) {
        console.error("Error updating Instagram account:", error);
        toast({
          title: "Error",
          description: "Failed to update Instagram account. Please try again later.",
          variant: "destructive"
        });
      }
      
      // Reset editing state
      setEditingField(null);
      setEditValue("");
    } else {
      setEditingField(null);
    }
  };

  // Function to cancel editing
  const cancelEditing = () => {
    setEditingField(null);
    setEditValue("");
  };

  // Function to create Instagram account
  const createInstagramAccount = async (userId: number, username: string) => {
    try {
      // Create a default Instagram account for the user
      const response = await fetch("/api/instagram-accounts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: userId,
          accountName: username || `user_${userId}`,
          businessName: "Business name",
          bio: "Business information",
          accountType: "business"
        })
      });
      
      if (!response.ok) {
        throw new Error("Failed to create Instagram account");
      }
      
      const data = await response.json();
      
      if (data.success && data.account) {
        // Update user data with new Instagram account data
        setUserData((prevState: any) => ({
          ...prevState,
          instagramAccountId: data.account.id,
          instagramAccount: data.account
        }));
        
        toast({
          title: "Ready to Create",
          description: "Your Instagram account is connected. You're all set to share your authentic voice!"
        });
      }
    } catch (error) {
      console.error("Error creating Instagram account:", error);
      toast({
        title: "Error",
        description: "Failed to create an Instagram account. Please try again later.",
        variant: "destructive"
      });
    }
  };

  // Function to connect Instagram account
  const connectInstagram = async () => {
    if (userData?.id) {
      if (userData.instagramAccountId) {
        toast({
          title: "You're All Set",
          description: "Your Instagram account is already connected. Ready to share your creative vision!"
        });
      } else {
        await createInstagramAccount(userData.id, userData.username);
      }
    } else {
      toast({
        title: "Error",
        description: "Unable to connect Instagram account. User ID not found.",
        variant: "destructive"
      });
    }
  };

  // Function to handle account deletion
  const handleDeleteAccount = async () => {
    if (confirm("Are you sure you want to delete your account? This action cannot be undone.")) {
      try {
        // Get the user ID from userData
        const userId = userData?.id;
        
        if (!userId) {
          throw new Error("User ID not found");
        }
        
        // Call the API to delete the user account
        const response = await fetch(`/api/users/${userId}`, {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
          }
        });
        
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Failed to delete account");
        }
        
        // Clear all user data from session storage
        sessionStorage.removeItem("userInfo");
        sessionStorage.removeItem("accountInfo");
        sessionStorage.removeItem("uploadedImages");
        
        toast({
          title: "Account Deleted",
          description: "Your account has been permanently deleted from our system",
        });
        
        // Redirect to home
        setLocation("/");
      } catch (error) {
        console.error("Error deleting account:", error);
        toast({
          title: "Error",
          description: error instanceof Error ? error.message : "Failed to delete your account. Please try again.",
          variant: "destructive"
        });
      }
    }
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
    <div className="container max-w-3xl mx-auto px-4 py-8 relative">
      {/* Logo in the top left */}
      <Link href="/post-preview">
        <div className="absolute left-6 top-6 text-xl font-semibold flex items-center cursor-pointer">
          <div className="bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
            Auto Post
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
            {userData.username || t('defaultUsername')}
          </CardTitle>
        </CardHeader>
        
        <CardContent className="space-y-4">
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="flex justify-between mb-3">
              <h3 className="text-sm font-medium text-gray-500">{t('accountInfo.title')}</h3>
            </div>
            
            <div className="space-y-3">
              {userData.email && (
                <div className="flex items-start">
                  <div className="flex-shrink-0 mt-1">
                    <FiMail className="h-5 w-5 text-gray-400" />
                  </div>
                  <div className="ml-3">
                    <p className="text-sm font-medium text-gray-700">{t('accountInfo.email')}</p>
                    <p className="text-sm text-gray-500">{userData.email}</p>
                  </div>
                </div>
              )}
              
              <div className="flex items-start justify-between">
                <div className="flex items-start">
                  <div className="flex-shrink-0 mt-1">
                    <FiInstagram className="h-5 w-5 text-gray-400" />
                  </div>
                  <div className="ml-3">
                    <p className="text-sm font-medium text-gray-700">{t('accountInfo.instagram')}</p>
                    <p className="text-sm text-gray-500">
                      {userData.instagramAccountId ? t('accountInfo.connected') : t('accountInfo.notConnected')}
                    </p>
                  </div>
                </div>
                
                {/* Connect to Instagram button */}
                <Button 
                  variant="outline"
                  size="sm"
                  className="text-xs h-7 border-pink-200 text-pink-600 hover:bg-pink-50"
                  onClick={connectInstagram}
                >
                  <FiLink className="h-3 w-3 mr-1" />
                  {t('buttons.connect')}
                </Button>
              </div>
              
              {/* Account Info Section (combines both additional info and Instagram details) */}
              <div className="mt-4 border-t pt-3">
                <p className="text-sm font-medium text-gray-700 mb-1">{t('accountInfo.details')}</p>
                <div className="bg-gray-100 p-2 rounded text-xs">
                  {/* Dynamically created account fields */}
                  
                  {/* Instagram Account Details */}
                  {userData.instagramAccount && (
                    <div className="mb-4 p-2 bg-white rounded-md border border-gray-200">
                      <h4 className="text-xs font-medium text-gray-700 mb-2">Instagram Account Details</h4>
                      
                      <div className="mb-1">
                        <span className="font-medium">Account Name: </span>
                        <span>{userData.instagramAccount.accountName}</span>
                      </div>
                      
                      <div className="mb-1 flex justify-between items-center">
                        <div>
                          <span className="font-medium">Business Name: </span>
                          {editingField === "businessName" ? (
                            <Input
                              value={editValue}
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEditValue(e.target.value)}
                              className="text-xs h-6 py-0 mt-1 w-full"
                              autoFocus
                            />
                          ) : (
                            <span>{userData.instagramAccount.businessName || "Business name"}</span>
                          )}
                        </div>
                        {editingField === "businessName" ? (
                          <div className="flex gap-1">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="h-5 w-5 p-0"
                              onClick={cancelEditing}
                            >
                              <FiX className="h-3 w-3" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="h-5 w-5 p-0 text-green-500"
                              onClick={() => saveInstagramField("businessName")}
                            >
                              <FiCheck className="h-3 w-3" />
                            </Button>
                          </div>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-5 w-5 p-0 ml-1 text-gray-400 hover:text-gray-600"
                            onClick={() => startEditing("businessName", userData.instagramAccount.businessName || "Business name")}
                          >
                            <FiEdit className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                      
                      <div className="mb-1 flex justify-between items-center">
                        <div>
                          <span className="font-medium">Bio/Information: </span>
                          {editingField === "bio" ? (
                            <Textarea
                              value={editValue}
                              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setEditValue(e.target.value)}
                              className="text-xs min-h-[60px] mt-1 w-full"
                              autoFocus
                            />
                          ) : (
                            <span>{userData.instagramAccount.bio || "Business information"}</span>
                          )}
                        </div>
                        {editingField === "bio" ? (
                          <div className="flex gap-1">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="h-5 w-5 p-0"
                              onClick={cancelEditing}
                            >
                              <FiX className="h-3 w-3" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="h-5 w-5 p-0 text-green-500"
                              onClick={() => saveInstagramField("bio")}
                            >
                              <FiCheck className="h-3 w-3" />
                            </Button>
                          </div>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-5 w-5 p-0 ml-1 text-gray-400 hover:text-gray-600"
                            onClick={() => startEditing("bio", userData.instagramAccount.bio || "Business information")}
                          >
                            <FiEdit className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    </div>
                  )}
                  
                  {/* Additional fields from sessionStorage */}
                  {sessionStorage.getItem("accountInfo") && 
                    Object.entries(JSON.parse(sessionStorage.getItem("accountInfo") || "{}")).map(([key, value]) => (
                      <div key={key} className="mb-1 flex justify-between items-center">
                        {editingField === key ? (
                          <div className="flex-1 pr-2">
                            <div className="flex items-center gap-1 mb-1">
                              <span className="font-medium">{t(`fields.${key}`)}: </span>
                              <Input
                                value={editValue}
                                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEditValue(e.target.value)}
                                className="text-xs h-6 py-0 ml-1 flex-1"
                                autoFocus
                              />
                            </div>
                            <div className="flex justify-end gap-1">
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="h-5 w-5 p-0"
                                onClick={cancelEditing}
                              >
                                <FiX className="h-3 w-3" />
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="h-5 w-5 p-0 text-green-500"
                                onClick={saveField}
                              >
                                <FiCheck className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div>
                              <span className="font-medium">{t(`fields.${key}`)}: </span>
                              <span>{String(value)}</span>
                            </div>
                            {(key === "username" || key === "bio") && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-5 w-5 p-0 ml-1 text-gray-400 hover:text-gray-600"
                                onClick={() => startEditing(key, String(value))}
                              >
                                <FiEdit className="h-3 w-3" />
                              </Button>
                            )}
                          </>
                        )}
                      </div>
                    ))
                  }
                </div>
              </div>
            </div>
          </div>
          
          <div className="flex justify-end pt-4">
            <div className="flex gap-4">
              {/* Logout as a small subtle button */}
              <Button 
                variant="ghost" 
                size="sm"
                className="text-gray-500 hover:text-gray-700 text-xs h-6 px-2"
                onClick={handleLogout}
              >
                <FiLogOut className="h-3 w-3 mr-1" />
                <span>{t('buttons.logout')}</span>
              </Button>
              
              {/* Delete account button - very subtle */}
              <Button 
                variant="ghost" 
                size="sm"
                className="text-gray-400 hover:text-red-500 text-xs h-6 px-2"
                onClick={handleDeleteAccount}
              >
                <FiTrash2 className="h-3 w-3 mr-1" />
                <span>{t('buttons.deleteAccount')}</span>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
      <FloatingButton />
    </div>
  );
}
