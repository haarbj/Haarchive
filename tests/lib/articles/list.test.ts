import { describe, expect, it } from "vitest";

import { selectRelatedArticles, type PublishedArticleListItem } from "@/lib/articles/list";

function article(overrides: Partial<PublishedArticleListItem> = {}): PublishedArticleListItem {
  return {
    slug: "some-article",
    title: "Some Article",
    subtitle: null,
    publishedAt: "2026-12-01T00:00:00Z",
    coverImageUrl: null,
    tags: [],
    articleType: "article",
    readingMinutes: 5,
    ...overrides,
  };
}

describe("selectRelatedArticles", () => {
  it("never includes the current article", () => {
    const all = [article({ slug: "current" }), article({ slug: "other" })];
    const result = selectRelatedArticles(all, "current", []);
    expect(result.find((a) => a.slug === "current")).toBeUndefined();
  });

  it("prefers articles sharing the most tags with the current one", () => {
    const all = [
      article({ slug: "two-shared", tags: ["fueling", "marathon"] }),
      article({ slug: "one-shared", tags: ["fueling"] }),
      article({ slug: "none-shared", tags: ["recovery"] }),
    ];
    const result = selectRelatedArticles(all, "current", ["fueling", "marathon"]);
    expect(result.map((a) => a.slug)).toEqual(["two-shared", "one-shared", "none-shared"]);
  });

  it("excludes the given excludeSlugs -- used to keep a Series Navigator's own installments out of the recommendations below it", () => {
    const all = [
      article({ slug: "series-sibling-1" }),
      article({ slug: "series-sibling-2" }),
      article({ slug: "unrelated" }),
    ];
    const result = selectRelatedArticles(all, "current", [], 3, ["series-sibling-1", "series-sibling-2"]);
    expect(result.map((a) => a.slug)).toEqual(["unrelated"]);
  });
});
