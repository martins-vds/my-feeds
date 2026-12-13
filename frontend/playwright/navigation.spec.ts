import {
  test,
  expect,
  setupReaderApi,
  mockApi,
  makeFeed,
  makePost,
  makePostDetail,
  makeCategory,
} from "./fixtures";

test("mobile cards use narrow side margins without horizontal overflow", async ({
  authedPage: page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const post = makePost("feed-1");
  await setupReaderApi(page, { posts: [post] });
  await page.goto("/posts");

  const card = page.getByTestId(`post-card-${post.id}`);
  await expect(card).toBeVisible();
  const bounds = await card.boundingBox();
  expect(bounds).not.toBeNull();
  expect(bounds!.x).toBe(8);
  expect(bounds!.x + bounds!.width).toBe(382);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

for (const width of [320, 390]) {
  test(`mobile article uses narrow outer margins at ${width}px`, async ({ authedPage: page }) => {
    await page.setViewportSize({ width, height: 844 });
    const post = makePostDetail("article-feed", {
      id: "article-margins",
      title: "Agent Factory: Designing the open agentic web stack",
      author: "Yina Arenas and Ulrich Homann",
    });
    await setupReaderApi(page);
    await mockApi(page, "**/api/posts/article-margins", post);
    await page.goto("/posts/article-margins");
    const article = page.getByTestId("post-title").locator("..");
    await expect(article).toBeVisible();
    const bounds = await article.boundingBox();
    expect(bounds).not.toBeNull();
    expect(bounds!.x).toBe(8);
    expect(bounds!.x + bounds!.width).toBe(width - 8);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}

for (const sidebarOpen of [true, false]) {
  test(`desktop article fills available width with sidebar ${sidebarOpen ? "open" : "closed"}`, async ({
    authedPage: page,
  }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.addInitScript((open) => {
      localStorage.setItem("myfeeds.sidebarOpen", String(open));
    }, sidebarOpen);
    await setupReaderApi(page);
    const post = makePostDetail("article-feed", { id: "desktop-article" });
    await mockApi(page, "**/api/posts/desktop-article", post);
    await page.goto("/posts/desktop-article");
    const article = page.getByTestId("post-title").locator("..");
    await expect(article).toBeVisible();
    const main = await page.getByRole("main").boundingBox();
    const bounds = await article.boundingBox();
    expect(main).not.toBeNull();
    expect(bounds).not.toBeNull();
    expect(bounds!.x - main!.x).toBe(16);
    expect(main!.x + main!.width - bounds!.x - bounds!.width).toBe(16);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1920);
  });
}

for (const group of ["Technology", "Uncategorized"]) {
  test(`expanding ${group} does not select a scope or close mobile navigation`, async ({
    authedPage: page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const category = makeCategory({ id: "expand-category", name: "Technology", feedCount: 1 });
    const feed = makeFeed(group === "Technology" ? [category.id] : [], {
      title: "Expandable feed",
    });
    await setupReaderApi(page, { categories: [category], feeds: [feed] });
    await page.goto("/posts?read=unread");
    await page.getByRole("button", { name: "toggle sidebar" }).click();
    const sidebar = page.getByTestId("feed-sidebar");
    await sidebar.getByRole("button", { name: `Expand ${group}`, exact: true }).click();
    await expect(sidebar.getByText("Expandable feed", { exact: true })).toBeVisible();
    await expect(page).toHaveURL(/\/posts\?read=unread$/);
    await expect(sidebar).toBeVisible();
    await sidebar.getByRole("button", { name: `Collapse ${group}`, exact: true }).click();
    await expect(sidebar.getByText("Expandable feed", { exact: true })).toBeHidden();
    await expect(sidebar).toBeVisible();
    await expect(page).toHaveURL(/\/posts\?read=unread$/);
  });
}

for (const path of ["/posts", "/posts/navigation-post", "/settings"]) {
  test(`header opens working feed navigation on ${path}`, async ({ authedPage: page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(() => {
      window.sessionStorage.setItem("myfeeds.expandedCategories", '["__uncategorized__"]');
    });
    const feed = makeFeed([], { id: "navigation-feed", title: "Navigation Feed" });
    const post = makePostDetail(feed.id, { id: "navigation-post" });
    await setupReaderApi(page, { feeds: [feed], posts: [post] });
    await mockApi(page, "**/api/posts/navigation-post", post);
    await page.goto(path);

    const toggle = page.getByRole("banner").getByRole("button", { name: "toggle sidebar" });
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await toggle.click();
    const sidebar = page.getByTestId("feed-sidebar");
    await expect(sidebar).toBeVisible();
    await sidebar.getByText("Navigation Feed", { exact: true }).click();

    await expect(page).toHaveURL(/\/posts\?feed=navigation-feed$/);
    await expect(sidebar).not.toBeVisible();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByRole("heading", { name: "Navigation Feed", exact: true })).toBeVisible();
  });
}

test("desktop header toggles the inline sidebar and retains the reader filters", async ({
  authedPage: page,
}) => {
  const feed = makeFeed([], { id: "navigation-feed", title: "Navigation Feed" });
  await setupReaderApi(page, { feeds: [feed] });
  await page.goto("/posts?feed=navigation-feed&read=unread");
  const toggle = page.getByRole("banner").getByRole("button", { name: "toggle sidebar" });
  await expect(page.getByTestId("feed-sidebar")).toBeVisible();
  await toggle.click();
  await expect(page.getByTestId("feed-sidebar")).not.toBeVisible();
  await toggle.click();
  await expect(page.getByTestId("feed-sidebar")).toBeVisible();
  await expect(page).toHaveURL(/feed=navigation-feed&read=unread$/);
});

test("marking a feed read from an article updates its displayed read state", async ({
  authedPage: page,
}) => {
  const feed = makeFeed([], { id: "navigation-feed", title: "Navigation Feed" });
  const post = makePostDetail(feed.id, { id: "navigation-post" });
  await setupReaderApi(page, { feeds: [feed] });
  let isRead = false;
  await page.route("**/api/posts/navigation-post", (route) =>
    route.fulfill({ json: { ...post, isRead, readProgress: isRead ? 1 : 0 } })
  );
  await page.route("**/api/posts/read-state", (route) => {
    isRead = true;
    return route.fulfill({ json: { updated: 1 } });
  });
  await page.goto("/posts/navigation-post");
  const chip = page.getByTestId("read-state-chip");
  await expect(chip).toHaveText("Unread");
  await page.getByTestId("feed-sidebar").getByLabel("uncategorized options").click();
  await page.getByRole("menuitem", { name: "Mark all as read" }).click();
  await expect(chip).toHaveText("Read");
});

test("returning from an article refreshes the shared unread badges", async ({
  authedPage: page,
}) => {
  const post = makePostDetail("navigation-feed", { id: "navigation-post" });
  await setupReaderApi(page, { posts: [post] });
  await mockApi(page, "**/api/posts/navigation-post", post);
  let total = 1;
  await page.route("**/api/posts/unread-counts", (route) =>
    route.fulfill({ json: { byFeed: {}, byCategory: {}, uncategorized: 0, total } })
  );
  await page.route("**/api/posts/navigation-post/read-state", (route) => {
    total = 0;
    return route.fulfill({ json: { id: post.id, isRead: true } });
  });
  await page.goto("/posts");
  const allItems = page.getByTestId("feed-sidebar").getByRole("button", { name: /^All items/ });
  await expect(allItems).toContainText("1");
  await page.getByTestId(`post-card-${post.id}`).getByRole("heading").click();
  await page.getByRole("button", { name: "Mark post as read" }).click();
  await page.getByTestId("back-button").first().click();
  await expect(page).toHaveURL(/\/posts$/);
  await expect(allItems).toHaveText("All items");
});
