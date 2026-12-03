import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { inArray } from "drizzle-orm";
import { closeDatabase, db } from "../../src/db";
import { mockInterviews } from "../../src/db/schema";
import { assertE2eDatabase } from "../helpers/e2e-db";
import { stubExternalSites } from "./helpers/external-sites";
import { hydrated } from "./helpers/hydration";

const ids: string[] = [];
test.beforeAll(assertE2eDatabase);
test.beforeEach(async ({ page }) => stubExternalSites(page));
test.afterEach(async () => {
  await assertE2eDatabase();
  if (ids.length) await db.delete(mockInterviews).where(inArray(mockInterviews.id, ids.splice(0)));
});
test.afterAll(closeDatabase);

async function seed(request: import("@playwright/test").APIRequestContext, answer?: string) {
  const response = await request.post("/api/v1/mock-interviews", {
    data: {
      kind: "coding",
      provider: `Browser fixture ${randomUUID()}`,
      scheduledAt: "2026-12-04T10:00:00Z",
    },
  });
  expect(response.status()).toBe(201);
  const { session } = await response.json();
  ids.push(session.id);
  if (answer !== undefined) {
    const added = await request.post(`/api/v1/mock-interviews/${session.id}/questions`, {
      data: { questions: [{ title: "Imported question", answer }] },
    });
    expect(added.status()).toBe(201);
  }
  return session.id as string;
}

test("dirty question refuses Add mock interview without losing the draft", async ({
  page,
  request,
}) => {
  const id = await seed(request);
  await page.goto(`/mock-interviews?open=${id}`);
  await expect(
    page
      .getByRole("navigation", { name: "Primary", exact: true })
      .getByRole("link", { name: "Mock interviews", exact: true }),
  ).toBeInViewport({ ratio: 1 });
  await hydrated(page.getByRole("button", { name: "Add question", exact: true }));
  await page.getByRole("button", { name: "Add question", exact: true }).click();
  await page.getByLabel("Question title").fill("Keep this draft");
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByRole("button", { name: "Add mock interview", exact: true }).click();
  await expect(
    page.getByRole("dialog", { name: "Add mock interview", exact: true }),
  ).not.toBeVisible();
  await expect(page.getByLabel("Question title")).toHaveValue("Keep this draft");
});

test("mock notes save exact multiline answers and fit desktop and mobile", async ({
  page,
  request,
}) => {
  const id = await seed(request);
  await page.goto(`/mock-interviews?open=${id}`);
  await hydrated(page.getByRole("button", { name: "Add question", exact: true }));
  await page.getByRole("button", { name: "Add question", exact: true }).click();
  await page.getByLabel("Question title").fill("A design follow-up");
  await page.locator(".cm-content").fill("Discuss the storage trade-offs.");
  await page.getByRole("button", { name: "How I answered", exact: true }).click();
  const answer = "My answer\n\n```python\nprint(1)\n```";
  await page.locator(".cm-content").fill(answer);
  await page.getByRole("button", { name: "Peer feedback", exact: true }).click();
  await page.locator(".cm-content").fill("Explain the storage choice.");
  await page.getByRole("button", { name: "How I answered", exact: true }).click();
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  await expect(page.locator(".md-view pre code")).toContainText("print(1)");
  await page.getByRole("button", { name: "Save question", exact: true }).click();
  await expect(page.getByText("Question saved.", { exact: true })).toBeVisible();
  const { session } = await (await request.get(`/api/v1/mock-interviews/${id}`)).json();
  expect(session.questions[0].answer).toBe(answer);
  await page.screenshot({ path: "data/mock-interviews/verified-desktop.png", fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => {
    window.scrollTo(0, 0);
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  });
  await expect(page.getByRole("link", { name: "Mocks", exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: "data/mock-interviews/verified-mobile.png", fullPage: true });
});

for (const fallback of [false, true])
  test(`browser Back preserves a declined draft (${fallback ? "history fallback" : "navigation index"})`, async ({
    page,
    request,
  }) => {
    if (fallback)
      await page.addInitScript(() =>
        Object.defineProperty(window, "navigation", { value: undefined, configurable: true }),
      );
    const id = await seed(request);
    await page.goto("/mock-interviews");
    await hydrated(page.locator(`#mock-${id} > a`));
    await page.locator(`#mock-${id} > a`).click();
    await page.getByRole("button", { name: "Add question", exact: true }).click();
    await page.getByLabel("Question title").fill("Keep my back-navigation draft");
    let asked = 0;
    page.on("dialog", async (dialog) => {
      asked++;
      await dialog.dismiss();
    });
    await page.goBack();
    await expect.poll(() => asked).toBe(1);
    await expect(page).toHaveURL(new RegExp(`open=${id}`));
    await expect(page.getByLabel("Question title")).toHaveValue("Keep my back-navigation draft");
  });

test("saving locks CodeMirror and parent controls until the initiating save finishes", async ({
  page,
  request,
}) => {
  const id = await seed(request);
  await page.goto(`/mock-interviews?open=${id}`);
  await hydrated(page.getByRole("button", { name: "Add question", exact: true }));
  await page.getByRole("button", { name: "Add question", exact: true }).click();
  await page.getByLabel("Question title").fill("A saved question");
  await page.getByRole("button", { name: "How I answered", exact: true }).click();
  await page.locator(".cm-content").fill("My actual answer");
  let release!: () => void;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/mock-interviews*", async (route) => {
    if (route.request().method() === "POST" && route.request().headers()["next-action"]) await held;
    await route.fallback();
  });
  const saving = page.waitForRequest(
    (req) => req.method() === "POST" && !!req.headers()["next-action"],
  );
  await page.getByRole("button", { name: "Save question", exact: true }).click();
  await saving;
  try {
    await expect(page.locator(".cm-content")).toHaveAttribute("contenteditable", "false");
    await expect(page.getByRole("button", { name: "Add question", exact: true })).toBeDisabled();
    await expect(
      page.getByRole("button", { name: "Add mock interview", exact: true }),
    ).toBeDisabled();
  } finally {
    release();
  }
  await expect(page.getByText("Question saved.", { exact: true })).toBeVisible();
  const { session } = await (await request.get(`/api/v1/mock-interviews/${id}`)).json();
  expect(session.questions).toHaveLength(1);
  expect(session.questions[0].answer).toBe("My actual answer");
});

test("legacy browser Forward preserves a declined draft", async ({ page, request }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "navigation", { value: undefined, configurable: true }),
  );
  const id = await seed(request);
  await page.goto("/mock-interviews");
  await hydrated(page.locator(`#mock-${id} > a`));
  await page.locator(`#mock-${id} > a`).click();
  await expect(page.getByRole("button", { name: "Add question", exact: true })).toBeVisible();
  await expect(page.locator(`#mock-${id} > a`)).toHaveAttribute("href", "/mock-interviews");
  await page.locator(`#mock-${id} > a`).click();
  await expect(page).toHaveURL(/\/mock-interviews$/);
  await page.goBack();
  await expect(page).toHaveURL(new RegExp(`open=${id}`));
  await hydrated(page.getByRole("button", { name: "Add question", exact: true }));
  await expect(page).toHaveURL(new RegExp(`open=${id}`));
  await hydrated(page.getByRole("button", { name: "Add question", exact: true }));
  await page.getByRole("button", { name: "Add question", exact: true }).click();
  await page.getByLabel("Question title").fill("Keep my forward draft");
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.goForward();
  await expect(page).toHaveURL(new RegExp(`open=${id}`));
  await expect(page.getByLabel("Question title")).toHaveValue("Keep my forward draft");
});

for (const separator of ["\n", "\r\n"])
  test(`opening an imported ${separator === "\n" ? "LF" : "CRLF"} answer and saving peer feedback preserves the original answer`, async ({
    page,
    request,
  }) => {
    const answer = ["My original answer", "", "```python", "  print(1)", "```", ""].join(separator);
    const id = await seed(request, answer);
    await page.goto(`/mock-interviews?open=${id}`);
    await hydrated(page.getByRole("button", { name: "Edit", exact: true }));
    await page.getByRole("button", { name: "Edit", exact: true }).click();
    await page.getByRole("button", { name: "How I answered", exact: true }).click();
    await expect(page.getByRole("button", { name: "Save changes", exact: true })).toBeDisabled();
    await page.getByRole("button", { name: "Peer feedback", exact: true }).click();
    await page.locator(".cm-content").fill("Peer's exact feedback");
    await page.getByRole("button", { name: "Save changes", exact: true }).click();
    await expect(page.getByText("Question saved.", { exact: true })).toBeVisible();
    const { session } = await (await request.get(`/api/v1/mock-interviews/${id}`)).json();
    expect(session.questions[0].answer).toBe(answer);
    expect(session.questions[0].feedback).toBe("Peer's exact feedback");
  });
