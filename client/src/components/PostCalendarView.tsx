import { useState, useMemo } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FiCalendar, FiGrid, FiImage, FiVideo } from "react-icons/fi";
import { ImageData } from "@/pages/PostPreview";
import { format, isSameDay } from "date-fns";
import UserPost from "./UserPost";

interface PostCalendarViewProps {
  images: ImageData[];
  onDateSelect?: (date: Date) => void;
  onPostClick?: (post: ImageData, index: number) => void;
  userInfo?: any;
  accountName?: string;
  accountBio?: string;
  businessName?: string;
  linkedInstagram?: boolean;
  handlePublishSinglePost?: (index: number) => void;
  publishingIndices?: number[];
  publishingAll?: boolean;
  handleDeletePost?: (index: number) => void;
  trendingKeywords?: string[];
  isLoadingTrends?: boolean;
  trendsError?: Error | null;
  relationKeywords?: string[];
  createRelationKeywords?: (userInfo: any) => Promise<void>;
  customPrompt?: string;
}

export function PostCalendarView({ 
  images, 
  onDateSelect,
  onPostClick,
  userInfo,
  accountName = "",
  accountBio = "",
  businessName = "",
  linkedInstagram = false,
  handlePublishSinglePost = () => {},
  publishingIndices = [],
  publishingAll = false,
  handleDeletePost = () => {},
  trendingKeywords = [],
  isLoadingTrends = false,
  trendsError = null,
  relationKeywords = [],
  createRelationKeywords = async () => {},
  customPrompt = ""
}: PostCalendarViewProps) {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [viewMode, setViewMode] = useState<"calendar" | "list">("calendar");
  const [selectedPost, setSelectedPost] = useState<{ post: ImageData; index: number } | null>(null);
  const [showPostModal, setShowPostModal] = useState(false);

  // Group posts by date
  const postsByDate = useMemo(() => {
    const grouped: { [key: string]: { posts: ImageData[]; indices: number[] } } = {};
    
    images.forEach((image, index) => {
      if (image.scheduledFor) {
        const dateKey = format(image.scheduledFor, 'yyyy-MM-dd');
        if (!grouped[dateKey]) {
          grouped[dateKey] = { posts: [], indices: [] };
        }
        grouped[dateKey].posts.push(image);
        grouped[dateKey].indices.push(index);
      }
    });
    
    return grouped;
  }, [images]);

  // Get posts for selected date
  const selectedDatePosts = useMemo(() => {
    if (!selectedDate) return { posts: [], indices: [] };
    
    const dateKey = format(selectedDate, 'yyyy-MM-dd');
    return postsByDate[dateKey] || { posts: [], indices: [] };
  }, [selectedDate, postsByDate]);

  // Get all scheduled dates for calendar highlighting
  const scheduledDates = useMemo(() => {
    return Object.keys(postsByDate).map(dateStr => new Date(dateStr));
  }, [postsByDate]);

  const handleDateSelect = (date: Date | undefined) => {
    setSelectedDate(date);
    if (date && onDateSelect) {
      onDateSelect(date);
    }
  };

  const handlePostModalClick = (post: ImageData, index: number) => {
    setSelectedPost({ post, index });
    setShowPostModal(true);
  };

  // Custom day renderer for calendar to show post thumbnails
  const dayRenderer = (date: Date) => {
    const dateKey = format(date, 'yyyy-MM-dd');
    const dayPosts = postsByDate[dateKey];
    
    return (
      <div className="relative w-full h-full flex flex-col items-center justify-center p-0.5">
        <span className="text-sm">{format(date, 'd')}</span>
        {dayPosts && dayPosts.posts.length > 0 && (
          <div className="absolute bottom-0.5 left-0.5 right-0.5 flex gap-0.5 justify-center">
            {dayPosts.posts.slice(0, 3).map((post, idx) => (
              <div
                key={idx}
                className="w-1.5 h-1.5 rounded-sm overflow-hidden bg-gray-200 flex-shrink-0"
              >
                {post.isVideo || post.type === "video" ? (
                  <div className="w-full h-full bg-gradient-to-r from-pink-500 to-purple-500"></div>
                ) : (
                  <img
                    src={post.url || `/uploads/${post.imageName}`}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
            ))}
            {dayPosts.posts.length > 3 && (
              <div className="w-1.5 h-1.5 rounded-sm bg-gray-400 flex items-center justify-center">
                <span className="text-white text-xs">+</span>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  if (viewMode === "list") {
    // List view of all scheduled posts
    const allScheduledPosts = images
      .map((image, index) => ({ ...image, originalIndex: index }))
      .filter(image => image.scheduledFor)
      .sort((a, b) => new Date(a.scheduledFor!).getTime() - new Date(b.scheduledFor!).getTime());

    return (
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <FiCalendar className="w-5 h-5 text-pink-500" />
              Scheduled Posts
            </CardTitle>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setViewMode("calendar")}
                className="flex items-center gap-2"
              >
                <FiCalendar className="w-4 h-4" />
                Calendar
              </Button>
              <Button
                variant="default"
                size="sm"
                className="flex items-center gap-2"
              >
                <FiGrid className="w-4 h-4" />
                List
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {allScheduledPosts.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <FiCalendar className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p className="text-sm">No scheduled posts yet</p>
              </div>
            ) : (
              allScheduledPosts.map((post, idx) => (
                <div
                  key={`${post.originalIndex}-${idx}`}
                  className="flex items-center gap-3 p-3 border rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                  onClick={() => onPostClick?.(post, post.originalIndex)}
                >
                  <div className="w-12 h-12 rounded-lg overflow-hidden flex-shrink-0 bg-gray-100">
                    {post.isVideo || post.type === "video" ? (
                      <div className="w-full h-full flex items-center justify-center bg-gray-200">
                        <FiVideo className="w-5 h-5 text-gray-500" />
                      </div>
                    ) : (
                      <img
                        src={post.url || `/uploads/${post.imageName}`}
                        alt={post.imageName}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <div className="flex-grow min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="secondary" className="text-xs">
                        {format(post.scheduledFor!, 'MMM dd, yyyy')}
                      </Badge>
                      <Badge variant="outline" className="text-xs">
                        {format(post.scheduledFor!, 'HH:mm')}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-600 truncate">
                      {post.headline || post.caption || 'No caption'}
                    </p>
                  </div>
                  {post.isVideo || post.type === "video" ? (
                    <FiVideo className="w-4 h-4 text-gray-400" />
                  ) : (
                    <FiImage className="w-4 h-4 text-gray-400" />
                  )}
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <FiCalendar className="w-5 h-5 text-pink-500" />
            Post Calendar
          </CardTitle>
          <div className="flex gap-2">
            <Button
              variant="default"
              size="sm"
              className="flex items-center gap-2"
            >
              <FiCalendar className="w-4 h-4" />
              Calendar
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setViewMode("list")}
              className="flex items-center gap-2"
            >
              <FiGrid className="w-4 h-4" />
              List
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Calendar */}
          <div className="lg:col-span-2">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={handleDateSelect}
              className="rounded-md border w-full [&_td]:p-1 [&_button]:h-10 [&_button]:w-10"
              modifiers={{
                hasPost: scheduledDates
              }}
              modifiersStyles={{
                hasPost: {
                  backgroundColor: 'rgb(219 234 254)',
                  color: 'rgb(37 99 235)',
                  fontWeight: '600'
                }
              }}
              components={{
                Day: (props: any) => {
                  const { date, displayMonth, ...buttonProps } = props;
                  const dateKey = format(date, 'yyyy-MM-dd');
                  const dayPosts = postsByDate[dateKey];
                  const firstPost = dayPosts?.posts[0];
                  
                  const handleClick = (e: React.MouseEvent) => {
                    e.preventDefault();
                    handleDateSelect(date);
                  };
                  
                  return (
                    <button 
                      {...buttonProps}
                      onClick={handleClick}
                      className="relative h-10 w-10 p-0 font-normal text-xs hover:opacity-80 transition-opacity overflow-hidden rounded-sm border border-transparent"
                    >
                      {firstPost ? (
                        <div className="relative w-full h-full">
                          {/* Background image/video indicator */}
                          {firstPost.isVideo || firstPost.type === "video" ? (
                            <div className="w-full h-full bg-gradient-to-br from-pink-500 to-purple-500"></div>
                          ) : (
                            <img
                              src={firstPost.url || `/uploads/${firstPost.imageName}`}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          )}
                          
                          {/* Date overlay with semi-transparent background */}
                          <div className="absolute inset-0 flex items-center justify-center">
                            <span className="text-white text-xs font-semibold bg-black/60 px-1 py-0.5 rounded text-center leading-none backdrop-blur-sm">
                              {format(date, 'd')}
                            </span>
                          </div>
                          
                          {/* Multiple posts indicator */}
                          {dayPosts.posts.length > 1 && (
                            <div className="absolute top-0.5 right-0.5 w-3 h-3 bg-blue-500 rounded-full flex items-center justify-center">
                              <span className="text-white text-[8px] font-bold leading-none">
                                {dayPosts.posts.length > 9 ? '9+' : dayPosts.posts.length}
                              </span>
                            </div>
                          )}
                        </div>
                      ) : (
                        /* Regular date display for days without posts */
                        <div className="relative w-full h-full flex items-center justify-center hover:bg-accent hover:text-accent-foreground rounded-sm">
                          <span className="text-xs">{format(date, 'd')}</span>
                        </div>
                      )}
                    </button>
                  );
                }
              }}
            />
          </div>

          {/* Selected Date Posts */}
          <div className="space-y-3">
            <h3 className="font-semibold text-sm text-gray-700">
              {selectedDate ? format(selectedDate, 'MMMM d, yyyy') : 'Select a date'}
            </h3>
            
            {selectedDatePosts.posts.length === 0 ? (
              <div className="text-center py-6 text-gray-500">
                <FiImage className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                <p className="text-xs">No posts scheduled</p>
              </div>
            ) : (
              <div className="space-y-2">
                {selectedDatePosts.posts.map((post, idx) => (
                  <div
                    key={`${selectedDatePosts.indices[idx]}-${idx}`}
                    className="flex items-center gap-2 p-2 border rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                    onClick={() => handlePostModalClick(post, selectedDatePosts.indices[idx])}
                  >
                    <div className="w-10 h-10 rounded overflow-hidden flex-shrink-0 bg-gray-100">
                      {post.isVideo || post.type === "video" ? (
                        <div className="w-full h-full flex items-center justify-center bg-gray-200">
                          <FiVideo className="w-4 h-4 text-gray-500" />
                        </div>
                      ) : (
                        <img
                          src={post.url || `/uploads/${post.imageName}`}
                          alt={post.imageName}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div className="flex-grow min-w-0">
                      <div className="text-xs text-gray-500 mb-1">
                        {format(post.scheduledFor!, 'HH:mm')}
                      </div>
                      <p className="text-xs text-gray-600 truncate">
                        {post.headline || post.caption || 'No caption'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </CardContent>

      {/* Post Detail Modal */}
      <Dialog open={showPostModal} onOpenChange={setShowPostModal}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto p-0">
          <DialogHeader className="sr-only">
            <DialogTitle>Post Details</DialogTitle>
          </DialogHeader>
          {selectedPost && (
            <UserPost
              userInfo={userInfo}
              image={selectedPost.post}
              index={selectedPost.index}
              accountName={accountName}
              accountBio={accountBio}
              businessName={businessName}
              linkedInstagram={linkedInstagram}
              handlePublishSinglePost={handlePublishSinglePost}
              publishingIndices={publishingIndices}
              publishingAll={publishingAll}
              handleDeletePost={(index) => {
                handleDeletePost(index);
                setShowPostModal(false);
              }}
              trendingKeywords={trendingKeywords}
              isLoadingTrends={isLoadingTrends}
              trendsError={trendsError}
              relationKeywords={relationKeywords}
              createRelationKeywords={createRelationKeywords}
              customPrompt={customPrompt}
            />
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}