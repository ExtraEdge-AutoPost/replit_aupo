import { useState, useEffect, useCallback } from "react";
import { useLocation, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import {
  FiEdit,
  FiX,
  FiUser,
  FiPlus,
  FiImage,
  FiPenTool,
  FiSave,
  FiCopy,
  FiChevronDown,
  FiCalendar,
  FiGrid,
} from "react-icons/fi";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useMutation } from "@tanstack/react-query";
import { FloatingButton } from "@/components/ui/floating-button";
import { useZustandStore } from "@/lib/zustandStore";
import UserPost from "@/components/UserPost";
import { PostCalendarView } from "@/components/PostCalendarView";
import { v4 as uuidv4 } from 'uuid';
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "@/components/ui/collapsible";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface ImageData {
  imageName: string;
  // imageBase64: {base64:string, mimeType:string} | null;
  url: string;
  postId?: number | null; // The post ID from the server for draft posts
  headline?: string | null; // Headline from server for draft posts
  caption?: string | null; // Caption from server for draft posts
  hashtags?: string | null; // Hashtags from server for draft posts
  scheduledFor?: Date | undefined; // Scheduled date from server
  isVideo?: boolean; // Whether the file is a video
  type?: "image" | "video"; // Type of media
}

interface TrendingResponse {
  success: boolean;
  keywords: string[];
}

interface RelationKeywordsResponse {
  success: boolean;
  accounts: any[];
}

interface SharedPromptResponse {
  success: boolean;
  prompt: {
    id: number;
    promptText: string;
    lastUpdatedBy: number | null;
    updatedAt: string;
    createdAt: string;
  } | null;
}

export default function PostPreview() {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  const { t } = useTranslation("postPreview");
  const { userImages, userAccountName, userBusinessName, userBio } =
    useZustandStore();
  const [loading, setLoading] = useState(true); //로딩
  const [images, setImages] = useState<ImageData[]>([]); //사진 이미지
  const [accountName, setAccountName] = useState<string>(""); //인스타계정
  const [accountBio, setAccountBio] = useState<string>("");
  const [businessName, setBusinessName] = useState<string>("");
  const [instagramAccountId, setInstagramAccountId] = useState<number | null>(
    null,
  );
  const [linkedInstagram, setLinkedInstagram] = useState<boolean>(false);
  const [userInfo, setUserInfo] = useState<any>(null); //사용자 정보
  const [publishingAll, setPublishingAll] = useState(false); //퍼블리싱
  const [publishingIndices, setPublishingIndices] = useState<number[]>([]);
  const [sharedPrompt, setSharedPrompt] = useState<string>(""); //공유 프롬프트
  const [showSharedPrompt, setShowSharedPrompt] = useState<number>(0);
  const [isEditingPrompt, setIsEditingPrompt] = useState(false);
  const [customPrompt, setCustomPrompt] = useState<string>(""); // 사용자 프롬프트
  const [isEditingCustomPrompt, setIsEditingCustomPrompt] = useState(false);
  const [trendingKeywords, setTrendingKeywords] = useState<string[]>([]); // 트렌드 키워드
  const [relationKeywords, setRelationKeywords] = useState<string[]>([]); // 연관 키워드
  const [directPromptEnabled, setDirectPromptEnabled] = useState<boolean>(false); // 프롬프트 직접 적용하기 토글
  const [textOverlayEnabled, setTextOverlayEnabled] = useState<boolean>(false); // 사진 위 글 올리기 토글
  const [textOverlaySettings, setTextOverlaySettings] = useState({
    font: 'Arial',
    fontSize: '16',
    fontColor: '#000000',
    backgroundColor: '#FFFFFF',
    location: 'top'
  });
  const [commonSettingsClickCount, setCommonSettingsClickCount] = useState<number>(0); // 포스팅 공통 셋팅 클릭 카운터
  const [viewMode, setViewMode] = useState<"grid" | "calendar">("grid"); // 뷰 모드

  // Fetch trending keywords
  const {
    data: trendingData,
    isLoading: isLoadingTrends,
    error: trendsError,
  } = useQuery<TrendingResponse>({
    queryKey: ["trending-keywords"],
    queryFn: async () => {
      const response = await fetch("/api/trending-keywords");
      if (!response.ok) {
        throw new Error(t("error.fetchTrendingKeywords"));
      }
      return response.json();
    },
  });

  // Fetch shared prompt
  const {
    data: sharedPromptData,
    isLoading: isLoadingSharedPrompt,
    error: sharedPromptError,
    refetch: refetchSharedPrompt,
  } = useQuery<SharedPromptResponse>({
    queryKey: ["shared-prompt"],
    queryFn: async () => {
      const response = await fetch("/api/shared-prompt");
      if (!response.ok) {
        throw new Error(t("error.fetchSharedPrompt"));
      }
      return response.json();
    },
  });

  // Regererate relation keywords
  const createRelationKeywords = useCallback(async (userInfoData: any) => {
    try {
      const response = await fetch(`/api/ai/generate-account-keywords`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          accountName: userInfoData.accountName,
          accountBio: userInfoData.bio,
          businessName: userInfoData.businessName,
        }),
      });
      if (!response.ok) throw new Error(`${response.status}`);
      const result = await response.json();
      if (!result.success) throw new Error(`${result.error}`);

      const updateResponse = await fetch(
        `/api/instagram-accounts/${userInfoData.instagramId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            relationKeywords: result.keywords,
          }),
        },
      );
      if (!updateResponse.ok) throw new Error(`${updateResponse.status}`);
      const updateResult = await updateResponse.json();
      if (!updateResult.success) throw new Error(`${updateResult.error}`);
      console.log(
        `createRelationKeywords success : ${updateResult.relationKeywords}`,
      );
      const keywords = updateResult.account.relationKeywords
        .split(",")
        .map((keyword: string) => keyword.trim());
      setRelationKeywords(keywords);
    } catch (error) {
      console.error(`[createRelationKeywords Err] - ${error}`);
    }
  }, []);

  // trending data를 받아와서 trendingKeywords에 저장
  useEffect(() => {
    if (trendingData?.success) {
      setTrendingKeywords(trendingData.keywords);
    }
  }, [trendingData]);

  // Effect to update shared prompt state from query data
  useEffect(() => {
    if (sharedPromptData?.success && sharedPromptData.prompt) {
      setSharedPrompt(sharedPromptData.prompt.promptText);
    }
  }, [sharedPromptData]);

  // Fetch account data and draft posts from server
  useEffect(() => {
    // const imageToBase64 = async (
    //   image: string | File | Blob,
    // ): Promise<{ base64: string; mimeType: string } | null> => {
    //   try {
    //     let blob: Blob;
    //     if (typeof image === "string") {
    //       const response = await fetch(image);
    //       if (!response.ok)
    //         throw new Error(`response error - ${response.status}`);
    //       blob = await response.blob();
    //     } else {
    //       blob = image;
    //     }
    //     if (!blob) throw new Error("blob is null");

    //     return new Promise((resolve, reject) => {
    //       const reader = new FileReader();
    //       reader.readAsDataURL(blob);
    //       reader.onloadend = () => {
    //         const base64 = (reader.result as string).split(",")[1];
    //         resolve({ base64, mimeType: blob.type });
    //       };
    //       reader.onerror = reject;
    //     });
    //   } catch (error) {
    //     console.error(`[imageToBase64 Err] - ${error}`);
    //     return null; // Return null to satisfy the function return type promise
    //   }
    // };

    const fetchDraftPosts = async (userId: number) => {
      try {
        const draftResponse = await fetch(`/api/draft-posts/${userId}`);
        if (!draftResponse.ok)
          throw new Error(`draftResponse error - ${draftResponse.status}`);
        const data = await draftResponse.json();
        if (
          data.success &&
          Array.isArray(data.posts) &&
          data.posts.length > 0
        ) {
          const draftImages = await Promise.all(
            data.posts.map(async (post: any) => {
              const isVideo = /\.(mp4|mov|webm|avi|mkv)$/i.test(
                post.imageUrl || "",
              );
              return {
                url: post.imageUrl,
                imageName: post.imageUrl.split("/").pop() || "media.unknown",
                // imageBase64: await imageToBase64(post.imageUrl),
                postId: post.id,
                headline: post.headline,
                caption: post.caption,
                hashtags: post.hashtags,
                scheduledFor: post.scheduledFor
                  ? new Date(post.scheduledFor)
                  : undefined,
                isVideo: isVideo, // Set based on extension
                type: isVideo ? "video" : ("image" as "video" | "image"), // Set type
              };
            }),
          );
          setImages(draftImages);
        }
      } catch (error) {
        console.error(`[fetchDraftPosts Err] - ${error}`);
      }
      setLoading(false);
    };

    const fallbackToZustandStore = async () => {
      if (userImages) {
        const parsedImages: ImageData[] = await Promise.all(
          userImages.map(async (image: any) => {
            // Use Promise.all to handle array of promises
            const isVideo = /\.(mp4|mov|webm|avi|mkv)$/i.test(image.name || "");
            // const imageBase64Data = await imageToBase64(image);
            return {
              url: URL.createObjectURL(image),
              imageName: image.name || "media.unknown",
              // imageBase64: imageBase64Data, // Use base64 from result
              postId: null,
              headline: null,
              caption: null,
              hashtags: null,
              scheduledFor: undefined,
              isVideo: isVideo,
              type: isVideo ? "video" : "image",
            };
          }),
        );
        setImages(parsedImages);
        setLoading(false);
      } else {
        console.log("no userImages in zustandStore");
      }
    };

    const checkUserInfo = async () => {
      try {
        const userInfoString = sessionStorage.getItem("userInfo");
        if (userInfoString) {
          const parsedUserInfo = JSON.parse(userInfoString);
          const instaAccountResponse = await fetch(
            `/api/instagram-accounts/${parsedUserInfo.id}`,
          );
          if (!instaAccountResponse.ok)
            throw new Error(
              `instaAccountResponse error - ${instaAccountResponse.status}`,
            );
          const instaAccountResult = await instaAccountResponse.json();
          const userInfoData = {
            ...parsedUserInfo,
            ...instaAccountResult.accounts[0],
          };
          setUserInfo(userInfoData);
          setAccountName(userInfoData.accountName);
          setBusinessName(userInfoData.businessName);
          setAccountBio(userInfoData.bio ?? 'my business stories');
          setInstagramAccountId(userInfoData.instagramId);
          setCustomPrompt(userInfoData.customPrompt);
          userInfoData.tokenRefresh
            ? setLinkedInstagram(true)
            : setLinkedInstagram(false);
          if (
            !userInfoData.relationKeywords &&
            typeof createRelationKeywords === "function"
          ) {
            await createRelationKeywords(userInfoData);
          } else {
            setRelationKeywords(userInfoData.relationKeywords.split(","));
          }
          await fetchDraftPosts(userInfoData.id);
        } else {
          setAccountName(userAccountName);
          setBusinessName(userBusinessName);
          setAccountBio(userBio);
          fallbackToZustandStore();
        }
      } catch (error) {
        console.error(`[checkUserInfo Err] - ${error}`);
      }
    };

    checkUserInfo();
    return () => {
      if (!userInfo) {
        images.forEach((img) => URL.revokeObjectURL(img.url));
      }
    };
  }, []);

  // Function to save the shared prompt
  const handleSavePrompt = () => {
    if (!userInfo) {
      toast({
        title: t("sharedPrompt.loginRequired.title", "Login Required"),
        description: t(
          "sharedPrompt.loginRequired.description",
          "Please log in to save a shared prompt.",
        ),
        variant: "destructive",
      });
      return;
    }
    saveSharedPromptMutation.mutate(sharedPrompt);
  };

  // Save shared prompt mutation
  const saveSharedPromptMutation = useMutation({
    mutationFn: async (promptText: string) => {
      const response = await fetch("/api/shared-prompt", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          promptText,
          lastUpdatedBy: userInfo.id,
        }),
      });

      if (!response.ok) {
        throw new Error(t("error.saveSharedPrompt"));
      }

      return response.json();
    },
    onSuccess: () => {
      setIsEditingPrompt(false);
      refetchSharedPrompt();
      toast({
        title: t("sharedPrompt.saveSuccess.title", "Prompt Saved"),
        description: t(
          "sharedPrompt.saveSuccess.description",
          "Your prompt is now available to all users.",
        ),
      });
    },
    onError: (error) => {
      toast({
        title: t("sharedPrompt.saveError.title", "Save Failed"),
        description: t(
          "sharedPrompt.saveError.description",
          "Could not save the shared prompt.",
        ),
        variant: "destructive",
      });
      console.error("Error saving shared prompt:", error);
    },
  });

  // Helper function to render prompt text with variable highlighting
  const renderPromptWithVariables = (text: string) => {
    const parts = text.split(/(\%subject\%|\%summary\%|\%business\%)/g);
    return parts.map((part, index) => {
      if (part === "%subject%") {
        return (
          <span
            key={index}
            className="bg-blue-100 text-blue-800 px-1 py-0.5 rounded-sm font-medium mx-0.5"
          >
            {accountName || t("sharedPrompt.variable.subject", "Account Name")}
          </span>
        );
      } else if (part === "%summary%") {
        return (
          <span
            key={index}
            className="bg-green-100 text-green-800 px-1 py-0.5 rounded-sm font-medium mx-0.5"
          >
            {accountBio || t("sharedPrompt.variable.summary", "Bio/Summary")}
          </span>
        );
      } else if (part === "%business%") {
        return (
          <span
            key={index}
            className="bg-amber-100 text-amber-800 px-1 py-0.5 rounded-sm font-medium mx-0.5"
          >
            {businessName ||
              t("sharedPrompt.variable.business", "Business Name")}
          </span>
        );
      } else {
        return part; // Return plain text part
      }
    });
  };

  // Function to save the custom prompt
  const handleSaveCustomPrompt = () => {
    if (!instagramAccountId) {
      toast({
        title: t("customPrompt.error.title", "No Account Selected"),
        description: t(
          "customPrompt.error.description",
          "Please select an Instagram account first.",
        ),
        variant: "destructive",
      });
      return;
    }

    // Save to server using the account-prompt endpoint
    fetch(`/api/account-prompt/${instagramAccountId}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        customPrompt: customPrompt,
      }),
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to save account prompt");
        }
        return response.json();
      })
      .then((data) => {
        if (data.success) {
          setIsEditingCustomPrompt(false);
          toast({
            title: t("customPrompt.saveSuccess.title", "Account Prompt Saved"),
            description: t(
              "customPrompt.saveSuccess.description",
              "Your account-specific prompt has been saved.",
            ),
          });
        } else {
          throw new Error(data.message || "Failed to save account prompt");
        }
      })
      .catch((error) => {
        console.error("Error saving account prompt:", error);
        toast({
          title: t("customPrompt.saveError.title", "Save Failed"),
          description: t(
            "customPrompt.saveError.description",
            "Could not save the account prompt.",
          ),
          variant: "destructive",
        });
      });
  };

  const handleCancelCustomPrompt = () => {
    setCustomPrompt(userInfo.customPrompt || "");
    setIsEditingCustomPrompt(false);
  };

  // Function to delete a post
  const handleDeletePost = async (index: number) => {
    const image = images[index];
    const postId = image?.postId;
    if (postId) {
      try {
        const response = await fetch(`/api/draft-posts/${postId}`, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
        });
        if (!response.ok)
          throw new Error(
            `deletePost response : ${response.status} - ${response.statusText}`,
          );
        setImages(images.filter((_, i) => i !== index));
      } catch (error) {
        console.error(t("error.deletePostServerError"), error);
        toast({
          title: t("toast.deleteErrorServer.title"),
          description: t(`toast.deleteErrorServer.description\n${error}`),
          variant: "destructive",
        });
      }
    } else {
      setImages(images.filter((_, i) => i !== index));
    }
    toast({
      title: t("toast.postDeleted.title"),
      description: t("toast.postDeleted.description", { index: index + 1 }),
    });
  };

  // Function to publish a single post
  const handlePublishSinglePost = async (index: number) => {
    if (!userInfo) {
      setLocation(`/auth?returnUrl=${encodeURIComponent("/post-preview")}`);
      return;
    }

    // Redirect to Connect Meta account page instead of publishing
    if (!linkedInstagram) {
      setLocation("/profile");
      return;
    }

    setPublishingIndices((prev) => [...prev, index]);

    const { postId } = images[index];
    // fetch publish-post
    try {
      const response = await fetch(`/api/publish-post/${postId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      if (!response.ok) {
        throw new Error(`Failed to publish post response : ${response.status}`);
      }
      const result = await response.json();
      if (result.success) {
        setImages((images) => images.filter((_, i) => i !== index));
        setPublishingIndices((prev) => prev.filter((i) => i !== index));
        toast({
          title: t("toast.publishSingleSuccess.title"),
          description: t("toast.publishSingleSuccess.description"),
        });
        console.log(`publishSinglePost success : ${JSON.stringify(result)}`);
      } else throw new Error(`Failed to publish post : ${result.error}`);
    } catch (error) {
      setPublishingIndices((prev) => []);
      console.error(`[publishSinglePost Err] - ${error}`);
      toast({
        title: t("toast.publishError.title"),
        description: t("toast.publishError.description"),
        variant: "destructive",
      });
    }
  };

  // Function to publish all post
  const handlePublishAllPosts = async () => {
    const userInfo = sessionStorage.getItem("userInfo");
    if (!userInfo) {
      setLocation(`/auth?returnUrl=${encodeURIComponent("/post-preview")}`);
      return;
    }
    if (!linkedInstagram) {
      setLocation("/profile");
      return;
    }

    setPublishingAll(true);
    try {
      const response = await fetch("/api/publish-all-posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: JSON.parse(userInfo).id }),
      });
      if (!response.ok)
        throw new Error(
          `Failed to publish all posts response : ${response.status}`,
        );
      const result = await response.json();
      if (!result.success)
        throw new Error(`Failed to publish all posts : ${result.error}`);
      console.log(
        `\n\npublishAllPosts success : ${JSON.stringify(result)}\n\n`,
      );
      const newImages = images.filter(
        (image, index) => image.postId !== result.published[index].id,
      );
      setImages(newImages);
      toast({
        title: t("toast.publishAllSuccess.title"),
        description: t("toast.publishAllSuccess.description", {
          count: images.length,
        }),
      });
    } catch (error) {
      console.error(t("error.publishAllError"), error);
      toast({
        title: t("toast.publishError.title"),
        description: t("toast.publishError.description"),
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

  console.log(showSharedPrompt);

  if (images.length === 0) {
    return (
      <div className="container mx-auto px-4 py-6 md:py-8 max-w-4xl">
        <div className="flex justify-between items-center mb-6">
          <Link href={userInfo ? "/post-preview" : "/"}>
            <div className="text-2xl font-semibold flex items-center cursor-pointer">
              <div className="bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
                {"Auto Post"}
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
                    {userInfo.username || t("profileLink")}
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
            {t("emptyState.title")}
          </h1>
          <p className="text-gray-600 max-w-md mx-auto mb-8">
            {t("emptyState.description")}
          </p>
          <Button
            onClick={() => setLocation("/upload-images")}
            className="bg-gradient-to-r from-pink-500 to-purple-500 text-white px-8 py-3 rounded-full text-lg font-medium flex items-center gap-2 mx-auto"
          >
            <FiPlus className="h-5 w-5" />
            {t("emptyState.button")}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6 md:py-8 max-w-4xl">
      <div className="flex justify-between items-center mb-6">
        <Link href={userInfo ? "/post-preview" : "/"}>
          <div className="text-2xl font-semibold flex items-center cursor-pointer">
            <div className="bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
              Auto Post
            </div>
          </div>
        </Link>
        <div className="flex items-center gap-2 md:gap-4">
          {/* View Toggle */}
          <div className="flex items-center border border-gray-200 rounded-lg p-1">
            <Button
              variant={viewMode === "grid" ? "default" : "ghost"}
              size="sm"
              onClick={() => setViewMode("grid")}
              className="h-8 px-3 text-xs"
            >
              <FiGrid className="h-3 w-3 mr-1" />
              Grid
            </Button>
            <Button
              variant={viewMode === "calendar" ? "default" : "ghost"}
              size="sm"
              onClick={() => setViewMode("calendar")}
              className="h-8 px-3 text-xs"
            >
              <FiCalendar className="h-3 w-3 mr-1" />
              Calendar
            </Button>
          </div>
          
          <Button
            onClick={() => setLocation("/upload-images")}
            className="bg-gradient-to-r from-pink-500 to-purple-500 text-white text-sm h-9 flex items-center gap-1"
          >
            <FiPlus className="h-4 w-4" />
            {t("shareStoryButton")}
          </Button>
          {userInfo && (
            <Link href="/profile">
              <div className="flex items-center space-x-2 group cursor-pointer">
                <div className="w-8 h-8 bg-gradient-to-r from-pink-500 to-purple-500 rounded-full flex items-center justify-center transition-transform group-hover:scale-110">
                  <FiUser className="text-white" />
                </div>
                <span className="text-sm font-medium group-hover:text-pink-600">
                  {userInfo.username || t("profileLink")}
                </span>
              </div>
            </Link>
          )}
        </div>
      </div>
      <h1 className="text-2xl md:text-3xl font-bold mb-3 md:mb-6 text-center bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
        {t("pageTitle")}
      </h1>
      <p className="text-center text-gray-600 text-sm md:text-base mb-2">
        {t("pageSubtitle", { count: images.length })}
      </p>
      <p className="text-center text-pink-600 text-xs md:text-sm mb-1 font-medium">
        {t("captionEditHint")}
      </p>
      <p className="text-center text-gray-600 text-xs mb-3">
        {t("captionEditHintEnter")}
      </p>
      <div className="flex justify-center mb-6 md:mb-8">
        <Button
          onClick={handlePublishAllPosts}
          className="bg-gradient-to-r from-pink-500 to-purple-500 text-sm md:text-base h-10 md:h-11 w-full max-w-xs"
          disabled={publishingAll || publishingIndices.length > 0}
        >
          {publishingAll ? (
            <span className="flex items-center justify-center">
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
              {t("publishingButton.publishing")}
            </span>
          ) : (
            t("publishAllButton")
          )}
        </Button>
      </div>

      {/* Common Post Settings Section */}
      <div className="mb-8 bg-gray-50 rounded-lg border border-gray-200">
        <Collapsible>
          <CollapsibleTrigger 
            className="w-full p-4 flex justify-between items-center hover:bg-gray-100 rounded-t-lg transition-colors group"
            onClick={() => {
              setCommonSettingsClickCount(prev => prev + 1);
              if (commonSettingsClickCount + 1 >= 10) {
                setShowSharedPrompt(prev => prev + 1);
              }
            }}
          >
            <h3 className="text-lg font-medium text-gray-800 flex items-center">
              <FiPenTool className="mr-2 text-pink-500" />
              포스팅 공통 셋팅
            </h3>
            <FiChevronDown className="h-5 w-5 text-gray-400 transition-transform group-data-[state=open]:rotate-180" />
          </CollapsibleTrigger>
          <CollapsibleContent className="px-4 pb-4 border-t border-gray-200 bg-white rounded-b-lg">
            <div className="space-y-4 mt-4">
              {/* 프롬프트 직접 적용하기 */}
              <div className="border-b border-gray-100 pb-3">
                <div className="flex items-center justify-between py-3">
                  <div className="flex flex-col">
                    <label className="text-sm font-medium text-gray-700">
                      프롬프트 직접 적용하기
                    </label>
                    <span className="text-xs text-gray-500 mt-1">
                      #태그 개수, 말투 등등을 직접 설정해보세요
                    </span>
                  </div>
                  <Switch 
                    checked={directPromptEnabled}
                    onCheckedChange={setDirectPromptEnabled}
                  />
                </div>
                
                {/* 개인 맞춤형 프롬프트 - Only show when toggle is enabled */}
                {directPromptEnabled && (
                  <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                    <div className="flex justify-between items-center mb-3">
                      <h4 className="text-md font-medium text-gray-800 flex items-center">
                        <FiPenTool className="mr-2 text-purple-500" />
                        개인 맞춤형 프롬프트
                      </h4>
                      {isEditingCustomPrompt ? (
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={handleCancelCustomPrompt}
                            className="text-gray-500"
                          >
                            <FiX className="w-4 h-4 mr-1" />
                            {t("promptBox.buttons.cancel")}
                          </Button>
                          <Button
                            size="sm"
                            onClick={handleSaveCustomPrompt}
                            className="bg-gradient-to-r from-pink-500 to-purple-500 text-white"
                          >
                            <FiSave className="w-4 h-4 mr-1" />
                            {t("promptBox.buttons.save")}
                          </Button>
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setIsEditingCustomPrompt(true)}
                          className="text-purple-600 border-purple-300 hover:bg-purple-50"
                        >
                          <FiEdit className="w-4 h-4 mr-1" />
                          {t("promptBox.buttons.edit")}
                        </Button>
                      )}
                    </div>

                    {/* Custom Prompt */}
                    {isEditingCustomPrompt ? (
                      <>
                        <textarea
                          value={customPrompt}
                          onChange={(e) => setCustomPrompt(e.target.value)}
                          className="w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-pink-500 focus:border-transparent min-h-[100px] text-sm"
                        />
                        <div className="mt-2 p-2 bg-blue-50 border border-blue-100 rounded text-xs text-gray-600">
                          <p className="font-medium mb-1">
                            {t("promptBox.variables.editHint")}
                          </p>
                          <ul className="list-disc pl-5 space-y-1">
                            <li>
                              <span className="bg-blue-100 text-blue-800 px-1 py-0.5 rounded-sm font-medium">
                                %subject%
                              </span>{" "}
                              - {t("promptBox.variables.subject")}
                            </li>
                            <li>
                              <span className="bg-green-100 text-green-800 px-1 py-0.5 rounded-sm font-medium">
                                %summary%
                              </span>{" "}
                              - {t("promptBox.variables.summary")}
                            </li>
                            <li>
                              <span className="bg-amber-100 text-amber-800 px-1 py-0.5 rounded-sm font-medium">
                                %business%
                              </span>{" "}
                              - {t("promptBox.variables.business")}
                            </li>
                          </ul>
                        </div>
                      </>
                    ) : (
                      <div className="bg-white border border-gray-200 rounded-md p-3 text-sm min-h-[80px] max-h-[150px] overflow-y-auto whitespace-pre-wrap">
                        {customPrompt ? (
                          renderPromptWithVariables(customPrompt)
                        ) : (
                          <span className="text-gray-400 italic">
                            {t("promptBox.noPrompt")}
                          </span>
                        )}
                      </div>
                    )}

                    {!isEditingCustomPrompt && customPrompt && (
                      <>
                        <div className="mt-2 text-xs text-gray-500 border-t border-gray-200 pt-2">
                          <span className="italic">{t("promptBox.variables.hint")}</span>{" "}
                          <span className="bg-blue-100 text-blue-800 px-1 py-0.5 rounded-sm font-medium mx-0.5">
                            %subject%
                          </span>{" "}
                          <span className="bg-green-100 text-green-800 px-1 py-0.5 rounded-sm font-medium mx-0.5">
                            %summary%
                          </span>{" "}
                          <span className="bg-amber-100 text-amber-800 px-1 py-0.5 rounded-sm font-medium mx-0.5">
                            %business%
                          </span>
                        </div>
                        <div className="mt-3 flex justify-end">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              try {
                                navigator.clipboard.writeText(customPrompt);
                                toast({
                                  title: t("promptBox.copy.title"),
                                  description: t("promptBox.copy.description"),
                                });
                                console.log("Custom prompt copied to clipboard.");
                              } catch (err) {
                                console.error("Failed to copy custom prompt: ", err);
                                toast({
                                  title: t("promptBox.copy.error.title"),
                                  description: t("promptBox.copy.error.description"),
                                  variant: "destructive",
                                });
                              }
                            }}
                            className="text-xs"
                          >
                            <FiCopy className="w-3 h-3 mr-1" />
                            {t("promptBox.copy.button")}
                          </Button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
              
              {/* 사진 위 글 올리기 */}
              <div className="border-b border-gray-100 pb-3">
                <div className="flex items-center justify-between py-3">
                  <div className="flex flex-col">
                    <label className="text-sm font-medium text-gray-700">
                      사진 위 글 올리기
                    </label>
                    <span className="text-xs text-gray-500 mt-1">
                      변경 시 신규로 생성하는 포스팅에서만 적용됩니다
                    </span>
                  </div>
                  <Switch 
                    checked={textOverlayEnabled}
                    onCheckedChange={setTextOverlayEnabled}
                  />
                </div>
                
                {/* Font customization options - Only show when toggle is enabled */}
                {textOverlayEnabled && (
                  <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200 space-y-3">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      {/* Font Selection */}
                      <div className="space-y-1">
                        <Label className="text-xs font-medium text-gray-700">폰트</Label>
                        <Select 
                          value={textOverlaySettings.font}
                          onValueChange={(value) => setTextOverlaySettings(prev => ({...prev, font: value}))}
                        >
                          <SelectTrigger className="w-full h-8 text-xs">
                            <SelectValue placeholder="폰트 선택" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Arial">Arial</SelectItem>
                            <SelectItem value="Helvetica">Helvetica</SelectItem>
                            <SelectItem value="Times New Roman">Times New Roman</SelectItem>
                            <SelectItem value="Georgia">Georgia</SelectItem>
                            <SelectItem value="Verdana">Verdana</SelectItem>
                            <SelectItem value="Trebuchet MS">Trebuchet MS</SelectItem>
                            <SelectItem value="Impact">Impact</SelectItem>
                            <SelectItem value="Comic Sans MS">Comic Sans MS</SelectItem>
                            <SelectItem value="Courier New">Courier New</SelectItem>
                            <SelectItem value="Roboto">Roboto</SelectItem>
                            <SelectItem value="Open Sans">Open Sans</SelectItem>
                            <SelectItem value="Lato">Lato</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Font Size */}
                      <div className="space-y-1">
                        <Label className="text-xs font-medium text-gray-700">크기</Label>
                        <Select 
                          value={textOverlaySettings.fontSize}
                          onValueChange={(value) => setTextOverlaySettings(prev => ({...prev, fontSize: value}))}
                        >
                          <SelectTrigger className="w-full h-8 text-xs">
                            <SelectValue placeholder="크기" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="12">12px</SelectItem>
                            <SelectItem value="14">14px</SelectItem>
                            <SelectItem value="16">16px</SelectItem>
                            <SelectItem value="18">18px</SelectItem>
                            <SelectItem value="20">20px</SelectItem>
                            <SelectItem value="24">24px</SelectItem>
                            <SelectItem value="28">28px</SelectItem>
                            <SelectItem value="32">32px</SelectItem>
                            <SelectItem value="36">36px</SelectItem>
                            <SelectItem value="40">40px</SelectItem>
                            <SelectItem value="48">48px</SelectItem>
                            <SelectItem value="56">56px</SelectItem>
                            <SelectItem value="64">64px</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Text Location */}
                      <div className="space-y-1">
                        <Label className="text-xs font-medium text-gray-700">위치</Label>
                        <Select 
                          value={textOverlaySettings.location}
                          onValueChange={(value) => setTextOverlaySettings(prev => ({...prev, location: value}))}
                        >
                          <SelectTrigger className="w-full h-8 text-xs">
                            <SelectValue placeholder="위치" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="top">상단</SelectItem>
                            <SelectItem value="middle">중앙</SelectItem>
                            <SelectItem value="bottom">하단</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Font Color */}
                      <div className="space-y-1">
                        <Label className="text-xs font-medium text-gray-700">글자 색상</Label>
                        <div className="flex items-center space-x-1">
                          <Input
                            type="text"
                            value={textOverlaySettings.fontColor}
                            onChange={(e) => setTextOverlaySettings(prev => ({...prev, fontColor: e.target.value}))}
                            placeholder="#000000"
                            className="flex-1 h-8 text-xs"
                          />
                          <div 
                            className="w-8 h-8 rounded border border-gray-300 flex-shrink-0"
                            style={{ backgroundColor: textOverlaySettings.fontColor }}
                          />
                        </div>
                      </div>

                      {/* Background Color */}
                      <div className="space-y-1">
                        <Label className="text-xs font-medium text-gray-700">배경 색상</Label>
                        <div className="flex items-center space-x-1">
                          <Input
                            type="text"
                            value={textOverlaySettings.backgroundColor}
                            onChange={(e) => setTextOverlaySettings(prev => ({...prev, backgroundColor: e.target.value}))}
                            placeholder="#FFFFFF"
                            className="flex-1 h-8 text-xs"
                          />
                          <div 
                            className="w-8 h-8 rounded border border-gray-300 flex-shrink-0"
                            style={{ backgroundColor: textOverlaySettings.backgroundColor }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Preview */}
                    <div className="p-2 bg-white rounded border border-gray-200">
                      <Label className="text-xs font-medium text-gray-700 block mb-1">미리보기</Label>
                      <div className="relative bg-gray-100 rounded h-16 flex items-center justify-center overflow-hidden">
                        <div 
                          className={`px-2 py-1 rounded text-xs ${
                            textOverlaySettings.location === 'top' ? 'absolute top-1' :
                            textOverlaySettings.location === 'middle' ? 'absolute top-1/2 -translate-y-1/2' :
                            'absolute bottom-1'
                          }`}
                          style={{
                            fontFamily: textOverlaySettings.font,
                            fontSize: `${Math.max(10, parseInt(textOverlaySettings.fontSize) * 0.6)}px`,
                            color: textOverlaySettings.fontColor,
                            backgroundColor: textOverlaySettings.backgroundColor,
                            left: '50%',
                            transform: textOverlaySettings.location === 'middle' ? 'translateX(-50%) translateY(-50%)' : 'translateX(-50%)'
                          }}
                        >
                          샘플 텍스트
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              
              {/* 스토리 자동 업로드 */}
              <div className="flex items-center justify-between py-3">
                <div className="flex flex-col">
                  <label className="text-sm font-medium text-gray-700">
                    스토리 자동 업로드
                  </label>
                  <span className="text-xs text-gray-500 mt-1">
                    포스팅 혹은 릴스를 올릴 때 스토리에도 자동으로 올라가요
                  </span>
                </div>
                <Switch />
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>
      </div>

      {/* Shared Prompt Section */}
      { showSharedPrompt >= 10 && (
        <div className="mb-8 bg-gray-50 rounded-lg p-4 border border-gray-200">
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-lg font-medium text-gray-800 flex items-center">
            <FiPenTool className="mr-2 text-pink-500" />
            {t("promptBox.global.title")}
          </h3>
          {isEditingPrompt ? (
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setIsEditingPrompt(false)}
                className="text-gray-500"
              >
                <FiX className="w-4 h-4 mr-1" />
                {t("promptBox.buttons.cancel")}
              </Button>
              <Button
                size="sm"
                onClick={handleSavePrompt}
                className="bg-gradient-to-r from-pink-500 to-purple-500 text-white"
                disabled={saveSharedPromptMutation.isPending}
              >
                {saveSharedPromptMutation.isPending ? (
                  <span className="flex items-center">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-1"></div>
                    {t("promptBox.buttons.saving")}
                  </span>
                ) : (
                  <>
                    <FiSave className="w-4 h-4 mr-1" />
                    {t("promptBox.buttons.save")}
                  </>
                )}
              </Button>
            </div>
          ) : (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsEditingPrompt(true)}
              className="text-pink-600 border-pink-300 hover:bg-pink-50"
            >
              <FiEdit className="w-4 h-4 mr-1" />
              {t("promptBox.buttons.edit")}
            </Button>
          )}
        </div>

        <div className="mb-1 text-sm text-gray-500">
          {isLoadingSharedPrompt ? (
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin"></div>
              <span>{t("sharedPrompt.loading", "Loading prompt...")}</span>
            </div>
          ) : sharedPromptError ? (
            <div className="text-red-500">
              {t("sharedPrompt.error", "Failed to load shared prompt")}
            </div>
          ) : (
            <div className="text-xs text-gray-500 mb-2">
              {sharedPromptData?.prompt ? (
                <>
                  {t("promptBox.lastUpdated")}:{" "}
                  {new Date(sharedPromptData.prompt.updatedAt).toLocaleString()}
                </>
              ) : (
                t("promptCustomeBox.noPromp")
              )}
            </div>
          )}
        </div>

        {/* Global Prompt */}
        {isEditingPrompt ? (
          <>
            <textarea
              value={sharedPrompt}
              onChange={(e) => setSharedPrompt(e.target.value)}
              className="w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-pink-500 focus:border-transparent min-h-[100px] text-sm"
            />
            <div className="mt-2 p-2 bg-blue-50 border border-blue-100 rounded text-xs text-gray-600">
              <p className="font-medium mb-1">
                {t("promptBox.variables.editHint")}
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li>
                  <span className="bg-blue-100 text-blue-800 px-1 py-0.5 rounded-sm font-medium">
                    %subject%
                  </span>{" "}
                  - {t("promptBox.variables.subject")}
                </li>
                <li>
                  <span className="bg-green-100 text-green-800 px-1 py-0.5 rounded-sm font-medium">
                    %summary%
                  </span>{" "}
                  - {t("promptBox.variables.summary")}
                </li>
                <li>
                  <span className="bg-amber-100 text-amber-800 px-1 py-0.5 rounded-sm font-medium">
                    %business%
                  </span>{" "}
                  - {t("promptBox.variables.business")}
                </li>
              </ul>
            </div>
          </>
        ) : (
          <div className="bg-white border border-gray-200 rounded-md p-3 text-sm min-h-[80px] max-h-[150px] overflow-y-auto whitespace-pre-wrap">
            {sharedPrompt ? (
              renderPromptWithVariables(sharedPrompt)
            ) : (
              <span className="text-gray-400 italic">
                {t("promptBox.noPrompt")}
              </span>
            )}
          </div>
        )}

        {!isEditingPrompt && sharedPrompt && (
          <>
            <div className="mt-2 text-xs text-gray-500 border-t border-gray-200 pt-2">
              <span className="italic">{t("promptBox.variables.hint")}</span>{" "}
              <span className="bg-blue-100 text-blue-800 px-1 py-0.5 rounded-sm font-medium mx-0.5">
                %subject%
              </span>{" "}
              <span className="bg-green-100 text-green-800 px-1 py-0.5 rounded-sm font-medium mx-0.5">
                %summary%
              </span>{" "}
              <span className="bg-amber-100 text-amber-800 px-1 py-0.5 rounded-sm font-medium mx-0.5">
                %business%
              </span>
            </div>
            <div className="mt-3 flex justify-end">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  // Copy prompt to clipboard
                  navigator.clipboard.writeText(sharedPrompt);
                  toast({
                    title: t("promptBox.copy.title"),
                    description: t("promptBox.copy.description"),
                  });
                }}
                className="text-xs"
              >
                <FiCopy className="w-3 h-3 mr-1" />
                {t("promptBox.copy.button")}
              </Button>
            </div>
          </>
        )}
      </div>
      )}

      

      {/* Existing Post Grid */}
      {viewMode === "grid" ? (
        <div className="grid grid-cols-2 xl:grid-cols-3 gap-4 xl:gap-8">
          {images.map((image, index: number) => {
            return (
              <UserPost
                key={image.postId ?? index}
                userInfo={userInfo}
                image={image}
                index={index}
                accountName={accountName}
                accountBio={accountBio}
                businessName={businessName}
                linkedInstagram={linkedInstagram}
                handlePublishSinglePost={handlePublishSinglePost}
                publishingIndices={publishingIndices}
                publishingAll={publishingAll}
                handleDeletePost={handleDeletePost}
                trendingKeywords={trendingKeywords}
                isLoadingTrends={isLoadingTrends}
                trendsError={trendsError}
                relationKeywords={relationKeywords}
                createRelationKeywords={createRelationKeywords}
                customPrompt={customPrompt}
              />
            );
          })}
        </div>
      ) : (
        <PostCalendarView 
          images={images}
          onPostClick={(post, index) => {
            // Scroll to the specific post when clicked from calendar
            const element = document.querySelector(`[data-post-index="${index}"]`);
            if (element) {
              element.scrollIntoView({ behavior: 'smooth' });
            }
          }}
          userInfo={userInfo}
          accountName={accountName}
          accountBio={accountBio}
          businessName={businessName}
          linkedInstagram={linkedInstagram}
          handlePublishSinglePost={handlePublishSinglePost}
          publishingIndices={publishingIndices}
          publishingAll={publishingAll}
          handleDeletePost={handleDeletePost}
          trendingKeywords={trendingKeywords}
          isLoadingTrends={isLoadingTrends}
          trendsError={trendsError}
          relationKeywords={relationKeywords}
          createRelationKeywords={createRelationKeywords}
          customPrompt={customPrompt}
        />
      )}
      <FloatingButton />
    </div>
  );
}
