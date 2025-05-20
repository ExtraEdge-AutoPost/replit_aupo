import { useState, useEffect, useRef } from "react";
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
  const popupRef = useRef<Window | null>(null);

  useEffect(() => {
    const fetchUserData = async () => {
      const userInfoString = sessionStorage.getItem("userInfo");
      if (!userInfoString) {
        setLocation(`/auth?returnUrl=${"/profile"}`);
      } else {
        const parsedUserInfo = JSON.parse(userInfoString);
        const accountResponse = await fetch(`/api/instagram-accounts/${parsedUserInfo.id}`);
        const accountResult = await accountResponse.json();
        setUserData({ ...parsedUserInfo, ...accountResult.accounts[0] });
      }
      setLoading(false);
    }
    fetchUserData();
  }, [setLocation]);

  useEffect(() => {
    if (!userData) {
      console.log("noUserData");
      return;
    }
    console.log("yes userData");
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;

      const { type, payload } = event.data;
      const messageData = { type: "DATA", payload: { userId: userData.id } };

      const windowOrigin = window.location.origin;
      if (type === "READY")
        popupRef.current?.postMessage(messageData, windowOrigin);
      if (type === "RESULT") {
        const resultData = payload.data;
        setUserData((prevState: any) => ({ ...prevState, ...resultData }));
      }
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [userData]);

  const handleOpenWin = () => {
    popupRef.current = window.open(
      "/connect-meta",
      "PopupWindow",
      "width=800,height=600",
    );
    if (popupRef.current) popupRef.current.focus();
  };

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
      // This function seems to be for non-Instagram fields, like the app's own username
      // It should not interact with instagramAccount
      const currentUserInfo = JSON.parse(
        sessionStorage.getItem("userInfo") || "{}",
      );

      // Update the field in the current user info
      const updatedUserInfo = { ...currentUserInfo, [editingField]: editValue };

      setUserData((prevUserData: any) => ({
        ...prevUserData,
        [editingField]: editValue, // Update top-level field in userData state
      }));
      sessionStorage.setItem("userInfo", JSON.stringify(updatedUserInfo));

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
    if (
      editValue.trim() &&
      userData &&
      userData.instagramAccount &&
      userData.instagramAccount.id
    ) {
      try {
        // Prepare update data
        const updateData: any = {};

        // Map client-side field names to server-side field names
        const fieldMapping: Record<string, string> = {
          instagramIdName: "businessName", // Map instagramIdName to businessName
          instagramName: "accountName", // Map instagramName to accountName
          bio: "bio", // bio stays the same
        };

        // Use the mapped field name or fallback to original field
        const serverField = fieldMapping[field] || field;
        updateData[serverField] = editValue;

        console.log(
          `Updating field ${field} as ${serverField} with value: ${editValue}`,
        );

        // Make API call to update the Instagram account
        const response = await fetch(
          `/api/instagram-accounts/${userData.instagramAccount.id}`, // Use the ID of the Instagram account record
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(updateData),
          },
        );

        if (!response.ok) {
          const errorData = await response.json();
          console.error("Error - saveInstagramField - API error:", errorData);
          throw new Error(
            errorData.error || "Failed to update Instagram account",
          );
        }

        const data = await response.json();

        if (data.success && data.account) {
          // Update user data with new Instagram account data
          setUserData((prevState: any) => ({
            ...prevState,
            instagramAccount: {
              ...prevState.instagramAccount,
              [field]: editValue, // Update the specific field in the nested object
            },
            // If the updated field also has a top-level equivalent that needs sync, update it too.
            // e.g. if 'instagramName' is updated, and we also have userData.instagram_name
            ...(field === "instagramName" && { instagram_name: editValue }),
            ...(field === "profilePicture" && { profilePicture: editValue }),
          }));

          toast({
            title: "Account Updated",
            description: `Your Instagram account ${field} has been updated successfully.`,
          });
        } else {
          console.error(
            "Error - saveInstagramField - API success false or no account:",
            data,
          );
          throw new Error(
            data.error || "API indicated success but returned no account data.",
          );
        }
      } catch (error) {
        console.error("Error updating Instagram account:", error);
        toast({
          title: "Error",
          description:
            error instanceof Error && error.message
              ? error.message
              : "Failed to update Instagram account. Please try again later.",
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

  console.log("userData: ", userData);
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
            {userData.profilePicture ? (
              <div className="w-20 h-20 bg-white border-2 border-black-10 rounded-full flex items-center justify-center">
                <img
                  src={userData.profilePicture}
                  alt={userData.username}
                  className="w-18 h-18 rounded-full object-contain"
                />
              </div>
            ) : (
              <div className="w-20 h-20 bg-gradient-to-r from-pink-500 to-purple-500 rounded-full flex items-center justify-center">
                <FiUser className="h-12 w-12 text-white" />
              </div>
            )}
          </div>
          <CardTitle className="text-2xl font-bold mb-2">
            {userData.connectedAt ? userData.accountName : userData.username}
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
                      {userData.tokenRefresh
                        ? t("accountInfo.connected")
                        : t("accountInfo.notConnected")}
                    </p>
                  </div>
                </div>

                {/* Connect to Instagram button */}
                {!userData.tokenRefresh && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs h-7 border-pink-200 text-pink-600 hover:bg-pink-50"
                    onClick={handleOpenWin}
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
                  {userData.connectedAt ? (
                    <div className="mb-4 p-2 bg-white rounded-md border border-gray-200">
                      <h4 className="text-xs font-medium text-gray-700 mb-2">
                        Instagram Account Settings
                      </h4>

                      <div className="mb-1">
                        <span className="font-medium">
                          Instagram User Name (from IG):{" "}
                        </span>
                        <span>{userData.accountName}</span>
                      </div>

                      {/* Instagram ID / Business Name from Setup */}
                      <div className="mb-1 flex justify-between items-center">
                        <div>
                          <span className="font-medium">
                            Display Name/ID (Your Business Name):{" "}
                          </span>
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
                              {userData.businessName ||
                                (userData.connectedAt
                                  ? t(
                                      "accountInfo.businessName.notSetByInstagram",
                                      "Not set by Instagram",
                                    )
                                  : t(
                                      "accountInfo.businessName.setYours",
                                      "Set your business name",
                                    ))}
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
                                userData.businessName || "",
                              )
                            }
                          >
                            <FiEdit className="h-3 w-3" />
                          </Button>
                        )}
                      </div>

                      {/* Bio/Information from Setup */}
                      <div className="mb-1 flex justify-between items-center">
                        <div>
                          <span className="font-medium">
                            Bio/Summary (For your posts):{" "}
                          </span>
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
                            <span
                              style={{
                                display: "block",
                                whiteSpace: "pre-wrap",
                              }}
                            >
                              {userData.bio}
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
                              startEditing("bio", userData.bio || "")
                            }
                          >
                            <FiEdit className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="mb-4 p-2 bg-white rounded-md border border-gray-200">
                      <h4 className="text-xs font-medium text-gray-700 mb-2">
                        인스타그램 계정이 연결 되어있지 않습니다.
                      </h4>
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
