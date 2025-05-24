import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import {
  FiHeart,
  FiMessageCircle,
  FiSend,
  FiMoreHorizontal,
  FiCalendar,
  FiEdit,
  FiTrash2,
  FiX,
  FiFileText,
} from "react-icons/fi";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { useState, useEffect } from "react";
import { Calendar } from "@/components/ui/calendar";
import { ImageCropper } from "@/components/ui/image-cropper";
import DownloadButton from "@/components/DownloadButton.enhanced";
import { KeywordButton } from "@/components/ui/keyword-button";
import { generateCaptionWithCollaborativePrompt } from "@/lib/aiService";
import { extractTagContent } from "@/lib/utils";

interface ImageData {
  imageName: string;
  imageBase64: {base64:string, mimeType:string} | null;
  url: string;
  postId?: number | null; // The post ID from the server for draft posts
  headline?: string | null; // Headline from server for draft posts
  caption?: string | null; // Caption from server for draft posts
  hashtags?: string | null; // Hashtags from server for draft posts
  scheduledFor?: Date | undefined; // Scheduled date from server
  isVideo?: boolean; // Whether the file is a video
  type?: "image" | "video"; // Type of media
}

interface UserPostProps {
  userInfo:any;
  image: ImageData;
  index: number;
  accountName: string;
  accountBio: string;
  businessName: string;
  publishSinglePost: (index: number) => void;
  publishingIndices: number[];
  publishingAll: boolean;
  handleDeletePost: (index: number) => void;
  trendingKeywords: string[];
}

// Function to generate specific date for posts
const generatePostDate = (index: number): string => {
  const date = new Date();
  date.setDate(date.getDate() + index); // Each post is one day apart

  return date
    .toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    })
    .toUpperCase();
};

function UserPost({
  userInfo,
  image,
  index,
  accountName,
  accountBio,
  businessName,
  publishSinglePost,
  publishingIndices,
  publishingAll,
  handleDeletePost,
  trendingKeywords,
}: UserPostProps) {
  const { toast } = useToast();
  const { t } = useTranslation("postPreview");
  const [delOpen, setDelOpen] = useState<boolean>(false);
  const [delConfirm, setDelConfirm] = useState<boolean>(false);
  const [editImage, setEditImage] = useState<boolean>(false);
  const [pendingImage, setPendingImage] = useState<File[]>([]);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [headLine, setHeadLine] = useState<string | null>(image.headline || null);
  const [caption, setCaption] = useState<string | null>(image.caption || null);
  const [hashTag, setHashTag] = useState<string | null>(image.hashtags || null);
  const [captionsGenerate, setCaptionsGenerate] = useState<boolean>(false);
  const [postDate, setPostDate] = useState<Date | undefined>(image.scheduledFor || undefined);
  const [editingDate, setEditingDate] = useState<boolean>(false);
  const [editingTime, setEditingTime] = useState<{
    hour: string;
    minute: string;
  }>({
    hour: "10",
    minute: "00",
  });
  const [activeTab, setActiveTab] = useState<"trending" | "related">("trending");
  const [deleteConfirmIndex, setDeleteConfirmIndex] = useState<number | null>(null);
  const [relationKeywords, setRelationKeywords] = useState<string[]>([]);
  const [selectedKeywords, setSelectedKeywords] = useState<{
    [key: number]: string[];
  }>({});

  useEffect(() => {
    const getPostDatas = async () => {
      try {
        const postDatas = await generateCaptionWithCollaborativePrompt(
          image.imageBase64!,
          "",
          "instagram",
          accountName,
          accountBio,
          businessName,
          [],
        );
        setHeadLine(extractTagContent(postDatas, "headline").replaceAll(/\\n/g, '\n').trim());
        setCaption(extractTagContent(postDatas, "main_content").replaceAll(/\\n/g, '\n'));
        setHashTag(extractTagContent(postDatas, "hashtags").replaceAll(/\\n/g, '\n'));
      } catch (error) {
        console.error(`[getPostDatas Err] - ${error}`);
        toast({
          title: t("toast.captionGenerateError.title"),
          description: t(`toast.captionGenerateError.description : ${error}`),
          variant: "destructive",
        });
      } finally {
        setCaptionsGenerate(false);
      }
    };
    if(!headLine && !caption && !hashTag) {
      setCaptionsGenerate(true);
      getPostDatas();
    }
  },[]);
  
  // Effect to auto-resize textareas when they are first rendered or when headLine, caption, hashTag change
  useEffect(() => {
    const textareas = document.querySelectorAll("textarea");
    textareas.forEach((textarea) => {
      textarea.style.height = "auto";
      textarea.style.height = `${textarea.scrollHeight}px`;
    });
  }, [headLine, caption, hashTag]);

  // // Effect to update caption text when keywords change
  // useEffect(() => {
  //   if (textGenerateIndex !== null) {
  //     const keywords = selectedKeywords[textGenerateIndex] || [];
  //     const keywordText = keywords.map((k) => `#${k}`).join(" ");
  //     setCaptionText(keywordText);
  //   } else {
  //     setCaptionText("");
  //   }
  // }, [selectedKeywords, textGenerateIndex]);

  // Function to handle temporary image change
  const handleImageSelect = (newImage: File[]) => {
    if (newImage) {
      setPendingImage((prev) => [...prev, newImage[0]]);

      // Auto-process the image when selected
      if (editImage) {
        handleImageChange();
      }
    }
  };

  // Function to process and replace the image
  const handleImageChange = () => {
    if (pendingImage.length < 1) return;
    setIsProcessingImage(true);
    const formData = new FormData();
    formData.append("image", pendingImage[0]);
    formData.append("type", "change");
    toast({
      title: t("toast.processingImage.title"),
      description: t("toast.processingImage.description"),
    });
    fetch("/api/upload-change", { method: "POST", body: formData })
      .then((response) => response.json())
      .then((data) => {
        if (data.success && data.images.length > 0) {
          const newImage = {...image, ...data.images[0]};
          image = newImage;
          toast({
            title: t("toast.imageUpdated.title"),
            description: t("toast.imageUpdated.description", {
              index: index + 1,
            }),
          });
          const newPending = [...pendingImage];
          newPending.splice(0);
          setPendingImage(newPending);
        } else {
          toast({
            title: t("toast.imageError.title"),
            description: t("toast.imageError.description"),
            variant: "destructive",
          });
        }
      })
      .catch((error) => {
        console.error(t("error.uploadImageError"), error);
        toast({
          title: t("toast.uploadError.title"),
          description: t("toast.uploadError.description"),
          variant: "destructive",
        });
      })
      .finally(() => {
        setIsProcessingImage(false);
      });
  };
  
  // Function to apply selected keywords to caption
  // const applyKeywordsToCaption = (index: number) => {
  //   const currentCaption = editedCaptions[index] || "";
  //   const newCaption =
  //     currentCaption + (currentCaption ? " " : "") + captionText;
  //   const updatedCaptions = { ...editedCaptions };
  //   updatedCaptions[index] = newCaption;
  //   setEditedCaptions(updatedCaptions);
  //   saveCaptionToServer(index);
  //   setTextGenerateIndex(null);
  //   toast({
  //     title: t("toast.magicComplete.title"),
  //     description: t("toast.magicComplete.description"),
  //   });
  // };
  
  // // Function to handle caption text changes
  // const handleCaptionChange = (index: number, newCaption: string) => {
  //   const updatedCaptions = { ...editedCaptions };
  //   updatedCaptions[index] = newCaption;
  //   setEditedCaptions(updatedCaptions);
  // };

  // // Function to save caption changes to the server
  // const saveCaptionToServer = async (index: number) => {
  //   const image = images[index];
  //   if (!image || !image.id) {
  //     console.log(t("log.noPostIdCaption"));
  //     return;
  //   }
  //   const postId = image.id;

  //   // Get the raw caption text that the user entered
  //   const rawCaptionText = editedCaptions[index] || "";

  //   // Format the caption with the proper tags for parsing on the server
  //   // Put the entire content in <main_content> tags
  //   const formattedCaption = `<main_content>${rawCaptionText}</main_content>`;

  //   console.log(
  //     `Saving formatted caption for post ID ${postId}:`,
  //     formattedCaption,
  //   );

  //   try {
  //     const response = await fetch(`/api/draft-posts/${postId}`, {
  //       method: "PUT",
  //       headers: { "Content-Type": "application/json" },
  //       body: JSON.stringify({ caption: formattedCaption }),
  //     });

  //     if (!response.ok) {
  //       console.error(t("error.updateCaptionServer"));
  //     } else {
  //       // Update our local image state with the returned post data
  //       const data = await response.json();
  //       if (data.success && data.post) {
  //         // Create a new images array with the updated post data
  //         const updatedImages = [...images];
  //         updatedImages[index] = {
  //           ...images[index],
  //           caption: data.post.caption,
  //           headline: data.post.headline,
  //           main_content: data.post.main_content,
  //           hashtags: data.post.hashtags,
  //         };
  //         setImages(updatedImages);

  //         // Log the updates
  //         console.log(
  //           `Updated post at index ${index} with main_content: "${data.post.main_content?.substring(0, 30)}..."`,
  //         );

  //         // Toast to confirm the change was saved
  //         toast({
  //           title: "Caption Updated",
  //           description: "Your caption has been saved.",
  //           duration: 2000,
  //         });
  //       }
  //     }
  //   } catch (error) {
  //     console.error(t("error.updateCaptionServerError"), error);
  //     toast({
  //       title: "Error",
  //       description: "Failed to save caption. Please try again.",
  //       variant: "destructive",
  //     });
  //   }
  // };

  // // Function to handle keyword selection
  // const handleKeywordSelect = (index: number, keyword: string) => {
  //   // Update selected keywords for this post
  //   const updatedKeywords = { ...selectedKeywords };
  //   if (!updatedKeywords[index]) {
  //     updatedKeywords[index] = [];
  //   }

  //   // Add keyword if not already selected, remove if already there (toggle)
  //   if (updatedKeywords[index].includes(keyword)) {
  //     updatedKeywords[index] = updatedKeywords[index].filter(
  //       (k) => k !== keyword,
  //     );
  //   } else {
  //     updatedKeywords[index].push(keyword);
  //   }

  //   setSelectedKeywords(updatedKeywords);
  // };

  // Function to handle date changes
  const handleDateChange = (date: Date | undefined) => {
    if (date) {
      let newDate = postDate;

      // Keep the time from the original date if it exists
      if (postDate) {
        date.setHours(postDate.getHours());
        date.setMinutes(postDate.getMinutes());
      }

      newDate = date;
      setPostDate(newDate);

      // Set the editing time to match the selected date's time
      setEditingTime({
        hour: date.getHours().toString().padStart(2, "0"),
        minute: date.getMinutes().toString().padStart(2, "0"),
      });
    }
  };

  // Function to handle time changes
  const handleTimeChange = () => {
    const hour = parseInt(editingTime.hour, 10);
    const minute = parseInt(editingTime.minute, 10);
    if (
      isNaN(hour) ||
      hour < 0 ||
      hour > 23 ||
      isNaN(minute) ||
      minute < 0 ||
      minute > 59
    ) {
      toast({
        title: t("toast.invalidTime.title"),
        description: t("toast.invalidTime.description"),
        variant: "destructive",
      });
      return;
    }
    let newDate = postDate;
    const date = new Date(postDate!);
    date.setHours(hour);
    date.setMinutes(minute);
    newDate = date;
    setPostDate(newDate);
    setEditingDate(false);
    saveScheduleToServer(date);
    toast({
      title: t("toast.scheduleUpdated.title"),
      description: t("toast.scheduleUpdated.description", {
        index: index + 1,
        date: date.toLocaleDateString("en-US"),
        time: date.toLocaleTimeString([], {
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
        }),
      }),
    });
  };

  // Function to save schedule to server
  const saveScheduleToServer = async (scheduledDate: Date) => {
    const postId = image.postId;
    try {
      const response = await fetch(`/api/draft-posts/${postId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scheduledFor: scheduledDate.toISOString() }),
      });
      if (!response.ok) console.error(t("error.updateScheduleServer"));
    } catch (error) {
      console.error(t("error.updateScheduleServerError"), error);
    }
  };

  // // Function to handle caption text input change
  // const handleCaptionTextChange = (
  //   e: React.ChangeEvent<HTMLTextAreaElement>,
  // ) => {
  //   setCaptionText(e.target.value);
  // };

  return (
    <Card className="overflow-hidden h-full flex flex-col relative">
      {/* card-header */}
      <div className="p-2 md:p-3 flex items-center justify-between">
        {/* account-name & icon */}
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 md:w-8 md:h-8 bg-gradient-to-r from-pink-500 to-orange-500 rounded-full flex items-center justify-center">
            <div className="w-6 h-6 md:w-7 md:h-7 bg-white rounded-full flex items-center justify-center">
              {userInfo.profilePicture ? (
                <img
                  src={userInfo.profilePicture}
                  alt={accountName}
                  className="w-full h-full object-cover rounded-full"
                />
              ) : (
                <span className="text-xs font-bold">
                  {accountName.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
          </div>
          <span className="font-semibold text-sm md:text-base">
            {accountName}
          </span>
        </div>
        
        {/* delete post */}
        <div className="relative">
          <button
            onClick={() =>
              setDelOpen(true)
            }
            className="hover:bg-gray-100 rounded-full p-1"
            aria-label={t("aria.moreOptions")}
          >
            <FiMoreHorizontal className="w-5 h-5 md:w-6 md:h-6" />
          </button>

          {/* 게시물삭제메뉴 */}
          {delOpen && (
            <div className="absolute right-0 top-full mt-1 bg-white shadow-md rounded-md py-1 z-20 w-32">
              <button
                onClick={() => {
                  setDelOpen(false);
                  setDelConfirm(true);
                }}
                className="w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-gray-100 flex items-center gap-2"
              >
                <FiTrash2 className="w-4 h-4" />
                {t("deletePostButton")}
              </button>
            </div>
          )}
          
          {/* 취소|삭제 확인창 */}
          {delConfirm && (
            <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-10">
              <div className="bg-white rounded-md p-3 w-[90%] max-w-xs">
                <div className="flex justify-between items-center">
                  <h3 className="font-semibold text-base">
                    {t("deleteDialog.title")}
                  </h3>
                  <button
                    onClick={() => setDelConfirm(false)}
                    className="text-gray-500 hover:text-gray-700 p-1 rounded-full"
                  >
                    <FiX className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-gray-600 my-3">
                  {t("deleteDialog.description")}
                </p>
                <div className="flex justify-end gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setDelConfirm(false)}
                    className="text-xs"
                  >
                    {t("deleteDialog.cancelButton")}
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => handleDeletePost(index)}
                    className="text-xs"
                  >
                    {t("deleteDialog.confirmButton")}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* image-area */}
      <div
        className="flex-shrink-0 relative flex justify-center bg-gray-100"
        style={{ minHeight: "200px", maxHeight: "450px" }}
      >
        {image.isVideo ||
        image.type === "video" ||
        image.imageName.match(/\.(mp4|mov|webm|avi|mkv)$/i) ? (
          <video
            src={image.url || `/uploads/${image.imageName}`}
            className="w-auto h-auto object-contain max-w-full max-h-full"
            style={{ maxHeight: "450px" }}
            controls
            preload="metadata"
          />
        ) : (
          <img
            src={image.url || `/uploads/${image.imageName}`}
            alt={image.imageName}
            className="w-auto h-auto object-contain max-w-full max-h-full"
            style={{ maxHeight: "450px" }}
          />
        )}

        {/* 이미지 교체 버튼 */}
        <button
          onClick={() => setEditImage(true)}
          className="absolute top-2 right-2 bg-white/80 hover:bg-white text-blue-500 hover:text-blue-700 rounded-full p-2 shadow-md"
          aria-label={t("aria.changeImage")}
        >
          <FiEdit className="w-4 h-4" />
        </button>
        
        {/* 이미지 교체 창 */}
        {editImage && (
          <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-10">
            <div className="bg-white rounded-md p-3 w-[90%] max-w-xs">
              <div className="flex justify-between items-center mb-2">
                <h3 className="font-semibold text-base">
                  {t("editImageDialog.title")}
                </h3>
                <button
                  onClick={() => {
                    setEditImage(false);
                    setPendingImage(() => []);
                  }}
                  className="text-gray-500 hover:text-gray-700 p-1 rounded-full"
                >
                  <FiX className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-gray-600 mb-2">
                {t("editImageDialog.description")}
              </p>
              <ImageCropper
                onImagesChange={handleImageSelect}
                maxFiles={1}
                allowVideos={true}
              />
            </div>
          </div>
        )}

        <div className="absolute bottom-0 left-0 right-0 flex justify-center mb-2 sm:mb-3 md:mb-4 px-2">
          <div className="bg-black/70 px-2 sm:px-3 py-1 rounded max-w-[90%]">
            <textarea
              value={headLine ?? ""}
              onChange={(e) => setHeadLine(e.target.value)}
              className="bg-transparent text-white text-center font-medium resize-none overflow-hidden focus:outline-none w-full placeholder-white/70"
              style={{ fontSize: "20px", lineHeight: "1.3" }}
              placeholder={t("imageTitlePlaceholder")}
              aria-label={t("aria.imageTitle", { index: index + 1 })}
              spellCheck="false"
              rows={1}
              onInput={(e) => {
                const target = e.target as HTMLTextAreaElement;
                target.style.height = "auto";
                target.style.height = `${target.scrollHeight}px`;
              }}
            />
          </div>
        </div>
      </div>

      {/* iconbtn & caption-area */}
      <div className="p-2 md:p-3 flex-grow">
        <div className="flex justify-between mb-2">
          <div className="flex gap-3 md:gap-4">
            <FiHeart className="w-5 h-5 md:w-6 md:h-6" />
            <FiMessageCircle className="w-5 h-5 md:w-6 md:h-6" />
            <FiSend className="w-5 h-5 md:w-6 md:h-6" />
          </div>

          {/* keywordsDialog */}
          <Dialog
            open={textGenerateIndex === index}
            onOpenChange={(open) => !open && setTextGenerateIndex(null)}
          >
            <DialogTrigger asChild>
              <button
                onClick={() => setTextGenerateIndex(index)}
                className="focus:outline-none"
              >
                <FiFileText className="w-5 h-5 md:w-6 md:h-6 hover:text-pink-500 transition-colors" />
              </button>
            </DialogTrigger>

            <DialogContent className="w-full overflow-x-auto overflow-y-auto p-6">
              <DialogHeader>
                <DialogTitle>{t("keywordsDialog.title")}</DialogTitle>
                <DialogDescription>
                  {t("keywordsDialog.description")}
                </DialogDescription>
              </DialogHeader>

              {/* Tab Navigation */}
              <div className="flex border-b space-x-2 mt-4">
                {["trending", "related"].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab as "trending" | "related")}
                    className={`px-4 py-2 text-sm font-medium transition-colors relative ${
                      activeTab === tab
                        ? "text-gray-900"
                        : "text-gray-500 hover:text-gray-900"
                    }`}
                  >
                    {t(
                      `keywordsDialog.tab${tab.charAt(0).toUpperCase() + tab.slice(1)}`,
                    )}
                    {activeTab === tab && (
                      <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-pink-500"></span>
                    )}
                  </button>
                ))}
              </div>

              {/* Keyword Selection */}
              <div className="flex flex-wrap gap-2 mt-4">
                {activeTab === "trending" ? (
                  isLoadingTrends ? (
                    <div className="flex justify-center py-4">
                      <div className="w-6 h-6 border-2 border-gray-300 border-t-black rounded-full animate-spin" />
                    </div>
                  ) : trendsError ? (
                    <div className="text-center text-red-500 py-4">
                      {t("keywordsDialog.trendingError")}
                    </div>
                  ) : trendingKeywords.length > 0 ? (
                    trendingKeywords.map((keyword, idx) => (
                      <KeywordButton
                        key={idx}
                        keyword={keyword}
                        index={index}
                        selectedKeywords={selectedKeywords}
                        handleKeywordSelect={handleKeywordSelect}
                      />
                    ))
                  ) : (
                    <div className="text-center text-gray-500 py-4">
                      {t("keywordsDialog.noTrendingKeywords")}
                    </div>
                  )
                ) : (
                  [
                    "압구정",
                    "레이어드컷",
                    "여성 레이어드컷",
                    "남성 히피펌",
                    "C컬",
                    "남주혁 머리",
                    "바바샵",
                    "글램웨이브",
                    "발레아쥬",
                  ].map((keyword, idx) => (
                    <KeywordButton
                      key={idx}
                      keyword={keyword}
                      index={index}
                      selectedKeywords={selectedKeywords}
                      handleKeywordSelect={handleKeywordSelect}
                    />
                  ))
                )}
              </div>

              {/* Caption Input */}
              <div className="mt-6">
                <textarea
                  value={captionText}
                  onChange={handleCaptionTextChange}
                  className="w-full p-3 border border-gray-300 rounded-lg min-h-[100px] text-sm resize-none overflow-auto"
                  placeholder={t("keywordsDialog.captionPlaceholder")}
                />
              </div>

              <DialogFooter className="mt-4">
                <Button
                  onClick={() => applyKeywordsToCaption(index)}
                  className="w-full bg-gradient-to-r from-pink-500 to-purple-500"
                >
                  {t("keywordsDialog.applyButton")}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {/* caption area */}
        <div className="mt-1 text-xs md:text-sm line-clamp-3 md:line-clamp-none whitespace-pre">
          <span className="font-semibold mr-1">{accountName}</span>
          {captionsGenerate ? (
            <div className="space-y-2 mt-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          ) : (
            <Textarea
              value={caption ?? ""}
              onChange={(e) => setCaption(e.target.value)}
              placeholder={t("captionPlaceholder")}
              className="w-full min-h-[80px] text-sm resize-none bg-gray-50 border-gray-200 focus:ring-purple-500 focus:border-purple-500"
              disabled={publishingAll || publishingIndices.includes(index)}
            />
          )}
        </div>

        {/* hashTag area */}
        <div className="mt-1 text-xs md:text-sm text-blue-500 whitespace-pre">
          {captionsGenerate ? (
            <div className="space-y-2 mt-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          ) : (
            <Textarea
              value={hashTag ?? ""}
              className="w-full min-h-[80px] text-sm resize-none bg-gray-50 border-gray-200 focus:ring-purple-500 focus:border-purple-500"
              disabled={publishingAll || publishingIndices.includes(index)}
            />
          )}
          
        </div>

        {/* date area */}
        <div className="flex items-center justify-between mt-1">
          <div className="flex items-center gap-1 w-full">
            {editingDate ? (
              <p className="text-gray-500 text-xs">
                {t("schedule.selectDateTime")}
              </p>
            ) : (
              <button
                onClick={() => setEditingDate(true)}
                className="text-gray-500 hover:text-gray-700 hover:bg-gray-50 text-xs text-left flex items-center group w-full rounded px-1 py-0.5 transition-colors"
                aria-label={t("aria.editSchedule")}
              >
                {postDate ? (
                  <div className="flex items-center flex-wrap">
                    <span className="uppercase">
                      {postDate.toLocaleDateString("en-US", {
                        month: "long",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                    <span className="ml-1">
                      at{" "}
                      {postDate.toLocaleTimeString("en-US", {
                        hour: "numeric",
                        minute: "2-digit",
                        hour12: true,
                      })}
                    </span>
                    <span className="ml-1 text-xs text-blue-500">
                      {t("schedule.timezone")}
                    </span>
                    <FiCalendar className="w-3 h-3 ml-1 text-blue-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                ) : (
                  <div className="flex items-center">
                    <span>{t("schedule.fallbackDate")}</span>
                    <FiCalendar className="w-3 h-3 ml-1 text-blue-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
      {/* Schedule Overlay */}
      {editingDate && (
        <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-10">
          <div className="bg-white rounded-md p-3 w-[90%] max-w-xs">
            <div className="flex justify-between items-center mb-2">
              <h3 className="font-semibold text-base">
                {t("scheduleDialog.title")}
              </h3>
              <button
                onClick={() => setEditingDate(false)}
                className="text-gray-500 hover:text-gray-700 p-1 rounded-full"
              >
                <FiX className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-gray-600 mb-2">
              {t("scheduleDialog.description")}
            </p>
            <Calendar
              mode="single"
              selected={postDate}
              onSelect={(date) => handleDateChange(date)}
              className="rounded border p-1 mb-3"
              disabled={(date) => date < new Date()}
            />
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1 text-gray-700">
                {t("scheduleDialog.timeLabel")}
              </label>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <input
                    type="text"
                    value={editingTime.hour}
                    onChange={(e) =>
                      setEditingTime({
                        ...editingTime,
                        hour: e.target.value,
                      })
                    }
                    className="w-16 p-2 border rounded-md text-center"
                    placeholder={t("scheduleDialog.hourPlaceholder")}
                    maxLength={2}
                    aria-label={t("aria.hour")}
                  />
                  <span className="text-xs text-gray-500 absolute -bottom-5 left-0 right-0 text-center">
                    {t("scheduleDialog.hourLabel")}
                  </span>
                </div>
                <span className="text-xl">:</span>
                <div className="relative">
                  <input
                    type="text"
                    value={editingTime.minute}
                    onChange={(e) =>
                      setEditingTime({
                        ...editingTime,
                        minute: e.target.value,
                      })
                    }
                    className="w-16 p-2 border rounded-md text-center"
                    placeholder={t("scheduleDialog.minutePlaceholder")}
                    maxLength={2}
                    aria-label={t("aria.minute")}
                  />
                  <span className="text-xs text-gray-500 absolute -bottom-5 left-0 right-0 text-center">
                    {t("scheduleDialog.minuteLabel")}
                  </span>
                </div>
              </div>
            </div>
            <div className="text-xs text-gray-600 mt-4 mb-2 pt-2 border-t">
              <span className="font-medium text-blue-500">
                {t("scheduleDialog.notePrefix")}
              </span>{" "}
              {t("scheduleDialog.noteSuffix")}
            </div>
            <div className="flex justify-end mt-3 gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setEditingDate(false)}
                className="text-xs"
              >
                {t("common:cancel")}
              </Button>
              <Button
                variant="default"
                size="sm"
                onClick={() => handleTimeChange()}
                className="text-xs"
              >
                {t("scheduleDialog.saveButton")}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Download Image & publishSinglePost */}
      <div className="px-2 md:px-3 pb-2 md:pb-3 mt-auto flex flex-col gap-2">
        {/* Download Image */}
        <div className="bg-gradient-to-r from-pink-500 to-purple-500 rounded-md p-0.5">
          <DownloadButton
            mediaUrl={image.url}
            mediaType={image.isVideo ? "video" : "image"}
            overlayText={
              headLine || t("imageTitleDefault", { index: index + 1 })
            }
            caption={
              caption|| ""
            }
            className="w-full text-xs md:text-sm h-8 md:h-9 bg-white text-pink-600 hover:bg-gray-50"
          />
        </div>

        {/* publishSinglePost */}
        <Button
          onClick={() => publishSinglePost(index)}
          className="w-full text-xs md:text-sm h-8 md:h-9"
          variant="outline"
          size="sm"
          disabled={publishingIndices.includes(index) || publishingAll}
        >
          {publishingIndices.includes(index) ? (
            <span className="flex items-center justify-center">
              <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2"></div>
              {t("publishingButton.publishing")}
            </span>
          ) : (
            t("publishSingleButton")
          )}
        </Button>
      </div>

      

      

      
    </Card>
  );
}

export default UserPost;
