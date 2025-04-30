import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useToast } from '@chakra-ui/react';
import { useTranslation } from 'react-i18next';

export default function PostPreview() {
	const [location, setLocation] = useLocation();
	const { toast } = useToast();
	const { t } = useTranslation('common');
	const [images, setImages] = useState<ImageData[]>([]);
	const [accountName, setAccountName] = useState<string>('');
	const [accountBio, setAccountBio] = useState<string>('');
	const [businessName, setBusinessName] = useState<string>('');
	const [loading, setLoading] = useState(true); // Keep true initially
	const [publishingAll, setPublishingAll] = useState(false);
	const [publishingIndices, setPublishingIndices] = useState<number[]>([]);
	const [imageTitles, setImageTitles] = useState<string[]>([]);
	const [userId, setUserId] = useState<number | null>(null);
	const [userInfo, setUserInfo] = useState<any>(null);
	const [postDates, setPostDates] = useState<Date[]>([]);
	const [editingDateIndex, setEditingDateIndex] = useState<number | null>(null);
	const [deleteConfirmIndex, setDeleteConfirmIndex] = useState<number | null>(null);
	const [editingImageIndex, setEditingImageIndex] = useState<number | null>(null);
	const [menuOpenIndex, setMenuOpenIndex] = useState<number | null>(null);
	const [editingCaptionIndex, setEditingCaptionIndex] = useState<number | null>(null);
	const [editedCaptions, setEditedCaptions] = useState<{[key: number]: string}>({});
	const [textGenerateIndex, setTextGenerateIndex] = useState<number | null>(null);
	const [selectedKeywords, setSelectedKeywords] = useState<{[key: number]: string[]}>({});
	const [captionText, setCaptionText] = useState<string>('');
	const [activeTab, setActiveTab] = useState<'trending' | 'related'>('trending');
	const [trendingKeywords, setTrendingKeywords] = useState<string[]>([]);
	const [editingTime, setEditingTime] = useState<{hour: string, minute: string}>({
		hour: '10',
		minute: '00'
	});
	const [pendingImages, setPendingImages] = useState<{index: number, files: File[]}[]>([]);
	const [isProcessingImage, setIsProcessingImage] = useState(false);
	const [sharedPrompt, setSharedPrompt] = useState<string>('');
	const [isEditingPrompt, setIsEditingPrompt] = useState(false);
	const [generatingCaptions, setGeneratingCaptions] = useState<{[key: number]: boolean}>({});
	const captionsGeneratedRef = useRef(false);

	// --- State for post-upload refresh ---\n
	const [isRefreshingAfterUpload, setIsRefreshingAfterUpload] = useState(false);
	const [refreshAttempt, setRefreshAttempt] = useState(0);
	const [previousPostCount, setPreviousPostCount] = useState(0);
	const MAX_REFRESH_ATTEMPTS = 3;
	// --- End State ---\n

	// Fetch trending keywords\n
	// ... existing code ...\n
	// Fetch account data and draft posts from server
	useEffect(() => {
		const fetchDraftPosts = async () => {
			setLoading(true);
			try {
				const savedAccount = sessionStorage.getItem("accountInfo");
				const userInfoJson = sessionStorage.getItem("userInfo");
				let userId = null;

				if (userInfoJson) {
					try {
						const userInfo = JSON.parse(userInfoJson);
						userId = userInfo.id;
						setAccountName(userInfo.username || "");
						// Also set user info state
						setUserInfo(userInfo);
					} catch (e) {
						console.error(t('error.parsingUserInfo'), e);
					}
				}

				if (!userId && savedAccount) {
					try {
						const accountInfo = JSON.parse(savedAccount);
						userId = accountInfo.userId;
						setAccountName(accountInfo.username || accountInfo.accountName || "");
					} catch (e) {
						console.error(t('error.parsingAccountInfo'), e);
					}
				}
				
				// Set the user ID state after determining it
				setUserId(userId);

				if (userId) {
					// Fetch Instagram account information
					try {
						console.log('Fetching Instagram account data for user ID:', userId);
						const accountsResponse = await fetch(`/api/instagram-accounts/${userId}`);
						if (accountsResponse.ok) {
							const accountsData = await accountsResponse.json();
							if (accountsData.success && accountsData.accounts && accountsData.accounts.length > 0) {
								const instagramAccount = accountsData.accounts[0];
								setAccountName(instagramAccount.username || instagramAccount.accountName || "");
								setBusinessName(instagramAccount.businessName || "");
								setAccountBio(instagramAccount.bio || "");
							} else { /* Handle no accounts */ }
						} else { /* Handle non-OK response */ }
					} catch (error) { console.error('Error fetching Instagram account data:', error); }
					
					// Then fetch the draft posts
					const response = await fetch(`/api/draft-posts/${userId}`);
					if (!response.ok) {
						throw new Error(t('error.fetchDraftPosts'));
					}
					const data = await response.json();

					if (data.success && Array.isArray(data.posts) && data.posts.length > 0) {
						const draftImages = data.posts.map((post: any) => {
							const isVideo = /\.(mp4|mov|webm|avi|mkv)$/i.test(post.imageUrl || '');
							return {
								url: post.imageUrl,
								originalName: post.imageUrl?.split('/').pop() || 'media.unknown',
								fileName: post.imageUrl?.split('/').pop() || 'media.unknown',
								width: 500, height: 500, id: post.id, caption: post.caption, hashtags: post.hashtags,
								scheduledFor: post.scheduledFor ? new Date(post.scheduledFor) : null,
								isVideo: isVideo, type: isVideo ? 'video' : 'image' as ('video' | 'image'),
							};
						});
						setImages(draftImages);
						setImageTitles(draftImages.map((_: any, index: number) => t('imageTitleDefault', { index: index + 1 })));
						const initialDates = draftImages.map((post: any, index: number) => {
							if (post.scheduledFor) return new Date(post.scheduledFor);
							const date = new Date(); date.setDate(date.getDate() + index);
							const kstOffset = 9 * 60; const localOffset = date.getTimezoneOffset();
							const totalOffsetMinutes = kstOffset + localOffset;
							date.setHours(10, 0, 0, 0); date.setMinutes(date.getMinutes() + totalOffsetMinutes);
							return date;
						});
						setPostDates(initialDates);
						const captionsMap: {[key: number]: string} = {};
						let foundCaptions = false;
						draftImages.forEach((image: any, index: number) => { 
							if (image.caption && image.caption.trim() !== '') {
								captionsMap[index] = image.caption;
								foundCaptions = true;
							}
						});
						setEditedCaptions(captionsMap);
						
						// Mark captions as generated only if some were found
						if (foundCaptions) {
							captionsGeneratedRef.current = true;
							console.log("Using existing captions from database - caption generation skipped");
						} else {
							 captionsGeneratedRef.current = false; // Ensure it's false if no captions found
						}
					} else {
						// No posts found or data success false
						setImages([]); // Clear state
						setImageTitles([]);
						setPostDates([]);
						setEditedCaptions({});
						captionsGeneratedRef.current = false;
						fallbackToSessionStorage(); // Try session storage if API empty
					}
				} else {
					// No userId found
					fallbackToSessionStorage();
				}
			} catch (error) {
				console.error(t('error.fetchDraftPostsGeneric'), error);
				fallbackToSessionStorage();
			} finally {
				setLoading(false);
			}
		};

		const fallbackToSessionStorage = () => {
			console.log(t('log.fallbackToSessionStorage'));
			const savedImages = sessionStorage.getItem("uploadedImages");
			const savedAccount = sessionStorage.getItem("accountInfo");
			if (savedImages) {
				try {
					const parsedImages = JSON.parse(savedImages);
					setImages(parsedImages);
					setImageTitles(parsedImages.map((_: any, index: number) => t('imageTitleDefault', { index: index + 1 })));
					const initialDates = parsedImages.map((_: any, index: number) => {
						const date = new Date(); date.setDate(date.getDate() + index);
						const kstOffset = 9 * 60; const localOffset = date.getTimezoneOffset();
						const totalOffsetMinutes = kstOffset + localOffset;
						date.setHours(10, 0, 0, 0); date.setMinutes(date.getMinutes() + totalOffsetMinutes);
						return date;
					});
					setPostDates(initialDates);
					setEditedCaptions({}); // Clear captions from potential previous state
					captionsGeneratedRef.current = false; // Allow caption generation
				} catch (e) {
					console.error(t('error.parsingSavedImages'), e);
					setImages([]); // Clear state on error
				}
			} else {
				 setImages([]); // Clear state if no saved images
			}
			// Set account info from session (similar to before)
			 if (savedAccount) {
				try {
					const accountInfo = JSON.parse(savedAccount);
					setAccountName(accountInfo.username || "");
					setAccountBio(accountInfo.bio || "");
					setBusinessName(accountInfo.businessName || "");
				} catch (e) { console.error(t('error.parsingAccountInfo'), e); }
			}
		};

		// Fetch data immediately on component mount
		fetchDraftPosts();
		
	}, [t]); // Dependency array - runs primarily on mount

	// --- Post-Upload Refresh Effect ---\n
	useEffect(() => {
		let timeoutId: NodeJS.Timeout | null = null;

		if (isRefreshingAfterUpload && refreshAttempt > 0 && refreshAttempt <= MAX_REFRESH_ATTEMPTS) {
			const delay = refreshAttempt === 1 ? 2000 : 4000; // 2s first attempt, 4s after\n
			console.log(`Refresh attempt ${refreshAttempt}, waiting ${delay}ms...`);

			timeoutId = setTimeout(() => {
				console.log(`Refresh attempt ${refreshAttempt}: Performing fetch...`);
				// Re-use the fetch logic defined in the other useEffect\n
				// Need to define performFetch outside or pass it down - let's redefine for now\n
				const performRefreshFetch = async () => {
					setLoading(true);
					try {
						// Fetch logic (simplified, assuming userId is stable now)\n
						if (userId) {
							const response = await fetch(`/api/draft-posts/${userId}`);
							if (!response.ok) throw new Error('Refresh fetch failed');
							const data = await response.json();
							if (data.success && Array.isArray(data.posts)) {
								// Update state based on fetched data (similar to performFetch)\n
								const draftImages = data.posts.map((post: any) => { /* ... map post data ... */
									const isVideo = /\.(mp4|mov|webm|avi|mkv)$/i.test(post.imageUrl || '');
									return {
										url: post.imageUrl,
										originalName: post.imageUrl?.split('/').pop() || 'media.unknown',
										fileName: post.imageUrl?.split('/').pop() || 'media.unknown',
										width: 500, height: 500, id: post.id, caption: post.caption, hashtags: post.hashtags,
										scheduledFor: post.scheduledFor ? new Date(post.scheduledFor) : null,
										isVideo: isVideo, type: isVideo ? 'video' : 'image' as ('video' | 'image'),
									};
								});
								setImages(draftImages); // Update images\n
								// Update other states like titles, dates, captions... \n
								setImageTitles(draftImages.map((_: any, index: number) => t('imageTitleDefault', { index: index + 1 })));
								// ... (rest of state updates) ... \n
								console.log(`Refresh attempt ${refreshAttempt}: Fetch successful, ${draftImages.length} posts.`);

								// Check if successful or max attempts reached AFTER state update\n

