import { createContext, useContext } from "react";
import type { UseFeedsDataReturn } from "../hooks/useFeedsData";
import type { useUnreadCounts } from "../hooks/useUnreadCounts";

interface ReaderNavigation {
  categories: UseFeedsDataReturn["categories"];
  feedsByCategory: UseFeedsDataReturn["feedsByCategory"];
  refreshFeeds: UseFeedsDataReturn["refresh"];
  refetchUnread: ReturnType<typeof useUnreadCounts>["refetchUnread"];
  postsRevision: number;
}

export const ReaderNavigationContext = createContext<ReaderNavigation | null>(null);

export function useReaderNavigation() {
  const navigation = useContext(ReaderNavigationContext);
  if (!navigation) throw new Error("Reader navigation requires ReaderLayout");
  return navigation;
}
