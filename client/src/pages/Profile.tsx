import { useState, useEffect } from "react";
import { useLocation, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { FiMail, FiLogOut, FiX, FiInstagram, FiTrash2, FiEdit, FiCheck, FiLink } from "react-icons/fi";
import { useTranslation } from "react-i18next";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/context/AuthContext";

export default function Profile() {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  const { t } = useTranslation('profile');
  const { user, logout, isLoading: isAuthLoading, refetchUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [editingField, setEditingField] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");

  useEffect(() => {
    if (!isAuthLoading) {
       if (!user) {
           console.log("Profile: Auth context loaded, no user found, redirecting.");
           setLocation("/auth?returnUrl=/profile");
       } else {
           setLoading(false);
       }
    } else {
        setLoading(true);
    }

  }, [user, isAuthLoading, setLocation]);

  const startEditing = (field: string, initialValue: string) => {
    setEditingField(field);
    setEditValue(initialValue);
  };

  const saveField = async () => {
    if (editingField && editValue.trim()) {
      const accountInfo = JSON.parse(sessionStorage.getItem("accountInfo") || "{}");
      
      accountInfo[editingField] = editValue;
      
      sessionStorage.setItem("accountInfo", JSON.stringify(accountInfo));
      
      if (editingField === "username") {
        console.warn("Username update requires backend API call - not implemented yet.");
        await refetchUser();
      }
      
      toast({
        title: "Profile Enhanced",
        description: `Your ${editingField} has been updated. Your creative voice matters!`,
      });
      
      setEditingField(null);
      setEditValue("");
    } else {
      setEditingField(null);
    }
  };
  
  const saveInstagramField = async (field: string) => {
    if (editValue.trim() && user?.instagramAccount) {
      try {
        const updateData: any = {};
        updateData[field] = editValue;
        
        const response = await apiRequest<{success: boolean, account?: any, error?: string}>(
            "PUT", 
            `/api/instagram-accounts/${user.instagramAccount.id}`,
            updateData
        );
        
        if (response.success && response.account) {
          await refetchUser();
          toast({
            title: "Account Updated",
            description: `Your Instagram account ${field} has been updated successfully.`,
          });
        } else {
            throw new Error(response.error || "Failed to update Instagram account");
        }
      } catch (error) {
          console.error("Error updating Instagram account:", error);
          toast({
            title: "Error",
            description: "Failed to update Instagram account. Please try again later.",
            variant: "destructive"
          });
      }
      setEditingField(null);
      setEditValue("");
    } else {
      setEditingField(null);
    }
  };

  const cancelEditing = () => {
    setEditingField(null);
    setEditValue("");
  };

  const createInstagramAccount = async () => {
    if (!user) return;
    try {
      const response = await apiRequest<{success: boolean, account?: any, error?: string}>(
          "POST", 
          "/api/instagram-accounts", 
          {
            userId: user.id,
            accountName: user.username || `user_${user.id}`,
            businessName: "Business name",
            bio: "Business information",
            accountType: "business"
          }
      );
      
      if (response.success && response.account) {
        await refetchUser();
        toast({
          title: "Ready to Create",
          description: "Your Instagram account is connected. You're all set to share your authentic voice!"
        });
      } else {
          throw new Error(response.error || "Failed to create Instagram account");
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

  const connectInstagram = async () => {
    if (user) {
      if (user.instagramAccountId) {
        toast({
          title: "You're All Set",
          description: "Your Instagram account is already connected. Ready to share your creative vision!"
        });
      } else {
        await createInstagramAccount();
      }
    } else {
        toast({
          title: "Error",
          description: "Unable to connect Instagram account. User ID not found.",
          variant: "destructive"
        });
    }
  };

  const handleDeleteAccount = async () => {
    if (!user) return;
    if (confirm("Are you sure you want to delete your account? This action cannot be undone.")) {
      try {
        const response = await apiRequest<{success: boolean, message?: string, error?: string}>(
            "DELETE", 
            `/api/users/${user.id}`
        );
        
        if (response.success) {
           toast({
             title: "Account Deleted",
             description: "Your account has been permanently deleted from our system",
           });
           logout();
           setLocation("/");
        } else {
            throw new Error(response.error || "Failed to delete account");
        }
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

  if (isAuthLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-6 h-6 border-2 border-gray-300 border-t-black rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <p>Could not load profile information. Please try logging in again.</p>
        <Button onClick={() => setLocation('/auth')} className="mt-4">Go to Login</Button>
      </div>
    );
  }

  return (
    <div className="container max-w-3xl mx-auto px-4 py-8 relative">
      <Link href="/">
        <div className="absolute left-6 top-6 text-xl font-semibold flex items-center cursor-pointer">
          <div className="bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
            Auto Post
          </div>
        </div>
      </Link>
      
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
              {user.profilePicture ? (
                <img 
                  src={user.profilePicture} 
                  alt={user.username} 
                  className="w-18 h-18 rounded-full object-cover"
                />
              ) : (
                <span className="text-3xl font-bold text-white">
                  {user.username ? user.username.charAt(0).toUpperCase() : "U"}
                </span>
              )}
            </div>
          </div>
          <CardTitle className="text-2xl font-bold mb-2">
            {user.username || t('defaultUsername')}
          </CardTitle>
        </CardHeader>
        
        <CardContent className="space-y-4">
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="flex justify-between mb-3">
              <h3 className="text-sm font-medium text-gray-500">{t('accountInfo.title')}</h3>
            </div>
            
            <div className="space-y-3">
              {user.email && (
                <div className="flex items-start">
                  <div className="flex-shrink-0 mt-1">
                    <FiMail className="h-5 w-5 text-gray-400" />
                  </div>
                  <div className="ml-3">
                    <p className="text-sm font-medium text-gray-700">{t('accountInfo.email')}</p>
                    <p className="text-sm text-gray-500">{user.email}</p>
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
                      {user.instagramAccountId ? t('accountInfo.connected') : t('accountInfo.notConnected')}
                    </p>
                  </div>
                </div>
                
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
              
              <div className="mt-4 border-t pt-3">
                <p className="text-sm font-medium text-gray-700 mb-1">{t('accountInfo.details')}</p>
                <div className="bg-gray-100 p-2 rounded text-xs">
                  {user.instagramAccount && (
                    <div className="mb-4 p-2 bg-white rounded-md border border-gray-200">
                      <h4 className="text-xs font-medium text-gray-700 mb-2">Instagram Account Details</h4>
                      
                      <div className="mb-1">
                        <span className="font-medium">Account Name: </span>
                        <span>{user.instagramAccount.accountName}</span>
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
                            <span>{user.instagramAccount.businessName || "Business name"}</span>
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
                            onClick={() => startEditing("businessName", user.instagramAccount.businessName || "Business name")}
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
                            <span>{user.instagramAccount.bio || "Business information"}</span>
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
                            onClick={() => startEditing("bio", user.instagramAccount.bio || "Business information")}
                          >
                            <FiEdit className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    </div>
                  )}
                  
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
              <Button 
                variant="ghost" 
                size="sm"
                className="text-gray-500 hover:text-gray-700 text-xs h-6 px-2"
                onClick={logout}
              >
                <FiLogOut className="h-3 w-3 mr-1" />
                <span>{t('buttons.logout')}</span>
              </Button>
              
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
    </div>
  );
}
