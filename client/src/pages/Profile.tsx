import { useState, useEffect } from "react";
import { useLocation, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  FiUser,
  FiMail,
  FiLogOut,
  FiX,
  FiInstagram,
  FiTrash2,
  FiEdit,
  FiCheck,
  FiLink,
} from "react-icons/fi";
import { auth } from "../pages/Firebase";
import { signOut } from "firebase/auth";
import { useTranslation } from "react-i18next";
import { FloatingButton } from "@/components/ui/floating-button";

export default function Profile() {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  const { t } = useTranslation("profile");
  const [userData, setUserData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [editingField, setEditingField] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");

  useEffect(() => {
    const fetchUserData = async (userInfo:string) => {
      const parsedUserInfo = JSON.parse(userInfo);
      try {
        const response = await fetch(`/api/instagram-accounts/${parsedUserInfo.id}`);
        if (!response.ok) throw new Error("Failed to fetch instagram account");
        const instagramAccountData = await response.json();
        if (instagramAccountData.success) setUserData({...parsedUserInfo, ...instagramAccountData.accounts[0]});
        else throw new Error(instagramAccountData.error);
      } catch (err) {
        console.error("Error - fetchUserData:", err);
      }
    }

    const getIdToken = async (codeParam:string) => {
      try {
        const response = await fetch(`/api/instagram-token?code=${codeParam}`);
        if (!response.ok) throw new Error(`Failed getIdToken: ${response.status}`);
        const result = await response.json();
        if(!result.success) throw new Error(`Failed getIdToken: ${result.error}`);
        return result;
      } catch(err) {
        console.log(`Error - getIdToken: ${err}`);
      }
    }

    const getUserProfile = async (accessToken:string, userId:string) => {
      try {
        const response = await fetch(`/api/instagram-profile?access_token=${accessToken}&user_id=${userId}`);
        if (!response.ok) throw new Error(`Failed getUserProfile: ${response.status}`);
        const result = await response.json();
        if(!result.success) throw new Error(`Failed getUserProfile: ${result.error}`);
        return result.data;
      } catch(err) {
        console.log(`Error - getUserProfile: ${err}`);
      }
    }

    const insertAccount = async (accountData:string) => {
      try {
        const response = await fetch("/api/instagram-accounts",{
          method: "POST",
          headers: {"Content-Type": "application/json"},
          body: accountData,
        });
        if(!response.ok) throw new Error(`Failed insertAccount: ${response.status}`);
        const result = await response.json();
        if(!result.success) throw new Error(`Failed insertAccount: ${result.error}`);
        return result.account[0];
      } catch(err) {
        console.log(`Error - insertAccount: ${err}`);
      }
    }
    
    const decideCondition = async () => {
      const codeParam = new URLSearchParams(window.location.search).get('code');
      let userInfo: string | null;
      if(codeParam) {
        sessionStorage.setItem("userInfo", localStorage.getItem("userInfo")!);
        localStorage.removeItem("userInfo");
        userInfo = sessionStorage.getItem("userInfo");
        const {userId, longToken} = await getIdToken(codeParam);
        const {username,name,biography,profile_picture_url} = await getUserProfile(longToken, userId);
        const accountData = JSON.stringify({
            userId: JSON.parse(userInfo!).id,
            instagramName: name,
            instagramIdName: username,
            instagramIdCode: userId,
            bio: biography,
            profilePicture: profile_picture_url,
            accessToken: longToken,
          });
        const result = await insertAccount(accountData);
        console.log(`Success - insertAccount: ${JSON.stringify(result)}`);
        setUserData({...JSON.parse(userInfo!), ...result});
      } else {
        userInfo = sessionStorage.getItem("userInfo");
        if (!userInfo) {
          console.log("Error - Not logged in, redirecting to login");
          setLocation("/auth?returnUrl=/profile");
        } else {
          fetchUserData(userInfo);
        }
      }
      setLoading(false);
    };
    
      decideCondition();
  }, []);

  const handleLogout = () => {
    if (auth) {
      signOut(auth)
        .then(() => {
          console.log("Logout successful");
          sessionStorage.removeItem("userInfo");
          sessionStorage.removeItem("accountInfo");
          sessionStorage.removeItem("uploadedImages");

          toast({
            title: t("toast.logout.title"),
            description: t("toast.logout.description"),
          });

          setLocation("/");
        })
        .catch((error: any) => {
          console.error("Logout failed:", error);
          toast({
            title: t("toast.logoutError.title"),
            description: t("toast.logoutError.description"),
            variant: "destructive",
          });
        });
    } else {
      sessionStorage.removeItem("userInfo");
      sessionStorage.removeItem("accountInfo");
      sessionStorage.removeItem("uploadedImages");

      toast({
        title: t("toast.logout.title"),
        description: t("toast.logout.description"),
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
      const accountInfo = JSON.parse(
        sessionStorage.getItem("accountInfo") || "{}",
      );

      // Update the field
      accountInfo[editingField] = editValue;

      // Save back to session storage
      sessionStorage.setItem("accountInfo", JSON.stringify(accountInfo));

      // If username was updated, also update in user data
      if (editingField === "username") {
        const updatedUserData = { ...userData, username: editValue };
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
        const response = await fetch(
          `/api/instagram-accounts/${userData.instagramAccount.id}`,
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(updateData),
          },
        );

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
              [field]: editValue,
            },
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
          description:
            "Failed to update Instagram account. Please try again later.",
          variant: "destructive",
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

  // Function to connect Instagram account
  const connectInstagram = async () => {
    localStorage.setItem("userInfo", sessionStorage.getItem("userInfo")!);
    const oauthUrl =`${import.meta.env.VITE_INSTAGRAM_AUTH_URL}
    ?enable_fb_login=0
    &force_authentication=1
    &client_id=${import.meta.env.VITE_INSTAGRAM_CLIENT_ID}
    &redirect_uri=${import.meta.env.VITE_INSTAGRAM_REDIRECT_URI}
    &response_type=code
    &scope=${import.meta.env.VITE_INSTAGRAM_SCOPE}`;
    window.location.href = oauthUrl.replaceAll(" ", "");
  };

  // Function to handle account deletion
  const handleDeleteAccount = async () => {
    if (
      confirm(
        "Are you sure you want to delete your account? This action cannot be undone.",
      )
    ) {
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
          },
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
          description:
            "Your account has been permanently deleted from our system",
        });

        // Redirect to home
        setLocation("/");
      } catch (error) {
        console.error("Error deleting account:", error);
        toast({
          title: "Error",
          description:
            error instanceof Error
              ? error.message
              : "Failed to delete your account. Please try again.",
          variant: "destructive",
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
                <FiUser className="h-12 w-12 text-white" />
                // <span className="text-3xl font-bold text-white">
                //   {userData.username ? userData.username.charAt(0).toUpperCase() : "U"}
                // </span>
              )}
            </div>
          </div>
          <CardTitle className="text-2xl font-bold mb-2">
            {userData.username || userData.email}
            {/* {userData.username || t('defaultUsername')} */}
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="flex justify-between mb-3">
              <h3 className="text-sm font-medium text-gray-500">
                {t("accountInfo.title")}
              </h3>
            </div>

            <div className="space-y-3">
              {userData.email && (
                <div className="flex items-start">
                  <div className="flex-shrink-0 mt-1">
                    <FiMail className="h-5 w-5 text-gray-400" />
                  </div>
                  <div className="ml-3">
                    <p className="text-sm font-medium text-gray-700">
                      {t("accountInfo.email")}
                    </p>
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
                    <p className="text-sm font-medium text-gray-700">
                      {t("accountInfo.instagram")}
                    </p>
                    <p className="text-sm text-gray-500">
                      {userData.instagram_connected_at
                        ? t("accountInfo.connected")
                        : t("accountInfo.notConnected")}
                    </p>
                  </div>
                </div>

                {/* Connect to Instagram button */}
                {!userData.instagram_connected_at && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs h-7 border-pink-200 text-pink-600 hover:bg-pink-50"
                    onClick={connectInstagram}
                  >
                    <FiLink className="h-3 w-3 mr-1" />
                    {t("buttons.connect")}
                  </Button>
                )}
              </div>

              {/* Account Info Section (combines both additional info and Instagram details) */}
              <div className="mt-4 border-t pt-3">
                <p className="text-sm font-medium text-gray-700 mb-1">
                  {t("accountInfo.details")}
                </p>
                <div className="bg-gray-100 p-2 rounded text-xs">
                  {/* Dynamically created account fields */}

                  {/* Instagram Account Details */}
                  {userData.connected_at && (
                    <div className="mb-4 p-2 bg-white rounded-md border border-gray-200">
                      <h4 className="text-xs font-medium text-gray-700 mb-2">
                        Instagram Account Details
                      </h4>

                      <div className="mb-1">
                        <span className="font-medium">User Name: </span>
                        <span>{userData.instagram_name}</span>
                      </div>

                      <div className="mb-1 flex justify-between items-center">
                        <div>
                          <span className="font-medium">Instagram ID: </span>
                          {editingField === "businessName" ? (
                            <Input
                              value={editValue}
                              onChange={(
                                e: React.ChangeEvent<HTMLInputElement>,
                              ) => setEditValue(e.target.value)}
                              className="text-xs h-6 py-0 mt-1 w-full"
                              autoFocus
                            />
                          ) : (
                            <span>
                              {userData.instagram_id_name || "Business name"}
                            </span>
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
                            onClick={() =>
                              startEditing(
                                "businessName",
                                userData.instagramAccount.businessName ||
                                  "Business name",
                              )
                            }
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
                              onChange={(
                                e: React.ChangeEvent<HTMLTextAreaElement>,
                              ) => setEditValue(e.target.value)}
                              className="text-xs min-h-[60px] mt-1 w-full"
                              autoFocus
                            />
                          ) : (
                            <span>
                              {userData.instagramAccount.bio ||
                                "Business information"}
                            </span>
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
                            onClick={() =>
                              startEditing(
                                "bio",
                                userData.instagramAccount.bio ||
                                  "Business information",
                              )
                            }
                          >
                            <FiEdit className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    </div>
                  )}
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
                <span>{t("buttons.logout")}</span>
              </Button>

              {/* Delete account button - very subtle */}
              <Button
                variant="ghost"
                size="sm"
                className="text-gray-400 hover:text-red-500 text-xs h-6 px-2"
                onClick={handleDeleteAccount}
              >
                <FiTrash2 className="h-3 w-3 mr-1" />
                <span>{t("buttons.deleteAccount")}</span>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
      <FloatingButton />
    </div>
  );
}
