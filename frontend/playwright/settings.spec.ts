import { test, expect, setupReaderApi, mockApi, makePostDetail } from "./fixtures";

test("saved reading appearance applies to article text after reloading", async ({
  authedPage: page,
}, testInfo) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const post = makePostDetail("settings-feed", {
    id: "settings-post",
    content: "<p>Readable text with saved appearance.</p>",
  });
  await setupReaderApi(page);
  await mockApi(page, "**/api/posts/settings-post", post);
  await page.goto("/settings");
  await page.getByLabel("Font size").selectOption("22");
  await page.getByLabel("Line height").selectOption("2");
  await page.getByLabel("Text alignment").selectOption("justify");
  await page.getByRole("button", { name: "Save reading appearance" }).click();
  await expect(page.getByRole("status")).toContainText("Reading appearance saved");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.screenshot({ path: testInfo.outputPath("settings-320.png"), fullPage: true });
  await page.goto("/posts/settings-post");
  const text = page.getByTestId("post-content").locator("p");
  await expect(text).toHaveCSS("font-size", "22px");
  await expect(text).toHaveCSS("line-height", "44px");
  await expect(text).toHaveCSS("text-align", "justify");
  await page.reload();
  await expect(text).toHaveCSS("font-size", "22px");
});

test("settings does not inherit another account's appearance or image consent", async ({
  authedPage: page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "almanac:reading-appearance:v1:another-account",
      JSON.stringify({ fontSize: 24, lineHeight: 2, textAlign: "justify" })
    );
    localStorage.setItem("almanac:publisher-images:v1:another-account", "true");
  });
  await setupReaderApi(page);
  await page.goto("/settings");
  await expect(page.getByLabel("Font size")).toHaveValue("default");
  await expect(page.getByRole("checkbox", { name: /load publisher images/i })).not.toBeChecked();
});

test("settings image consent stays off until explicitly enabled and can be revoked", async ({
  authedPage: page,
}) => {
  const requests: string[] = [];
  const post = makePostDetail("settings-feed", {
    id: "settings-images",
    content:
      '<p>Image settings.</p><img src="https://publisher.example/image" alt="Article image">',
  });
  await page.route("https://publisher.example/**", (route) => {
    requests.push(route.request().url());
    return route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"/>',
    });
  });
  await setupReaderApi(page);
  await mockApi(page, "**/api/posts/settings-images", post);
  await page.goto("/posts/settings-images");
  await expect(page.getByTestId("post-content").locator("img")).not.toHaveAttribute("src");
  await expect(page.getByRole("checkbox", { name: /load publisher images/i })).toHaveCount(0);
  await expect(page.getByText(/Images are blocked by default/)).toHaveCount(0);
  expect(requests).toEqual([]);
  await page.goto("/settings");
  const consent = page.getByRole("checkbox", { name: /load publisher images/i });
  await expect(consent).not.toBeChecked();
  await consent.check();
  await page.goto("/posts/settings-images");
  await expect(page.getByRole("checkbox", { name: /load publisher images/i })).toHaveCount(0);
  await expect(page.getByText(/Images are blocked by default/)).toHaveCount(0);
  await expect(page.getByRole("img", { name: "Article image" })).toHaveAttribute(
    "src",
    "https://publisher.example/image"
  );
  await expect.poll(() => requests.length).toBeGreaterThan(0);
  await page.goto("/settings");
  await consent.uncheck();
  await page.goto("/posts/settings-images");
  await expect(page.getByTestId("post-content").locator("img")).not.toHaveAttribute("src");
});

test("settings reports a failed image consent save without enabling it", async ({
  authedPage: page,
}) => {
  await setupReaderApi(page);
  await page.goto("/settings");
  const consent = page.getByRole("checkbox", { name: /load publisher images/i });
  await expect(consent).toBeVisible();
  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key.startsWith("almanac:publisher-images:")) {
        throw new DOMException("Storage unavailable", "QuotaExceededError");
      }
      write.call(this, key, value);
    };
  });
  await consent.click();
  await expect(page.getByRole("alert")).toContainText("Unable to save image consent");
  await expect(consent).not.toBeChecked();
});

test("settings reports a failed save instead of claiming success", async ({ authedPage: page }) => {
  await setupReaderApi(page);
  await page.goto("/settings");
  await page.getByLabel("Font size").selectOption("22");
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("Storage unavailable", "QuotaExceededError");
    };
  });
  await page.getByRole("button", { name: "Save reading appearance" }).click();
  await expect(page.getByRole("alert")).toContainText("Unable to save reading appearance");
  await expect(page.getByRole("status")).toHaveCount(0);
});
