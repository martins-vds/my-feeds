import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Alert, Box, Drawer, useMediaQuery, useTheme } from "@mui/material";
import { useFeedsData } from "../hooks/useFeedsData";
import { useUnreadCounts } from "../hooks/useUnreadCounts";
import { parseReadState, type ReadState } from "../hooks/usePostsData";
import api, { ApiError } from "../services/api";
import { FeedSidebar } from "./FeedSidebar";
import { Header } from "./Header";
import { OfflineIndicator } from "./OfflineIndicator";
import { ReaderNavigationContext } from "../contexts/ReaderNavigationContext";

const DRAWER_WIDTH = 300;
const SIDEBAR_PREF_KEY = "myfeeds.sidebarOpen";

export function ReaderLayout({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const isReader = location.pathname === "/posts";
  const isDesktop = useMediaQuery(useTheme().breakpoints.up("md"));
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    const stored = window.localStorage.getItem(SIDEBAR_PREF_KEY);
    return stored === null ? isDesktop : stored === "true";
  });
  const [postsRevision, setPostsRevision] = useState(0);
  const [actionError, setActionError] = useState<string | null>(null);
  const feeds = useFeedsData();
  const { unread, refetchUnread } = useUnreadCounts();
  const previousPath = useRef(location.pathname);
  const categoryId = isReader ? searchParams.get("category") : null;
  const feedId = isReader ? searchParams.get("feed") : null;
  const readState = isReader ? parseReadState(searchParams.get("read")) : "all";

  useEffect(() => {
    window.localStorage.setItem(SIDEBAR_PREF_KEY, String(sidebarOpen));
  }, [sidebarOpen]);

  useEffect(() => {
    if (previousPath.current !== location.pathname) {
      previousPath.current = location.pathname;
      refetchUnread();
    }
  }, [location.pathname, refetchUnread]);

  useEffect(() => {
    const onFocus = () => refetchUnread();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [refetchUnread]);

  const updateParams = (mutate: (params: URLSearchParams) => void, closeSidebar = true) => {
    const next = new URLSearchParams(isReader ? searchParams : undefined);
    mutate(next);
    if (isReader) setSearchParams(next);
    else navigate(`/posts${next.size ? `?${next}` : ""}`);
    if (!isDesktop && closeSidebar) setSidebarOpen(false);
  };

  const markAllRead = async (
    scope: { categoryId?: string; feedId?: string; uncategorized?: boolean },
    isRead: boolean
  ) => {
    setActionError(null);
    try {
      await api.put("/posts/read-state", { isRead, ...scope });
      setPostsRevision((revision) => revision + 1);
      await refetchUnread();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Failed to update read state");
    }
  };

  const sidebar = (
    <FeedSidebar
      categories={feeds.categories}
      feedsByCategory={feeds.feedsByCategory}
      loadingFeeds={feeds.loadingFeeds}
      onExpandCategory={feeds.loadFeedsForCategory}
      loading={feeds.loading}
      error={feeds.error}
      selectedCategoryId={categoryId === "none" ? null : categoryId}
      activeFeedId={feedId}
      readState={readState}
      uncategorizedActive={categoryId === "none"}
      totalUnread={unread.total}
      unreadByFeed={unread.byFeed}
      unreadByCategory={unread.byCategory}
      uncategorizedUnread={unread.uncategorized}
      onSelectAll={() =>
        updateParams((p) => {
          p.delete("category");
          p.delete("feed");
        })
      }
      onSelectCategory={(id) =>
        updateParams((p) => {
          p.delete("feed");
          if (id) p.set("category", id);
          else p.delete("category");
        })
      }
      onSelectFeed={(id) =>
        updateParams((p) => {
          p.delete("category");
          p.set("feed", id);
        })
      }
      onSelectUncategorized={() =>
        updateParams((p) => {
          p.delete("feed");
          p.set("category", "none");
        })
      }
      onReadStateChange={(state: ReadState) =>
        updateParams((p) => {
          if (state === "all") p.delete("read");
          else p.set("read", state);
        }, !isReader)
      }
      onMarkCategoryRead={(id, isRead) => markAllRead({ categoryId: id }, isRead)}
      onMarkUncategorizedRead={(isRead) => markAllRead({ uncategorized: true }, isRead)}
      onMarkFeedRead={(id, isRead) => markAllRead({ feedId: id }, isRead)}
      onCreateCategory={feeds.createCategory}
      onUpdateCategory={feeds.updateCategory}
      onDeleteCategory={async (id) => {
        await feeds.deleteCategory(id);
        refetchUnread();
      }}
      onAddFeed={async (categoryId, url) => {
        const feed = await feeds.addFeed(categoryId, url);
        refetchUnread();
        return feed;
      }}
      onDeleteFeed={async (id) => {
        await feeds.deleteFeed(id);
        refetchUnread();
      }}
      onRefreshFeed={feeds.refreshFeed}
      onSetFeedCategories={async (id, categoryIds) => {
        const feed = await feeds.setFeedCategories(id, categoryIds);
        refetchUnread();
        return feed;
      }}
      onSetFeedActive={feeds.setFeedActive}
    />
  );

  return (
    <ReaderNavigationContext.Provider
      value={{
        categories: feeds.categories,
        feedsByCategory: feeds.feedsByCategory,
        refreshFeeds: feeds.refresh,
        refetchUnread,
        postsRevision,
      }}
    >
      <Box sx={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
        <Header sidebarOpen={sidebarOpen} onToggleSidebar={() => setSidebarOpen((open) => !open)} />
        <OfflineIndicator />
        <Box sx={{ display: "flex", alignItems: "flex-start", flexGrow: 1 }}>
          {isDesktop && sidebarOpen && (
            <Box
              component="nav"
              id="feed-navigation"
              aria-label="Feeds"
              sx={{
                width: DRAWER_WIDTH,
                flexShrink: 0,
                position: "sticky",
                top: 64,
                height: "calc(100vh - 64px)",
                overflow: "hidden",
                borderRight: 1,
                borderColor: "divider",
              }}
            >
              {sidebar}
            </Box>
          )}
          {!isDesktop && (
            <Drawer
              open={sidebarOpen}
              onClose={() => setSidebarOpen(false)}
              ModalProps={{ keepMounted: true }}
              sx={{
                "& .MuiDrawer-paper": {
                  width: DRAWER_WIDTH,
                  maxWidth: "100%",
                  boxSizing: "border-box",
                },
              }}
            >
              <Box component="nav" id="feed-navigation" aria-label="Feeds" sx={{ height: "100%" }}>
                {sidebar}
              </Box>
            </Drawer>
          )}
          <Box
            component="main"
            sx={{
              flexGrow: 1,
              minWidth: 0,
              p: isReader ? { xs: 1, sm: 2 } : 2,
              px: location.pathname.startsWith("/posts/") ? { xs: 1, sm: 2 } : undefined,
            }}
          >
            {actionError && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {actionError}
              </Alert>
            )}
            {children}
          </Box>
        </Box>
      </Box>
    </ReaderNavigationContext.Provider>
  );
}
