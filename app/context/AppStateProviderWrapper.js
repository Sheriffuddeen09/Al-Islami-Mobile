import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import ThemeLoader from "../layout/ThemeLoader";
import api from "../Api/axios";
import { useAuth } from "../layout/AuthProvider";
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import RealtimeListener from "../components/RealtimeListener";
import { decryptMessage } from "../utils/decryptMessage";

const AppStateContext = createContext(null);

export function AppStateProviderWrapper({ children }) {
  const { authUser } = useAuth();

  // ==========================================
  // POST / MEDIA / COMMENTS
  // ==========================================

  const [image, setImage] = useState(null);
  const [video, setVideo] = useState(null);
  const [postComments, setPostComments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showUsersPopup, setShowUsersPopup] = useState(false);
  const [newComment, setNewComment] = useState("");
  const [showEmoji, setShowEmoji] = useState(false);
  const [emojiList, setEmojiList] = useState([
    "❤️",
    "👍",
    "😂",
    "😮",
    "😢",
    "🔥",
  ]);
  const [post, setPost] = useState(null);
  const [commentsByPost, setCommentsByPost] = useState({});
  const [postIdModal, setPostIdModal] = useState(null);

  // ==========================================
  // COUNTS
  // ==========================================

  const [friendCount, setFriendCount] = useState(0);
  const [homeCount, setHomeCount] = useState(0);
  const [videoCount, setVideoCount] = useState(0);
  const [reelCount, setReelCount] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadNotification, setUnreadNotification] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);
  const [pendingRequests, setPendingRequests] = useState(0);

  // ==========================================
  // REELS
  // ==========================================

  const [myReels, setMyReels] = useState([]);
  const [reelUsers, setReelUsers] = useState([]);
  const [reelLoading, setReelLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedUserIndex, setSelectedUserIndex] = useState(null);
  const [mediaIndex, setMediaIndex] = useState(0);
  const [selectedReelIndex, setSelectedReelIndex] = useState(0);

  const [showOptions, setShowOptions] = useState(false);
  const [message, setMessage] = useState("");
  const [progress, setProgress] = useState(0);
  const [reaction, setReaction] = useState(null);

  const [open, setOpen] = useState(false);
  const [openReport, setOpenReport] = useState(false);
  const [showImagePicker, setShowImagePicker] = useState(false);
  const [messageOpenShare, setMessageOpenShare] = useState(false);
  const [shares, setShares] = useState(false);
  const [sending, setSending] = useState(false);

  // ==========================================
  // FEED
  // ==========================================

  const [feedLoading, setFeedLoading] = useState(true);
  const [feedRefreshing, setFeedRefreshing] = useState(false);
  const [feedLoaded, setFeedLoaded] = useState(false);

  const [feedProducts, setFeedProducts] = useState([]);
  const [feedReels, setFeedReels] = useState([]);

  const [hasMorePosts, setHasMorePosts] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState(false);
  const [waitingForNetwork, setWaitingForNetwork] = useState(false);

  const feedSessionRef = useRef(null);
  const nextCursorRef = useRef(0);
  const hasMoreRef = useRef(true);
  const loadingMoreRef = useRef(false);
  const retryWhenOnlineRef = useRef(false);
  const requestVersionRef = useRef(0);

  // ==========================================
  // PRODUCTS
  // ==========================================

  const [products, setProducts] = useState([]);
  const [savedCount, setSavedCount] = useState(0);
  const [orderCount, setOrderCount] = useState(0);

  // ==========================================
  // USERS
  // ==========================================

  const [choice, setChoice] = useState("");
  const [selected, setSelected] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [loadingAdmin, setLoadingAdmin] = useState(false);
  const [loadingTeacher, setLoadingTeacher] = useState(false);
  const [loadingStudent, setLoadingStudent] = useState(false);

  const [currentUser, setCurrentUser] = useState(null);
  const [teachers, setTeachers] = useState([]);
  const [students, setStudents] = useState([]);
  const [admins, setAdmins] = useState([]);

  const [adminIncomingRequests, setAdminIncomingRequests] = useState([]);
  const [studentIncomingRequests, setStudentIncomingRequests] = useState([]);

  const [user, setUser] = useState(null);
  const [videos, setVideos] = useState([]);
  const [posts, setPosts] = useState([]);
  const [requestStatus, setRequestStatus] = useState({});
  const [coursetitles, setCoursetitles] = useState([]);

  // ==========================================
  // CHAT
  // ==========================================

  const [chats, setChats] = useState([]);
  const [messageOpen, setMessageOpen] = useState(false);
  const [activeChat, setActiveChat] = useState(null);
  const [messagesMap, setMessagesMap] = useState({});
  const [uiMode, setUiMode] = useState("closed");
  const [showSettings, setShowSettings] = useState(false);

  const [incomingCall, setIncomingCall] = useState(null);
  const [callMode, setCallMode] = useState(null);
  const [meetingData, setMeetingData] = useState(null);

  const [loadingChats, setLoadingChats] = useState(true);

  // ==========================================
  // JOBS / ADVERTISEMENTS / PROPOSALS
  // ==========================================

  const [show, setShow] = useState(false);
  const [jobProfile, setJobProfile] = useState(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showAdvertisement, setShowAdvertisement] = useState(false);
  const [showJobCreate, setShowJobCreate] = useState(false);

  const [loadingJob, setLoadingJob] = useState(false);
  const [jobs, setJobs] = useState([]);
  const [proposals, setProposals] = useState([]);
  const [loadingProposal, setLoadingProposal] = useState(false);
  const [categories, setCategories] = useState([]);

  // ==========================================
  // NOTIFICATIONS / BADGES
  // ==========================================

  const [notifications, setNotifications] = useState([]);
  const [loadingNotification, setLoadingNotification] = useState(false);

  const [badges, setBadges] = useState({
    total: 0,
  });


  const [feedVideoLoading, setFeedVideoLoading] = useState(false);
const [feedVideoRefreshing, setFeedVideoRefreshing] = useState(false);
const [feedVideoLoaded, setFeedVideoLoaded] = useState(false);

const [feedVideoProducts, setFeedVideoProducts] = useState([]);
const [feedEnded, setFeedEnded] = useState(false);
const [hasVideoMorePosts, setHasVideoMorePosts] = useState(true);
const [loadingVideoMore, setLoadingVideoMore] = useState(false);
const [loadMoreVideoError, setLoadMoreVideoError] = useState(false);
const [waitingForVideoNetwork, setWaitingForVideoNetwork] = useState(false);

const requestVideoVersionRef = useRef(0);
const retryVideoWhenOnlineRef = useRef(false);
const loadingMoreVideoRef = useRef(false);
const feedVideoSessionRef = useRef(null);
const nextCursorVideoRef = useRef(0);
const hasMoreVideoRef = useRef(true);
const lastVideoRef = useRef(null);

const [loadingAdminIncomingRequests, setLoadingAdminIncomingRequests] =
    useState(true);

const [loadingStudentIncomingRequests, setLoadingStudentIncomingRequests] =
    useState(true);

    const [requests, setRequests] = useState([]);
const [proposalRequests, setProposalRequests] = useState([]);
const [myRequests, setMyRequests] = useState([]);

const [myLoading, setMyLoading] = useState(true);
const [proposalLoading, setProposalLoading] = useState(false);
const [loadingRequests, setLoadingRequests] = useState(true);
const [proposalCounts, setProposalCounts] = useState(0);


const fetchChats = async () => {
    if (!authUser) return;

    try {
        setLoadingChats(true);

        const res = await api.get("/api/chats");

        const chatList = Array.isArray(res.data)
            ? res.data
            : [];

        const normalized = await Promise.all(
            chatList.map(async (chat) => {
                let latestMessage = chat.latest_message || null;

                if (chat.chat_key) {
                    await AsyncStorage.setItem(
                        `chat_key_${chat.id}`,
                        String(chat.chat_key)
                    );
                }

                const chatKey = await AsyncStorage.getItem(
                    `chat_key_${chat.id}`
                );

                if (
                    latestMessage?.message &&
                    latestMessage?.iv &&
                    chatKey
                ) {
                    try {
                        latestMessage = {
                            ...latestMessage,
                            message: await decryptMessage(
                                latestMessage.message,
                                latestMessage.iv,
                                chatKey
                            ),
                        };
                    } catch (error) {
                        console.error(
                            "Decrypt latest message failed:",
                            {
                                chatId: chat.id,
                                messageId: latestMessage.id,
                                error,
                            }
                        );

                        latestMessage = {
                            ...latestMessage,
                            message: "Unable to decrypt message",
                        };
                    }
                }

                let latestMessagePreview = "";

                if (latestMessage) {
                    switch (latestMessage.type) {
                        case "voice":
                            latestMessagePreview = "🎤 Voice message";
                            break;

                        case "image":
                            latestMessagePreview = "📷 Image";
                            break;

                        case "video":
                            latestMessagePreview = "🎥 Video";
                            break;

                        case "audio":
                            latestMessagePreview = "🎧 Audio";
                            break;

                        case "file":
                            latestMessagePreview = "📎 Document";
                            break;

                        default:
                            latestMessagePreview =
                                latestMessage.message || "Message";
                    }
                }

                return {
                    ...chat,
                    unread_count: Number(chat.unread_count || 0),
                    latest_message: latestMessage,
                    latest_message_preview: latestMessagePreview,

                    block_info: chat.block_info
                        ? {
                            ...chat.block_info,
                            blocked_by_me:
                                chat.block_info.blocker_id === authUser.id,
                            blocked_me:
                                chat.block_info.blocked_id === authUser.id,
                        }
                        : null,
                };
            })
        );

        const sorted = [...normalized].sort((a, b) => {
            const aTime =
                a.latest_message?.created_at ||
                a.created_at ||
                0;

            const bTime =
                b.latest_message?.created_at ||
                b.created_at ||
                0;

            return new Date(bTime) - new Date(aTime);
        });

        setChats(sorted);
    } catch (error) {
        console.error("FETCH CHATS ERROR:", error);
    } finally {
        setLoadingChats(false);
    }
};
// value
const fetchFeed = useCallback(
    async (refresh = false, append = false) => {
        if (append) {
            if (loadingMoreRef.current || !hasMoreRef.current) {
                return;
            }

            const network = await NetInfo.fetch();

            if (
                network.isConnected === false ||
                network.isInternetReachable === false
            ) {
                retryWhenOnlineRef.current = true;
                setWaitingForNetwork(true);
                return;
            }

            loadingMoreRef.current = true;
            retryWhenOnlineRef.current = false;

            setLoadingMore(true);
            setLoadMoreError(false);
            setWaitingForNetwork(false);
        } else if (refresh) {
            requestVersionRef.current += 1;

            feedSessionRef.current = null;
            nextCursorRef.current = 0;
            hasMoreRef.current = true;
            retryWhenOnlineRef.current = false;

            setHasMorePosts(true);
            setLoadMoreError(false);
            setWaitingForNetwork(false);
            setFeedRefreshing(true);
        } else {
            setFeedLoading(true);
        }

        const requestVersion = requestVersionRef.current;

        try {
            const params = {};

            if (append) {
                params.cursor = nextCursorRef.current;

                if (feedSessionRef.current) {
                    params.feed_session = feedSessionRef.current;
                }
            } else if (refresh) {
                params.refresh = 1;
            }

            const response = await api.get("/api/posts-get", {
                params,
            });

            if (requestVersion !== requestVersionRef.current) {
                return;
            }

            const data = response.data || {};

            const serverPosts = Array.isArray(data.posts)
                ? data.posts
                : [];

            const products = Array.isArray(data.products)
                ? data.products
                : [];

            const filteredPosts = serverPosts.filter((post) => {
                const hasContent =
                    typeof post?.content === "string"
                        ? post.content.trim() !== ""
                        : Boolean(post?.content);

                const media = Array.isArray(post?.media)
                    ? post.media
                    : [];

                const hasImage = media.some(
                    (item) => item?.type === "image"
                );

                const hasVideo = media.some(
                    (item) => item?.type === "video"
                );

                if (hasVideo && !hasContent) {
                    return false;
                }

                return hasContent || hasImage;
            });

            if (data.feed_session) {
                feedSessionRef.current = data.feed_session;
            }

            if (data.next_cursor !== undefined) {
                nextCursorRef.current =
                    Number(data.next_cursor) || 0;
            }

            const moreAvailable = Boolean(data.has_more);

            hasMoreRef.current = moreAvailable;
            setHasMorePosts(moreAvailable);

            retryWhenOnlineRef.current = false;
            setWaitingForNetwork(false);
            setLoadMoreError(false);

            if (append) {
                setPosts((previousPosts) => {
                    const existing = Array.isArray(previousPosts)
                        ? previousPosts
                        : [];

                    const existingIds = new Set(
                        existing.map((post) => String(post.id))
                    );

                    const newPosts = filteredPosts.filter(
                        (post) =>
                            !existingIds.has(String(post.id))
                    );

                    return [...existing, ...newPosts];
                });
            } else {
                setPosts(filteredPosts);
                setFeedProducts(products);
            }

            setFeedLoaded(true);
        } catch (error) {
            if (requestVersion !== requestVersionRef.current) {
                return;
            }

            console.error("Feed fetch error:", error);

            if (append) {
                const network = await NetInfo.fetch();

                retryWhenOnlineRef.current = true;

                if (
                    network.isConnected === false ||
                    network.isInternetReachable === false
                ) {
                    setWaitingForNetwork(true);
                    setLoadMoreError(false);
                } else {
                    setWaitingForNetwork(false);
                    setLoadMoreError(true);
                }
            } else {
                setFeedLoaded(true);
            }
        } finally {
            if (append) {
                loadingMoreRef.current = false;
                setLoadingMore(false);
            } else if (
                requestVersion === requestVersionRef.current
            ) {
                setFeedLoading(false);
                setFeedRefreshing(false);
            }
        }
    },
    [setPosts]
);


useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
        const online =
            state.isConnected !== false &&
            state.isInternetReachable !== false;

        if (!online) return;

        if (
            retryWhenOnlineRef.current &&
            !loadingMoreRef.current &&
            hasMoreRef.current
        ) {
            retryWhenOnlineRef.current = false;
            fetchFeed(false, true);
        }

        if (
            retryVideoWhenOnlineRef.current &&
            !loadingMoreVideoRef.current &&
            hasMoreVideoRef.current
        ) {
            retryVideoWhenOnlineRef.current = false;
            fetchVideoPosts(false, true);
        }
    });

    return unsubscribe;
}, [fetchFeed, fetchVideoPosts]);

const fetchNotifications = async () => {
    setLoadingNotification(true);

    try {
        const { data } = await api.get("/api/page-notifications");
        setNotifications(Array.isArray(data) ? data : []);
    } catch (error) {
        console.error("Failed to fetch notifications:", error);
    } finally {
        setLoadingNotification(false);
    }
};

useEffect(() => {
    fetchNotifications();
}, []);

const fetchTeachers = async () => {
    try {
        setLoadingTeacher(true);

        const [teacherRes, categoriesRes] = await Promise.all([
            api.get("/api/teacher"),
            api.get("/api/coursetitles"),
        ]);

        const teacherList = teacherRes.data.teachers || [];

        const sortedTeachers = [...teacherList].sort(
            (a, b) =>
                new Date(b.created_at) - new Date(a.created_at)
        );

        setTeachers(sortedTeachers);
        setCoursetitles(categoriesRes.data || []);
    } catch (error) {
        console.error("Error fetching teachers:", error);
        setTeachers([]);
    } finally {
        setLoadingTeacher(false);
    }
};

useEffect(() => {
    fetchTeachers();
}, []);

const fetchProposals = async () => {
    try {
        setLoadingProposal(true);

        const res = await api.get("/api/proposals-get");
        setProposals(res.data || []);
    } catch (error) {
        console.error("Failed to fetch proposals:", error);
    } finally {
        setLoadingProposal(false);
    }
};

const fetchCategories = async () => {
    try {
        const res = await api.get("/api/job-categories");
        setCategories(res.data.categories || []);
    } catch (error) {
        console.error("Failed to fetch job categories:", error);
    }
};

const fetchJobs = async (category = "", keyword = "") => {
    setLoadingJob(true);

    try {
        const res = await api.get("/api/jobs", {
            params: {
                category,
                search: keyword,
            },
        });

        setJobs(res.data?.jobs?.data || []);
    } catch (error) {
        console.error("Failed to fetch jobs:", error);
        setJobs([]);
    } finally {
        setLoadingJob(false);
    }
};

useEffect(() => {
    fetchCategories();
    fetchJobs();
}, []);

const fetchProposalRequests = async () => {
    try {
        setProposalLoading(true);

        const res = await api.get("/api/student/teacher-requests");

        const requestList = Array.isArray(res.data)
            ? res.data
            : res.data?.requests || [];

        setProposalRequests(requestList);

        setProposalCounts(
            requestList.filter(
                (request) => request.status === "pending"
            ).length
        );
    } catch (error) {
        console.error("Failed to fetch teacher proposal requests:", error);
    } finally {
        setProposalLoading(false);
    }
};

useEffect(() => {
    fetchProposalRequests();
}, []);

const fetchMyRequests = async () => {
    try {
        const res = await api.get("/api/live-class/my-requests");
        setMyRequests(res.data.requests || []);
    } catch (error) {
        console.error("Error fetching my live-class requests:", error);
        setMyRequests([]);
    } finally {
        setMyLoading(false);
    }
};

useEffect(() => {
    fetchMyRequests();
}, []);

const fetchRequests = async () => {
    setLoadingRequests(true);

    try {
        const res = await api.get("/api/live-class/all-requests");

        const requestList = Array.isArray(res.data.requests)
            ? res.data.requests
            : [];

        setRequests(requestList);

        const pending = requestList.filter(
            (request) => request.status === "pending"
        ).length;

        setPendingCount(pending);
    } catch (error) {
        console.error("Failed to fetch live-class requests:", error);

        setRequests([]);
        setPendingCount(0);
    } finally {
        setLoadingRequests(false);
    }
};

useEffect(() => {
    fetchRequests();
}, []);

const fetchAdmin = async () => {
    try {
        const res = await api.get("/api/admin-friend");

        const adminList = res.data.admins || [];

        const sortedAdmins = [...adminList].sort(
            (a, b) =>
                new Date(b.created_at) - new Date(a.created_at)
        );

        setAdmins(sortedAdmins);
    } catch (error) {
        console.error("Error fetching admins:", error);
    } finally {
        setLoadingAdmin(false);
    }
};

useEffect(() => {
    fetchAdmin();
}, []);

const fetchIncomingRequests = async () => {
    setLoadingAdminIncomingRequests(true);

    try {
        const res = await api.get("/api/admin-friend/all-requests");
        setAdminIncomingRequests(res.data.requests || []);
    } catch (error) {
        console.error("Error fetching admin incoming requests:", error);
        setAdminIncomingRequests([]);
    } finally {
        setLoadingAdminIncomingRequests(false);
    }
};

useEffect(() => {
    fetchIncomingRequests();
}, []);

const fetchStudentIncomingRequests = async () => {
    setLoadingStudentIncomingRequests(true);

    try {
        const res = await api.get("/api/student-friend/all-requests");
        setStudentIncomingRequests(res.data.requests || []);
    } catch (error) {
        console.error("Error fetching student incoming requests:", error);
        setStudentIncomingRequests([]);
    } finally {
        setLoadingStudentIncomingRequests(false);
    }
};

useEffect(() => {
    fetchStudentIncomingRequests();
}, []);

const fetchStudent = async () => {
    try {
        const res = await api.get("/api/student-friend");

        const studentList = res.data.students || [];

        const sortedStudents = [...studentList].sort(
            (a, b) =>
                new Date(b.created_at) - new Date(a.created_at)
        );

        setStudents(sortedStudents);
    } catch (error) {
        console.error("Error fetching students:", error);
    } finally {
        setLoadingStudent(false);
    }
};

useEffect(() => {
    fetchStudent();
}, []);

const fetchVideoPosts = useCallback(
    async (isRefresh = false, isLoadMore = false) => {
        if (isLoadMore) {
            if (
                loadingMoreVideoRef.current ||
                !hasMoreVideoRef.current
            ) {
                return;
            }

            const network = await NetInfo.fetch();

            if (
                network.isConnected === false ||
                network.isInternetReachable === false
            ) {
                retryVideoWhenOnlineRef.current = true;
                setWaitingForVideoNetwork(true);
                return;
            }

            loadingMoreVideoRef.current = true;
            setLoadingVideoMore(true);
            setLoadMoreVideoError(false);
            setWaitingForVideoNetwork(false);
        } else if (isRefresh) {
            requestVideoVersionRef.current += 1;

            nextCursorVideoRef.current = 0;
            feedVideoSessionRef.current = null;
            hasMoreVideoRef.current = true;
            loadingMoreVideoRef.current = false;
            retryVideoWhenOnlineRef.current = false;

            setHasVideoMorePosts(true);
            setLoadingVideoMore(false);
            setLoadMoreVideoError(false);
            setWaitingForVideoNetwork(false);
            setFeedEnded(false);
            setFeedVideoRefreshing(true);
        } else {
            setFeedVideoLoading(true);
        }

        const requestVersion = requestVideoVersionRef.current;
        const cursor = isLoadMore ? nextCursorVideoRef.current : 0;

        try {
            const res = await api.get("/api/public-videos", {
                params: {
                    cursor,
                    ...(feedVideoSessionRef.current
                        ? { feed_session: feedVideoSessionRef.current }
                        : {}),
                    ...(isRefresh ? { refresh: 1 } : {}),
                },
            });

            if (requestVersion !== requestVideoVersionRef.current) {
                return;
            }

            const responsePosts = Array.isArray(res.data?.posts)
                ? res.data.posts
                : [];

            const products = Array.isArray(res.data?.products)
                ? res.data.products
                : [];

            if (!isLoadMore) {
                setFeedVideoProducts(products);
            }

            const videoPosts = responsePosts.filter((post) =>
                Array.isArray(post?.media) &&
                post.media.some((media) => media?.type === "video")
            );

            if (res.data?.feed_session) {
                feedVideoSessionRef.current = res.data.feed_session;
            }

            const moreAvailable = Boolean(res.data?.has_more);

            nextCursorVideoRef.current =
                res.data?.next_cursor ??
                cursor + responsePosts.length;

            hasMoreVideoRef.current = moreAvailable;

            setHasVideoMorePosts(moreAvailable);
            setFeedEnded(!moreAvailable);

            if (!isLoadMore) {
                setVideos(videoPosts);
            } else {
                setVideos((previousPosts) => {
                    const existing = Array.isArray(previousPosts)
                        ? previousPosts
                        : [];

                    const existingIds = new Set(
                        existing.map((post) => String(post.id))
                    );

                    const newVideos = videoPosts.filter(
                        (post) => !existingIds.has(String(post.id))
                    );

                    return [...existing, ...newVideos];
                });
            }

            setFeedVideoLoaded(true);
            retryVideoWhenOnlineRef.current = false;
            setLoadMoreVideoError(false);
            setWaitingForVideoNetwork(false);

            console.log("VIDEO FEED PAGINATION:", {
                requestedCursor: cursor,
                nextCursor: nextCursorVideoRef.current,
                receivedPosts: responsePosts.length,
                receivedVideos: videoPosts.length,
                hasMore: moreAvailable,
                feedSession: feedVideoSessionRef.current,
            });
        } catch (error) {
            if (requestVersion !== requestVideoVersionRef.current) {
                return;
            }

            console.error("VIDEO FEED ERROR:", error);

            if (isLoadMore) {
                const network = await NetInfo.fetch();

                if (
                    network.isConnected === false ||
                    network.isInternetReachable === false
                ) {
                    retryVideoWhenOnlineRef.current = true;
                    setWaitingForVideoNetwork(true);
                } else {
                    setLoadMoreVideoError(true);
                }
            } else {
                setFeedVideoLoaded(true);
            }
        } finally {
            if (requestVersion === requestVideoVersionRef.current) {
                if (isLoadMore) {
                    loadingMoreVideoRef.current = false;
                    setLoadingVideoMore(false);
                } else {
                    setFeedVideoLoading(false);
                    setFeedVideoRefreshing(false);
                }
            }
        }
    },
    [setVideos]
);

useEffect(() => {
    fetchVideoPosts(false, false);
}, [fetchVideoPosts]);


  // ==========================================
  // REQUEST NOTIFICATIONS
  // ==========================================

  const fetchRequestNotifications = async () => {
    try {
      const res = await api.get("/api/notifications/requests");

      setPendingRequests(res.data.pending_requests || 0);
    } catch (err) {
      console.error("Failed to fetch request notifications:", err);
      setPendingRequests(0);
    }
  };

  // ==========================================
  // BADGES
  // ==========================================

  const fetchBadges = async () => {
    try {
      const res = await api.get("/api/user/badges");
      setBadges(res.data || { total: 0 });
    } catch (err) {
      setBadges({ total: 0 });
    }
  };

  // ==========================================
  // REELS
  // ==========================================

  const markReelViewed = async (reelId) => {
    if (!reelId) return;

    try {
      await api.post(`/api/reels/${reelId}/view`);
    } catch (err) {
      console.error("Failed to mark reel as viewed:", err);
    }
  };

  const closeViewer = () => {
    setSelectedUserIndex(null);
    setSelectedReelIndex(0);
    setMediaIndex(0);
    setProgress(0);
    setReaction(null);
    setMessage("");
    setShowOptions(false);
  };

  const selectedUser =
    selectedUserIndex !== null
      ? reelUsers[selectedUserIndex] || null
      : null;

  const selectedReel = selectedUser
    ? selectedUser.reels?.[selectedReelIndex] || null
    : null;

  const nextReel = () => {
    if (selectedUserIndex === null) return;

    if (selectedUserIndex < reelUsers.length - 1) {
      setSelectedUserIndex((previous) => previous + 1);
      setSelectedReelIndex(0);
      setMediaIndex(0);
      setProgress(0);
      setReaction(null);
      setMessage("");
      return;
    }

    closeViewer();
  };

  const previousReel = () => {
    if (mediaIndex > 0) {
      setMediaIndex((previous) => previous - 1);
      setProgress(0);
      return;
    }

    if (selectedReelIndex > 0) {
      setSelectedReelIndex((previous) => previous - 1);
      setMediaIndex(0);
      setReaction(null);
      setMessage("");
      return;
    }

    if (selectedUserIndex > 0) {
      const previousUser = reelUsers[selectedUserIndex - 1];

      setSelectedUserIndex((previous) => previous - 1);
      setSelectedReelIndex(
        Math.max((previousUser?.reels?.length || 1) - 1, 0)
      );

      setMediaIndex(0);
      setReaction(null);
      setMessage("");
    }
  };

  const openUserReels = (userIndex) => {
    if (!reelUsers[userIndex]) return;

    setSelectedUserIndex(userIndex);
    setSelectedReelIndex(0);
    setMediaIndex(0);
    setProgress(0);
    setShowOptions(false);
    setMessage("");
    setReaction(null);
  };

  const fetchReels = async () => {
    try {
      setReelLoading(true);

      const response = await api.get("/api/reels");

      setReelUsers(response.data.reels || []);
      setError("");
    } catch (err) {
      console.error("REEL FETCH ERROR:", err);

      setError(
        err.response?.data?.message || "Unable to load reels."
      );
    } finally {
      setReelLoading(false);
    }
  };

  const fetchMyReel = async () => {
    try {
      const response = await api.get("/api/reels/my");

      setMyReels(response.data.my_reels || []);
    } catch (err) {
      console.error("Failed to fetch my reels:", err);

      setError(
        err.response?.data?.message || "Unable to load your reels."
      );
    }
  };

  const handleReelCreated = async (newReel) => {
    if (!newReel) return;

    try {
      await Promise.all([fetchReels(), fetchMyReel()]);
    } catch (err) {
      console.error("REFRESH REELS ERROR:", err);
    }
  };

  // ==========================================
  // JOB PROFILE
  // ==========================================

  const fetchJobProfile = async () => {
    try {
      const res = await api.get("/api/job-profile");
      setJobProfile(res.data);
    } catch (err) {
      setJobProfile(null);
    }
  };

  // ==========================================
  // CHAT HELPERS
  // ==========================================

  const togglePopup = () => {
    setUiMode((previous) =>
      previous === "popup" ? "closed" : "popup"
    );
  };

  // Supports both:
  // setMessages(chatId, newMessages)
  // setMessages(chatId, previous => [...previous, newMessage])

  const setMessages = (chatId, updater) => {
    if (!chatId) return;

    setMessagesMap((previous) => {
      const current = previous[chatId] || [];

      const updated =
        typeof updater === "function"
          ? updater(current)
          : updater;

      return {
        ...previous,
        [chatId]: updated,
      };
    });
  };

  // ==========================================
  // COUNTS
  // ==========================================

  const fetchPostCounts = async () => {
    try {
      const res = await api.get("/api/post-count");

      setHomeCount(res.data.home_count || 0);
      setVideoCount(res.data.video_count || 0);
    } catch (err) {
      console.error("POST COUNT ERROR:", err);
    }
  };

  const fetchReelCounts = async () => {
    try {
      const res = await api.get("/api/reel-count");

      setReelCount(res.data.reel_count || 0);
    } catch (err) {
      console.error("REEL COUNT ERROR:", err);
    }
  };

  const fetchFriendCount = async () => {
    try {
      const res = await api.get("/api/friend-request-count");
      setFriendCount(res.data.count || 0);
    } catch (err) {
      console.error("FRIEND COUNT ERROR:", err);
    }
  };

  const fetchUnreadCount = async () => {
    try {
      const res = await api.get("/api/messages/unread-count");

      setUnreadCount(Number(res.data.message || 0));
    } catch (err) {
      console.error("Failed to fetch unread count:", err);
    }
  };

  const fetchUnreadNotification = async () => {
    try {
      const res = await api.get("/api/unread-notifications-count");

      setUnreadNotification(res.data.notification || 0);
    } catch (err) {
      console.error("Failed to fetch notification count:", err);
    }
  };

  // ==========================================
  // CLEAR COUNTS WHEN OPENING PAGES
  // ==========================================

  const handleFriendClick = async () => {
    if (friendCount <= 0) return;

    try {
      await api.post("/api/friend-request-clear");
      setFriendCount(0);
    } catch (err) {
      console.error("Failed to clear friend count:", err);
    }
  };

  const handleHomeClick = async () => {
    if (homeCount <= 0) return;

    try {
      await api.post("/api/clear-home-posts");
      setHomeCount(0);
    } catch (err) {
      console.error("Failed to clear home count:", err);
    }
  };

  const handleVideoClick = async () => {
    if (videoCount <= 0) return;

    try {
      await api.post("/api/clear-video-posts");
      setVideoCount(0);
    } catch (err) {
      console.error("Failed to clear video count:", err);
    }
  };

  const handleReelClick = async () => {
    if (reelCount <= 0) return;

    try {
      await api.post("/api/clear-reel-posts");
      setReelCount(0);
    } catch (err) {
      console.error("CLEAR REEL COUNT ERROR:", err);
    }
  };

  const handleNotification = async () => {
    if (unreadNotification <= 0) return;

    try {
      await api.post("/api/unread-notifications-clear");
      setUnreadNotification(0);
    } catch (err) {
      console.error("Failed to clear notifications:", err);
    }
  };

  const handleMessageClick = async () => {
    try {
      await api.post("/api/messages/clear-unread");
      setUnreadCount(0);
    } catch (err) {
      console.error("Failed to clear unread messages:", err);
    }
  };

  // ==========================================
  // OPEN CHAT
  // ==========================================

  const handleMessageOpen = (studentId) => {
    if (!studentId) return;

    setActiveChat(studentId);
    setMessageOpen(true);
  };

  const handleMessageOpenHeader = async () => {
    setActiveChat(null);
    setMessageOpen(true);

    try {
      await api.post("/api/messages/clear-unread");
      setUnreadCount(0);
    } catch (err) {
      console.log("Failed to mark messages as read:", err);
    }
  };

  // ==========================================
  // POST CREATED
  // ==========================================

  const handlePostCreated = (newPost) => {
    if (!newPost?.id) {
      console.error(
        "Created post response is missing an ID:",
        newPost
      );
      return;
    }

    setPosts((previous) => [
      newPost,
      ...previous.filter(
        (item) => String(item.id) !== String(newPost.id)
      ),
    ]);
  };

  // ==========================================
  // INITIAL DATA FETCHING
  // ==========================================

  useEffect(() => {
    fetchRequestNotifications();
    fetchBadges();
    fetchReels();
    fetchMyReel();
    fetchJobProfile();
  }, []);

  // ==========================================
  // COUNTS + POLLING
  // ==========================================

  useEffect(() => {
    fetchPostCounts();
    fetchUnreadCount();
    fetchFriendCount();
    fetchUnreadNotification();
    fetchReelCounts();

    const interval = setInterval(() => {
      fetchUnreadCount();
      fetchFriendCount();
    }, 8000);

    return () => clearInterval(interval);
  }, []);

  // ==========================================
  // SHARED CONTEXT VALUE
  // ==========================================

  const value = {
    authUser,

    // Post and media
    image,
    setImage,
    video,
    setVideo,
    postComments,
    setPostComments,
    loading,
    setLoading,
    showUsersPopup,
    setShowUsersPopup,
    newComment,
    setNewComment,
    showEmoji,
    setShowEmoji,
    emojiList,
    setEmojiList,
    post,
    setPost,
    commentsByPost,
    setCommentsByPost,
    postIdModal,
    setPostIdModal,

    // Counts
    friendCount,
    setFriendCount,
    homeCount,
    setHomeCount,
    videoCount,
    setVideoCount,
    reelCount,
    setReelCount,
    unreadCount,
    setUnreadCount,
    unreadNotification,
    setUnreadNotification,
    pendingCount,
    setPendingCount,
    pendingRequests,
    setPendingRequests,

    // Reels
    myReels,
    setMyReels,
    reelUsers,
    setReelUsers,
    reelLoading,
    setReelLoading,
    error,
    setError,
    selectedUserIndex,
    setSelectedUserIndex,
    mediaIndex,
    setMediaIndex,
    selectedReelIndex,
    setSelectedReelIndex,
    showOptions,
    setShowOptions,
    message,
    setMessage,
    progress,
    setProgress,
    reaction,
    setReaction,
    open,
    setOpen,
    openReport,
    setOpenReport,
    showImagePicker,
    setShowImagePicker,
    messageOpenShare,
    setMessageOpenShare,
    shares,
    setShares,
    sending,
    setSending,
    selectedUser,
    selectedReel,
    markReelViewed,
    closeViewer,
    nextReel,
    previousReel,
    openUserReels,
    fetchReels,
    fetchMyReel,
    handleReelCreated,

    // Feed
    feedLoading,
    setFeedLoading,
    feedRefreshing,
    setFeedRefreshing,
    feedLoaded,
    setFeedLoaded,
    feedProducts,
    setFeedProducts,
    feedReels,
    setFeedReels,
    hasMorePosts,
    setHasMorePosts,
    loadingMore,
    setLoadingMore,
    loadMoreError,
    setLoadMoreError,
    waitingForNetwork,
    setWaitingForNetwork,

    // Feed refs
    feedSessionRef,
    nextCursorRef,
    hasMoreRef,
    loadingMoreRef,
    retryWhenOnlineRef,
    requestVersionRef,

    // Products
    products,
    setProducts,
    savedCount,
    setSavedCount,
    orderCount,
    setOrderCount,

    // Users
    choice,
    setChoice,
    selected,
    setSelected,
    isLoading,
    setIsLoading,
    loadingAdmin,
    setLoadingAdmin,
    loadingTeacher,
    setLoadingTeacher,
    loadingStudent,
    setLoadingStudent,
    currentUser,
    setCurrentUser,
    teachers,
    setTeachers,
    students,
    setStudents,
    admins,
    setAdmins,
    adminIncomingRequests,
    setAdminIncomingRequests,
    studentIncomingRequests,
    setStudentIncomingRequests,
    user,
    setUser,
    videos,
    setVideos,
    posts,
    setPosts,
    requestStatus,
    setRequestStatus,
    coursetitles,
    setCoursetitles,

    // Chat
    chats,
    setChats,
    messageOpen,
    setMessageOpen,
    activeChat,
    setActiveChat,
    messagesMap,
    setMessagesMap,
    setMessages,
    uiMode,
    setUiMode,
    showSettings,
    setShowSettings,
    incomingCall,
    setIncomingCall,
    callMode,
    setCallMode,
    meetingData,
    setMeetingData,
    loadingChats,
    setLoadingChats,
    togglePopup,
    handleMessageOpen,
    handleMessageOpenHeader,

    // Jobs and advertisements
    show,
    setShow,
    jobProfile,
    setJobProfile,
    showSuccessModal,
    setShowSuccessModal,
    showAdvertisement,
    setShowAdvertisement,
    showJobCreate,
    setShowJobCreate,
    loadingJob,
    setLoadingJob,
    jobs,
    setJobs,
    proposals,
    setProposals,
    loadingProposal,
    setLoadingProposal,
    categories,
    setCategories,
    fetchJobProfile,

    // Notifications and badges
    notifications,
    setNotifications,
    loadingNotification,
    setLoadingNotification,
    badges,
    setBadges,
    fetchBadges,
    fetchRequestNotifications,

    // Fetch count functions
    fetchPostCounts,
    fetchReelCounts,
    fetchFriendCount,
    fetchUnreadCount,
    fetchUnreadNotification,

    // Count clear handlers
    handleFriendClick,
    handleHomeClick,
    handleVideoClick,
    handleReelClick,
    handleNotification,
    handleMessageClick,

    // Post handlers
    handlePostCreated,
   feedVideoLoading,
            setFeedVideoLoading,
            feedVideoRefreshing,
            setFeedVideoRefreshing,
            feedVideoLoaded,
            setFeedVideoLoaded,
            feedVideoProducts,
            setFeedVideoProducts,
            feedEnded,
            setFeedEnded,
            hasVideoMorePosts,
            setHasVideoMorePosts,
            loadingVideoMore,
            setLoadingVideoMore,
            loadMoreVideoError,
            setLoadMoreVideoError,
            waitingForVideoNetwork,
            setWaitingForVideoNetwork,
            lastVideoRef,
            fetchVideoPosts,

            // Admin and student requests
            loadingAdminIncomingRequests,
            loadingStudentIncomingRequests,
            fetchAdmin,
            fetchIncomingRequests,
            fetchStudentIncomingRequests,
            fetchStudent,

            // Mentor requests
            requests,
            setRequests,
            proposalRequests,
            setProposalRequests,
            myRequests,
            setMyRequests,
            myLoading,
            setMyLoading,
            proposalLoading,
            setProposalLoading,
            loadingRequests,
            setLoadingRequests,
            proposalCounts,
            setProposalCounts,
            fetchProposalRequests,
            fetchMyRequests,
            fetchRequests,

            // Jobs
            fetchCategories,
            fetchJobs,

            // Notifications and teachers
            fetchNotifications,
            fetchTeachers,
            fetchProposals,

            // Feed
            fetchFeed,

            // Chats
            fetchChats,
        } 

        return (
  <AppStateContext.Provider value={value}>
    {authUser ? (
      <RealtimeListener
        authUser={authUser}
        refreshChatList={fetchChats}
        refreshHeaderCounts={fetchPostCounts}
        refreshfetchVideoPosts={fetchVideoPosts}
        refreshAdminRequests={fetchIncomingRequests}
        refreshStudentRequests={fetchStudentIncomingRequests}
        refreshMentorRequests={fetchRequests}
        refreshMyMentorRequests={fetchMyRequests}
        refreshFeed={fetchFeed}
        refreshReels={fetchReels}
        fetchRequestNotifications={fetchRequestNotifications}
        refreshProposals={fetchProposals}
        refreshNotifications={fetchNotifications}
        refreshJob={fetchJobs}
        refreshIncomingTeacherRequests={fetchProposalRequests}
      />
    ) : null}

    <ThemeLoader />

    {children}
  </AppStateContext.Provider>
);
}

export function useAppState() {
  const context = useContext(AppStateContext);

  if (!context) {
    throw new Error(
      "useAppState must be used inside AppStateProviderWrapper"
    );
  }

  return context;
}

export default AppStateProviderWrapper;