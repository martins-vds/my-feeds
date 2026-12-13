/**
 * ReaderPage - filtered post list within the shared feed navigation layout.
 */

import React, { useCallback, useEffect, useMemo } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Box, IconButton, Toolbar, Typography, Button, Tooltip } from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import PostList from "../../components/PostList";
import { useReaderNavigation } from "../../contexts/ReaderNavigationContext";
import { parseReadState, usePostsData, type PostSummary } from "../../hooks/usePostsData";

export const ReaderPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const categoryId = searchParams.get("category");
  const feedId = searchParams.get("feed");
  const readState = parseReadState(searchParams.get("read"));
  const { categories, feedsByCategory, refreshFeeds, refetchUnread, postsRevision } =
    useReaderNavigation();
  const {
    posts,
    loading,
    loadingMore,
    hasMore,
    error,
    newPostsCount,
    setFilters,
    refresh,
    loadMore,
    markAsRead,
  } = usePostsData(categoryId ?? undefined, feedId ?? undefined, readState);

  useEffect(() => {
    setFilters({ categoryId, feedId, readState });
  }, [categoryId, feedId, readState, setFilters]);

  useEffect(() => {
    if (postsRevision > 0) refresh();
  }, [postsRevision, refresh]);

  const handleRefreshAll = useCallback(async () => {
    await Promise.all([refresh(), refreshFeeds(), refetchUnread()]);
  }, [refresh, refreshFeeds, refetchUnread]);

  const handleShowNewPosts = useCallback(() => {
    refresh();
    refetchUnread();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [refresh, refetchUnread]);

  const handleMarkAsRead = useCallback(
    async (postId: string, isRead: boolean) => {
      await markAsRead(postId, isRead);
      refetchUnread();
    },
    [markAsRead, refetchUnread]
  );

  const handlePostClick = useCallback(
    (post: PostSummary) => {
      navigate(`/posts/${post.id}`, {
        state: { from: `${location.pathname}${location.search}` },
      });
    },
    [navigate, location.pathname, location.search]
  );

  const scopeTitle = useMemo(() => {
    if (feedId) {
      const loaded = Object.values(feedsByCategory)
        .flat()
        .find((f) => f.id === feedId);
      const fromPost = posts.find((p) => p.feedId === feedId)?.feedTitle;
      return loaded?.title || loaded?.url || fromPost || "Feed";
    }
    if (categoryId === "none") return "Uncategorized";
    if (categoryId) return categories.find((c) => c.id === categoryId)?.name || "Category";
    return "All items";
  }, [feedId, categoryId, feedsByCategory, categories, posts]);

  return (
    <Box>
      <Toolbar disableGutters sx={{ gap: 1, flexWrap: "wrap" }}>
        <Typography variant="h6" component="h1" noWrap sx={{ flexGrow: 1, minWidth: 0 }}>
          {scopeTitle}
        </Typography>
        <Tooltip title="Refresh">
          <span>
            <IconButton onClick={handleRefreshAll} disabled={loading} aria-label="Refresh posts">
              <RefreshIcon />
            </IconButton>
          </span>
        </Tooltip>
      </Toolbar>
      {newPostsCount > 0 && (
        <Box sx={{ display: "flex", justifyContent: "center", mb: 2 }}>
          <Button
            variant="contained"
            size="small"
            startIcon={<ArrowUpwardIcon />}
            onClick={handleShowNewPosts}
          >
            {newPostsCount} new post{newPostsCount === 1 ? "" : "s"}
          </Button>
        </Box>
      )}
      <PostList
        posts={posts}
        loading={loading}
        loadingMore={loadingMore}
        hasMore={hasMore}
        error={error}
        readState={readState}
        onLoadMore={loadMore}
        onRefresh={refresh}
        onMarkAsRead={handleMarkAsRead}
        onPostClick={handlePostClick}
      />
    </Box>
  );
};

export default ReaderPage;
