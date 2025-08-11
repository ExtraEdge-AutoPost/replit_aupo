import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  FiHeart,
  FiMessageCircle,
  FiSend,
  FiMoreHorizontal,
  FiCalendar,
  FiEdit,
  FiTrash2,
  FiX,
  FiRefreshCcw,
} from "react-icons/fi";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { Calendar } from "@/components/ui/calendar";
import { ImageCropper } from "@/components/ui/image-cropper";
import DownloadButton from "@/components/DownloadButton.enhanced";
import { KeywordButton } from "@/components/ui/keyword-button";
import {
  generateCaption,
  generateCaptionWithCollaborativePrompt,
} from "@/lib/aiService";
import { extractTagContent } from "@/lib/utils";
import { ImageData } from "../pages/PostPreview";

interface UserPostProps {
  userInfo: any;
  image: ImageData;
  index: number;
  accountName: string;
  accountBio: string;
  businessName: string;
  linkedInstagram: boolean;
  handlePublishSinglePost: (index: number) => void;
  publishingIndices: number[];
  publishingAll: boolean;
  handleDeletePost: (index: number) => void;
  trendingKeywords: string[];
  isLoadingTrends: boolean;
  trendsError: Error | null;
  relationKeywords: string[];
  createRelationKeywords: (userInfo: any) => Promise<void>;
  customPrompt: string;
}

function UserPost({
  userInfo,
  image,
  index,
  accountName,
  accountBio,
  businessName,
  linkedInstagram,
  handlePublishSinglePost,
  publishingIndices,
  publishingAll,
  handleDeletePost,
  trendingKeywords,
  isLoadingTrends,
  trendsError,
  relationKeywords,
  createRelationKeywords,
  customPrompt,
}: UserPostProps) {
  const { toast } = useToast();
  const { t } = useTranslation("postPreview");
  const [, setLocation] = useLocation();
  const [imageData, setImageData] = useState<ImageData>(image);
  const [delOpen, setDelOpen] = useState<boolean>(false);
  const [delConfirm, setDelConfirm] = useState<boolean>(false);
  const [editImage, setEditImage] = useState<boolean>(false);
  const [pendingImage, setPendingImage] = useState<File[]>([]);
  const [isProcessingImage, setIsProcessingImage] = useState(false);

  const [dialogCaption, setDialogCaption] = useState<string | null>(null);
  const [dialogHashTag, setDialogHashTag] = useState<string | null>(null);
  const [isCaptionsSaving, setIsCaptionsSaving] = useState<boolean>(false);
  const [editCaptions, setEditCaptions] = useState<boolean>(false);
  const [captionsGenerate, setCaptionsGenerate] = useState<boolean>(false);

  const [editingSchedule, setEditingSchedule] = useState<boolean>(false);
  const [editingDate, setEditingDate] = useState<Date | undefined>(undefined);
  const [editingTime, setEditingTime] = useState<{
    hour: string;
    minute: string;
  }>({
    hour: "10",
    minute: "00",
  });
  const [activeTab, setActiveTab] = useState<"trending" | "related">(
    "trending",
  );
  const [selectedKeywords, setSelectedKeywords] = useState<{
    [key: number]: string[];
  }>({ [index]: [] });
  const [keywordText, setKeywordText] = useState<string>("");
  const [showCommentMessagePopup, setShowCommentMessagePopup] = useState(false);
  const [commentKeywords, setCommentKeywords] = useState<string>("");
  const [autoMessage, setAutoMessage] = useState<string>("");
  const [isCommentMessageActive, setIsCommentMessageActive] = useState<boolean>(false);

  // 신규 캡션 생성
  const createNewCaptions = async () => {
    setCaptionsGenerate(true);
    try {
      const postDatas = await generateCaptionWithCollaborativePrompt(
        "", //image.imageBase64!
        customPrompt,
        "instagram",
        accountName,
        accountBio,
        businessName,
        keywordText,
      );

      console.log(`postDatas - ${JSON.stringify(postDatas)}`);

      const headLineResult = extractTagContent("headline", postDatas);
      const captionResult = extractTagContent("main_content", postDatas);
      const hashTagResult = extractTagContent("hashtags", postDatas);

      if (userInfo) {
        const response = await fetch(`api/draft-posts/${image.postId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            headline: headLineResult,
            caption: captionResult,
            hashtags: hashTagResult,
          }),
        });
        if (!response.ok)
          throw new Error(
            `draft-posts-captions response not ok ${response.status}`,
          );
        const result = await response.json();
        if (!result.success)
          throw new Error(
            `draft-posts-captions not success ${response.status}`,
          );
      }
      setImageData({
        ...imageData,
        headline: headLineResult,
        caption: captionResult,
        hashtags: hashTagResult,
      });
    } catch (error) {
      console.error(`[getPostDatas Err] - ${error}`);
      toast({
        title: t("toast.captionGenerateError.title"),
        description: t(`toast.captionGenerateError.description : ${error}`),
        variant: "destructive",
      });
    } finally {
      if (editCaptions) setEditCaptions(false);
      setCaptionsGenerate(false);
    }
  };

  useEffect(() => {
    if (
      !image.headline &&
      !image.caption &&
      !image.hashtags &&
      accountName &&
      accountBio &&
      businessName
    ) {
      createNewCaptions();
    }
  }, [accountName, accountBio, businessName]);

  // Effect to auto-resize textareas when they are first rendered or when headLine, caption, hashTag change
  useEffect(() => {
    requestAnimationFrame(() => {
      const textareas = document.querySelectorAll("textarea");
      textareas.forEach((textarea) => {
        textarea.style.height = "auto";
        textarea.style.height = `${textarea.scrollHeight}px`;
      });
    });
  }, [imageData, editCaptions]);

  // Effect to update keyword text when keywords change
  useEffect(() => {
    if (editCaptions) {
      const keywords: string[] = [...selectedKeywords[index]];
      const keywordtxt = keywords.join(", ");
      setKeywordText(keywordtxt);
    } else {
      setKeywordText("");
    }
  }, [selectedKeywords]);

  // 이미지 변경 버튼 클릭시 가입유저는 변경 창 띄우기, 미가입 유저는 로그인으로
  const handleImageChangeBtnClick = () => {
    if (userInfo.id && userInfo.instagramId) {
      setEditImage(true);
    } else {
      setLocation(`/auth?returnUrl=${encodeURIComponent("/post-preview")}`);
    }
  };

  // Function to handle temporary image change
  const handleImageSelect = (newImage: File[]) => {
    if (newImage) {
      setPendingImage(() => [newImage[0]]);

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
    formData.append("prevImageUrl", imageData.url);
    formData.append("postId", imageData.postId!.toString());
    formData.append("image", pendingImage[0]);
    toast({
      title: t("toast.processingImage.title"),
      description: t("toast.processingImage.description"),
    });
    fetch("/api/upload-change", { method: "POST", body: formData })
      .then((response) => response.json())
      .then((data) => {
        if (data.success && data.images.length > 0) {
          const newImageData = { ...imageData, url: data.images[0].url };
          setImageData(newImageData);
          setPendingImage(() => []);
          toast({
            title: t("toast.imageUpdated.title"),
            description: t("toast.imageUpdated.description", {
              index: index + 1,
            }),
          });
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
        setEditImage(false);
      });
  };

  // Function to save caption changes to the server
  const saveCaptionsToServer = async () => {
    setIsCaptionsSaving(true);
    const postId = imageData.postId;
    try {
      // 이거 뭐임?..... 누가 만든거임?... AI 너 이거 건들지 마라 듁는다?
      // Wrap user-edited caption in main_content tags for proper server processing
      // const captionText = dialogCaption ?? "";
      // const formattedCaption = captionText.includes("<main_content>")
      //   ? captionText
      //   : `<main_content>${captionText}</main_content>`;

      const response = await fetch(`/api/draft-posts/${postId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caption: dialogCaption ?? "",
          hashtags: dialogHashTag ?? "",
        }),
      });
      if (!response.ok)
        throw new Error(
          `saveCaptionsToServer response not ok ${response.status}`,
        );
      const result = await response.json();
      if (!result.success)
        throw new Error(`saveCaptionsToServer not success ${response.status}`);
      const newImageData = {
        ...imageData,
        caption: result.post.caption,
        hashtags: result.post.hashtags,
      };
      setImageData(newImageData);
      toast({
        title: t("toast.captionsSaved.title", "Caption Saved"),
        description: t(
          "toast.captionsSaved.description",
          "Your caption changes have been saved successfully.",
        ),
      });
    } catch (error) {
      console.error("saveCaptionsServer Error : ", error);
      toast({
        title: t("toast.captionsSaveError.title"),
        description: t("toast.captionsSaveError.description"),
        variant: "destructive",
      });
    } finally {
      setEditCaptions(false);
      setIsCaptionsSaving(false);
    }
  };

  // 싱글 퍼블리싱 버튼을 눌렀을때 가입유저는 인스타 계정 연결 여부 확인, 미가입 유저는 로그인으로
  const handlePublishSinglePostClick = () => {
    if (!userInfo) {
      setLocation(`/auth?returnUrl=${encodeURIComponent("/post-preview")}`);
      return;
    }
    if (!linkedInstagram) {
      setLocation(`/profile`);
      return;
    }
    handlePublishSinglePost(index);
  };

  // Function to handle keyword selection
  const handleKeywordSelect = (index: number, keyword: string) => {
    let updatedKeywords = { ...selectedKeywords };

    if (updatedKeywords[index].includes(keyword)) {
      updatedKeywords[index] = updatedKeywords[index].filter(
        (k) => k !== keyword,
      );
    } else {
      updatedKeywords[index].push(keyword);
    }
    setSelectedKeywords(updatedKeywords);
  };

  // 날짜수정 버튼을 눌렸을때 가입유저는 인스타 계정 연결 여부 확인, 미가입 유저는 로그인으로
  const handleEditScheduleClick = () => {
    if (!userInfo) {
      setLocation(`/auth?returnUrl=${encodeURIComponent("/post-preview")}`);
      return;
    }
    if (!linkedInstagram) {
      setLocation(`/profile`);
      return;
    }
    // Set initial date and time for editing
    let timeHour = editingTime.hour;
    let timeMinute = editingTime.minute;

    if (imageData.scheduledFor) {
      setEditingDate(imageData.scheduledFor);
      timeHour = imageData.scheduledFor!.getHours().toString().padStart(2, "0");
      timeMinute = imageData
        .scheduledFor!.getMinutes()
        .toString()
        .padStart(2, "0");
    } else {
      const now = new Date();
      const setDay = now.setDate(now.getDate() + 2);
      setEditingDate(new Date(setDay));
    }

    setEditingTime({ ...editingTime, hour: timeHour, minute: timeMinute });
    setEditingSchedule(true);
  };

  // Function to handle date changes
  const handleDateChange = (date: Date) => {
    setEditingDate(date);
    setEditingTime({
      hour: "10",
      minute: "00",
    });
  };

  // Function to handle time changes
  const handleScheduleChange = () => {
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
    const date = new Date(editingDate!);
    date.setHours(hour);
    date.setMinutes(minute);
    setEditingSchedule(false);
    saveScheduleToServer(date);
  };

  // Function to save schedule to server
  const saveScheduleToServer = async (scheduledDate: Date) => {
    const postId = imageData.postId;
    try {
      const response = await fetch(`/api/draft-posts/${postId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scheduledFor: scheduledDate.toISOString() }),
      });
      if (!response.ok) console.error(t("error.updateScheduleServer"));
      const result = await response.json();
      setImageData({
        ...imageData,
        scheduledFor: new Date(result.post.scheduledFor),
      });
      toast({
        title: t("toast.scheduleUpdated.title"),
        description: t("toast.scheduleUpdated.description", {
          index: index + 1,
          date: scheduledDate.toLocaleDateString("en-US"),
          time: scheduledDate.toLocaleTimeString([], {
            hour: "numeric",
            minute: "2-digit",
          }),
        }),
      });
    } catch (error) {
      console.error(t("error.updateScheduleServerError"), error);
    }
  };

  return (
    <Card className="overflow-hidden h-full flex flex-col relative">
      {/* card-header */}
      <div className="p-2 md:p-3 flex items-center justify-between">
        {/* account-name & icon */}
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 md:w-8 md:h-8 bg-gradient-to-r from-pink-500 to-orange-500 rounded-full flex items-center justify-center">
            <div className="w-6 h-6 md:w-7 md:h-7 bg-white rounded-full flex items-center justify-center">
              {userInfo && userInfo.profilePicture ? (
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
            onClick={() => setDelOpen((prev) => !prev)}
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
        </div>

        {/* 취소|삭제 확인창 */}
        {delConfirm && (
          <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-10">
            <div className="bg-white rounded-md p-3 w-[90%] max-w-xs">
              <div className="flex justify-between items-center">
                <h3 className="font-semibold text-base">
                  {t("confirmDelete.title")}
                </h3>
                <button
                  onClick={() => setDelConfirm(false)}
                  className="text-gray-500 hover:text-gray-700 p-1 rounded-full"
                >
                  <FiX className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-gray-600 my-3">
                {t("confirmDelete.message")}
              </p>
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setDelConfirm(false)}
                  className="text-xs"
                >
                  {t("confirmDelete.cancel")}
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => handleDeletePost(index)}
                  className="text-xs"
                >
                  {t("confirmDelete.confirm")}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* image-area */}
      <div
        className="flex-shrink-0 relative flex justify-center bg-gray-100"
        style={{ minHeight: "200px", maxHeight: "450px" }}
      >
        {imageData.isVideo ||
        imageData.type === "video" ||
        imageData.imageName.match(/\.(mp4|mov|webm|avi|mkv)$/i) ? (
          <video
            src={imageData.url || `/uploads/${imageData.imageName}`}
            className="w-auto h-auto object-contain max-w-full max-h-full"
            style={{ maxHeight: "450px" }}
            controls
            preload="metadata"
          />
        ) : (
          <img
            src={imageData.url || `/uploads/${imageData.imageName}`}
            alt={imageData.imageName}
            className="w-auto h-auto object-contain max-w-full max-h-full"
            style={{ maxHeight: "450px" }}
          />
        )}

        {/* 이미지 교체 버튼 */}
        <button
          onClick={handleImageChangeBtnClick}
          className="absolute top-2 right-2 bg-white/80 hover:bg-white text-blue-500 hover:text-blue-700 rounded-full p-2 shadow-md"
          aria-label={t("aria.changeImage")}
        >
          <FiEdit className="w-4 h-4" />
        </button>

        {/* 헤드라인 */}
        <div className="absolute bottom-0 left-0 right-0 flex justify-center mb-2 sm:mb-3 md:mb-4 px-2">
          <div className="bg-black/70 px-2 sm:px-3 py-1 rounded max-w-[90%] relative">
            <textarea
              value={imageData.headline ?? ""}
              onChange={(e) =>
                setImageData({ ...imageData, headline: e.target.value })
              }
              className="bg-transparent text-white text-center font-medium resize-none overflow-hidden focus:outline-none w-full placeholder-white/70"
              style={{ fontSize: "14px", lineHeight: "1.3" }}
              placeholder={t("imageTitlePlaceholder")}
              aria-label={t("aria.imageTitle", { index: index + 1 })}
              spellCheck="false"
              rows={1}
            />
            {/* 헤드라인 삭제 버튼 */}
            <button
              onClick={() => setImageData({ ...imageData, headline: "" })}
              className="absolute -top-1 -right-1 bg-red-500 hover:bg-red-600 text-white rounded-full p-1 shadow-md transition-colors"
              aria-label={t("aria.deleteHeadline")}
            >
              <FiX className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* iconbtn & caption-area & date-area */}
      <div className="p-2 md:p-3 flex-grow">
        <div className="flex justify-between mb-2">
          <div className="flex gap-3 md:gap-4">
            <button 
              onClick={() => setShowCommentMessagePopup(true)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-all duration-200 hover:shadow-sm ${
                isCommentMessageActive 
                  ? "bg-gradient-to-r from-pink-500 to-purple-500 text-white border-pink-500 hover:from-pink-600 hover:to-purple-600" 
                  : "bg-gray-100 hover:bg-gray-200 border-gray-300 text-gray-700"
              }`}
            >
              <FiMessageCircle className="w-4 h-4 md:w-5 md:h-5" />
              <FiSend className="w-4 h-4 md:w-5 md:h-5" />
              <span className="text-xs md:text-sm font-medium">댓글/메시지</span>
            </button>
          </div>
          {/* 캡션 수정버튼 */}
          <Button
            className="text-xs h-[25px] pt-[3px] pb-[5px] pl-[8px] pr-[8px]"
            onClick={() => {
              setEditCaptions(true);
              setDialogCaption(imageData.caption ?? "");
              setDialogHashTag(imageData.hashtags ?? "");
            }}
            disabled={
              editCaptions ||
              captionsGenerate ||
              publishingAll ||
              publishingIndices.includes(index)
            }
          >
            {t("userPost.buttons.editCaptions")}
          </Button>
        </div>

        {/* 계정이름 area */}
        <div className="flex justify-between items-center text-xs p-[5px]">
          <span className="font-semibold mr-1">{accountName}</span>
        </div>

        {editCaptions && (
          <Dialog
            open={editCaptions}
            onOpenChange={(open) => !open && setEditCaptions(false)}
          >
            <DialogContent className="max-w-[850px] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{t("captionsDialog.title")}</DialogTitle>
                <DialogDescription>
                  {t("captionsDialog.description")}
                </DialogDescription>
              </DialogHeader>
              <div className="pt-[10px] max-h-[400px] overflow-y-auto">
                {/* 키워드 아코디언 */}
                <div className="mb-[20px]">
                  <Accordion
                    type="single"
                    collapsible
                    className="border border-black-700 rounded-lg p-[15px]"
                  >
                    <AccordionItem value="item-1" className="border-[0px]">
                      <AccordionTrigger className="p-[0px]">
                        {t("captionsDialog.regeneratePrompt")}
                      </AccordionTrigger>
                      <AccordionContent className="p-[0px]">
                        {/* Tab Navigation */}
                        <div className="flex border-b space-x-2 mt-4">
                          {["trending", "related"].map((tab) => (
                            <button
                              key={tab}
                              onClick={() =>
                                setActiveTab(tab as "trending" | "related")
                              }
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

                        {/* 키워드 재생성 버튼 - 탭이 연관키워드 일때만 */}
                        {activeTab === "related" && (
                          <div className="flex justify-end mt-4">
                            <button
                              className="flex justify-center items-center rounded-[5px] text-xs py-2 px-3.5 border border-gray-700"
                              onClick={() => createRelationKeywords(userInfo)}
                            >
                              <FiRefreshCcw />{" "}
                              {t("captionsDialog.regenerateKeywords")}
                            </button>
                          </div>
                        )}

                        {/* Keyword Selection */}
                        <div className="flex flex-wrap gap-2 mt-4">
                          {activeTab === "trending" ? (
                            isLoadingTrends ? (
                              <div className="flex justify-center py-4">
                                <div className="w-6 h-6 border-2 border-gray-300 border-t-black rounded-full animate-spin" />
                              </div>
                            ) : trendsError ? (
                              <div className="text-center text-red-500 py-4">
                                {t("captionsDialog.trendingError")}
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
                                {t("captionsDialog.noTrendingKeywords")}
                              </div>
                            )
                          ) : relationKeywords.length > 0 ? (
                            relationKeywords.map((keyword, idx) => (
                              <KeywordButton
                                key={idx}
                                keyword={keyword}
                                index={index}
                                selectedKeywords={selectedKeywords}
                                handleKeywordSelect={handleKeywordSelect}
                              />
                            ))
                          ) : (
                            <div className="flex flex-col justify-center items-center w-full text-gray-500 py-4">
                              {t("captionsDialog.noRelationKeywords")}
                            </div>
                          )}
                        </div>

                        {/* selected keyword list */}
                        <div className="mt-6">
                          <textarea
                            value={keywordText}
                            onChange={(e) => setKeywordText(e.target.value)}
                            disabled={isCaptionsSaving || captionsGenerate}
                            className="w-full p-3 border border-gray-300 rounded-lg min-h-[100px] text-sm resize-none overflow-auto"
                            placeholder={t("captionsDialog.captionPlaceholder")}
                          />
                        </div>
                        <div className="my-[10px]">
                          <Button
                            onClick={() => createNewCaptions()}
                            disabled={captionsGenerate}
                            className="w-full bg-gradient-to-r from-pink-500 to-purple-500"
                          >
                            {t("captionsDialog.applyButton")}
                          </Button>
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  </Accordion>
                </div>

                {/* 캡션 */}
                <div className="mb-[10px] ml-[5px]">
                  {t("captionsDialog.captionLabel")}
                </div>
                <div className="mb-[20px]">
                  <Textarea
                    value={dialogCaption ?? ""}
                    onChange={(e) => setDialogCaption(e.target.value)}
                    disabled={isCaptionsSaving || captionsGenerate}
                    placeholder={t("captionsDialog.captionPlaceholder")}
                    className="w-full min-h-[80px] text-sm resize-none bg-gray-50 border-gray-200 focus:ring-purple-500 focus:border-purple-500"
                  />
                </div>

                {/* 해시태그 */}
                <div className="mb-[10px] ml-[5px]">
                  {t("captionsDialog.hashtagLabel")}
                </div>
                <div className="mb-[20px]">
                  <Textarea
                    value={dialogHashTag ?? ""}
                    onChange={(e) => setDialogHashTag(e.target.value)}
                    disabled={isCaptionsSaving || captionsGenerate}
                    placeholder={t("captionsDialog.hashTagsPlaceholder")}
                    className="w-full min-h-[80px] text-sm resize-none bg-gray-50 border-gray-200 focus:ring-purple-500 focus:border-purple-500"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-xs"
                  disabled={isCaptionsSaving || captionsGenerate}
                  onClick={() => setEditCaptions(false)}
                >
                  {t("captionsDialog.cancel")}
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  className="text-xs"
                  disabled={isCaptionsSaving || captionsGenerate}
                  onClick={saveCaptionsToServer}
                >
                  {t("captionsDialog.save")}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}

        {/* caption area */}
        <div className="mt-1 text-xs md:text-sm line-clamp-3 md:line-clamp-none whitespace-pre">
          {captionsGenerate ? (
            <div className="min-h-[120px] space-y-2 mt-2 border-gray-200">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          ) : (
            <Textarea
              value={imageData.caption ?? ""}
              onChange={() => {}}
              placeholder={t("captionsDialog.captionPlaceholder")}
              className="w-full min-h-[80px] text-sm resize-none bg-gray-50 border-gray-200 focus:ring-purple-500 focus:border-purple-500 overflow-hidden"
            />
          )}
        </div>

        {/* hashTag area */}
        <div className="mt-1 text-xs md:text-sm text-blue-500 whitespace-pre">
          {captionsGenerate ? (
            <div className="min-h-[80px] space-y-2 mt-2 border-gray-200">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          ) : (
            <Textarea
              value={imageData.hashtags ?? ""}
              onChange={() => {}}
              className="w-full min-h-[80px] text-sm resize-none bg-gray-50 border-gray-200 focus:ring-purple-500 focus:border-purple-500"
              disabled={publishingAll || publishingIndices.includes(index)}
            />
          )}
        </div>

        {/* date area */}
        <div className="flex items-center justify-between mt-1">
          <div className="flex items-center gap-1 w-full">
            {editingSchedule ? (
              <p className="text-gray-500 text-xs">
                {t("schedule.selectDateTime")}
              </p>
            ) : (
              <button
                onClick={handleEditScheduleClick}
                className="text-gray-500 hover:text-gray-700 hover:bg-gray-50 text-xs text-left flex items-center group w-full rounded px-1 py-0.5 transition-colors"
                aria-label={t("aria.editSchedule")}
              >
                {imageData.scheduledFor ? (
                  <div className="flex items-center flex-wrap">
                    <span className="uppercase">
                      {imageData.scheduledFor.toLocaleDateString("en-US", {
                        month: "long",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                    <span className="ml-1">
                      at{" "}
                      {imageData.scheduledFor.toLocaleTimeString("en-US", {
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
                    <span>{t("userPost.scheduleDate")}</span>
                    <FiCalendar className="w-3 h-3 ml-1 text-blue-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Schedule Overlay */}
      {editingSchedule && (
        <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-10">
          <div className="bg-white rounded-md p-3 w-[90%] max-w-xs">
            <div className="flex justify-between items-center mb-2">
              <h3 className="font-semibold text-base">
                {t("scheduleDialog.title")}
              </h3>
              <button
                onClick={() => setEditingSchedule(false)}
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
              selected={editingDate}
              onSelect={(date) => handleDateChange(date!)}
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
                onClick={() => setEditingSchedule(false)}
                className="text-xs"
              >
                {t("common:cancel")}
              </Button>
              <Button
                variant="default"
                size="sm"
                onClick={() => handleScheduleChange()}
                className="text-xs"
              >
                {t("scheduleDialog.saveButton")}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 이미지 교체 창 */}
      {editImage && (
        <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-10">
          <div className="bg-white rounded-md p-3 w-[90%] max-w-xs">
            <div className="flex justify-between items-center mb-2">
              <h3 className="font-semibold text-base">
                {t("userPost.editImage.title")}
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
              {t("userPost.editImage.description")}
            </p>
            <ImageCropper
              onImagesChange={handleImageSelect}
              maxFiles={1}
              allowVideos={true}
            />
          </div>
        </div>
      )}

      {/* Download Image & publishSinglePost */}
      <div className="px-2 md:px-3 pb-2 md:pb-3 mt-auto flex flex-col gap-2">
        {/* Download Image */}
        <div className="bg-gradient-to-r from-pink-500 to-purple-500 rounded-md p-0.5">
          <DownloadButton
            mediaUrl={imageData.url}
            mediaType={imageData.isVideo ? "video" : "image"}
            overlayText={
              imageData.headline || t("imageTitleDefault", { index: index + 1 })
            }
            caption={imageData.caption || ""}
            className="w-full text-xs md:text-sm h-8 md:h-9 bg-white text-pink-600 hover:bg-gray-50"
          />
        </div>

        {/* publishSinglePost */}
        <Button
          onClick={handlePublishSinglePostClick}
          className="w-full text-xs md:text-sm h-8 md:h-9"
          variant="outline"
          size="sm"
          disabled={publishingIndices.includes(index) || publishingAll}
        >
          {publishingIndices.includes(index) ? (
            <span className="flex items-center justify-center">
              <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2"></div>
              {t("userPost.buttons.publishing")}
            </span>
          ) : (
            t("userPost.buttons.publishSingle")
          )}
        </Button>
      </div>

      {/* Comment Message Popup */}
      <Dialog open={showCommentMessagePopup} onOpenChange={setShowCommentMessagePopup}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-center text-lg font-semibold">
              댓글이 달리면 메세지가 자동으로 보내져요!
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            {/* Activation Toggle */}
            <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
              <Checkbox
                id="activate-feature"
                checked={isCommentMessageActive}
                onCheckedChange={(checked) => setIsCommentMessageActive(checked as boolean)}
                className="data-[state=checked]:bg-pink-500 data-[state=checked]:border-pink-500"
              />
              <label
                htmlFor="activate-feature"
                className="text-sm font-medium text-gray-900 cursor-pointer"
              >
                댓글을 달면 DM을 보내고싶어요
              </label>
            </div>

            {/* Keywords Input - Only show when activated */}
            {isCommentMessageActive && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    댓글에 이 단어가 포함되어 있으면
                  </label>
                  <Input
                    value={commentKeywords}
                    onChange={(e) => setCommentKeywords(e.target.value)}
                    placeholder="키워드를 입력하세요"
                    className="w-full"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    이 내용을 메세지로 보낼게요
                  </label>
                  <Textarea
                    value={autoMessage}
                    onChange={(e) => setAutoMessage(e.target.value)}
                    placeholder="자동으로 보낼 메시지 내용을 입력하세요"
                    className="w-full min-h-[100px] resize-none"
                  />
                </div>
              </>
            )}
          </div>
          <div className="flex justify-center gap-3 pt-4">
            <Button
              variant="outline"
              onClick={() => setShowCommentMessagePopup(false)}
            >
              취소
            </Button>
            <Button
              onClick={() => {
                console.log("Active:", isCommentMessageActive);
                console.log("Keywords:", commentKeywords);
                console.log("Auto message:", autoMessage);
                setShowCommentMessagePopup(false);
              }}
              className="bg-gradient-to-r from-pink-500 to-purple-500 text-white"
            >
              저장
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

export default UserPost;
