import { describe, expect, it } from "vitest";

import {
  computeDashboardVisibility,
  deriveExcerpt,
  isPubliclyVisible,
  isWithinNewWindow,
  partLabel,
  publicationSummary,
  seriesEyebrowText,
  twoDigitNumber,
  type ArticleSeries,
  type SeriesInstallment,
} from "@/lib/articles/series-logic";

function series(overrides: Partial<ArticleSeries> = {}): ArticleSeries {
  return {
    id: "series-1",
    title: "Fueling Fridays",
    description: "A nine-part exploration.",
    plannedTotal: 9,
    isCompleted: false,
    cadenceLabel: "New part each Friday.",
    ...overrides,
  };
}

function installment(overrides: Partial<SeriesInstallment> = {}): SeriesInstallment {
  return {
    articleId: `article-${overrides.position ?? 1}`,
    position: 1,
    isPublished: true,
    slug: "some-article",
    title: "Some Article",
    excerpt: "An excerpt.",
    readingMinutes: 5,
    publishedAt: "2026-12-01T00:00:00Z",
    ...overrides,
  };
}

describe("partLabel / twoDigitNumber", () => {
  it("formats natural numbering for the eyebrow/navigator", () => {
    expect(partLabel(3)).toBe("Part 3");
  });

  it("formats two-digit zero-padded numbering for the dashboard", () => {
    expect(twoDigitNumber(3)).toBe("03");
    expect(twoDigitNumber(12)).toBe("12");
  });
});

describe("seriesEyebrowText", () => {
  it("combines the series title and natural part label", () => {
    expect(seriesEyebrowText("Fueling Fridays", 3)).toBe("Fueling Fridays · Part 3");
  });
});

describe("publicationSummary", () => {
  it("shows 'N OF M PUBLISHED' when planned_total is set and incomplete", () => {
    expect(publicationSummary(series({ plannedTotal: 9, isCompleted: false }), 5)).toBe("5 OF 9 PUBLISHED");
  });

  it("shows 'N PARTS PUBLISHED' when planned_total is null (open-ended)", () => {
    expect(publicationSummary(series({ plannedTotal: null, isCompleted: false }), 5)).toBe("5 PARTS PUBLISHED");
  });

  it("shows 'N PARTS · COMPLETE' when is_completed is true, regardless of planned_total", () => {
    expect(publicationSummary(series({ plannedTotal: 9, isCompleted: true }), 9)).toBe("9 PARTS · COMPLETE");
  });

  it("never infers completion from planned_total alone -- only the explicit flag matters", () => {
    // All 9 planned positions published, but is_completed still false: must NOT read as complete.
    expect(publicationSummary(series({ plannedTotal: 9, isCompleted: false }), 9)).toBe("9 OF 9 PUBLISHED");
  });
});

describe("isPubliclyVisible", () => {
  it("is visible when announced, regardless of article status", () => {
    expect(isPubliclyVisible({ is_announced: true }, "draft")).toBe(true);
  });

  it("is visible when published, regardless of the announcement flag", () => {
    expect(isPubliclyVisible({ is_announced: false }, "published")).toBe(true);
  });

  it("is hidden when neither announced nor published", () => {
    expect(isPubliclyVisible({ is_announced: false }, "draft")).toBe(false);
    expect(isPubliclyVisible({ is_announced: false }, "in_review")).toBe(false);
  });
});

describe("isWithinNewWindow", () => {
  it("is true for a publish timestamp within the last 7 days", () => {
    const now = new Date("2026-12-10T00:00:00Z");
    expect(isWithinNewWindow("2026-12-05T00:00:00Z", now)).toBe(true);
  });

  it("is false once 7 days have passed", () => {
    const now = new Date("2026-12-10T00:00:00Z");
    expect(isWithinNewWindow("2026-12-01T00:00:00Z", now)).toBe(false);
  });

  it("is false for an unpublished (null) installment", () => {
    expect(isWithinNewWindow(null)).toBe(false);
  });
});

describe("deriveExcerpt", () => {
  it("uses the first real paragraph block's text", () => {
    const excerpt = deriveExcerpt({
      subtitle: "A subtitle",
      content: [
        { type: "heading", text: "Intro" },
        { type: "paragraph", text: "The real opening paragraph." },
      ],
    });
    expect(excerpt).toBe("The real opening paragraph.");
  });

  it("falls back to the subtitle when there is no usable opening paragraph", () => {
    const excerpt = deriveExcerpt({
      subtitle: "A subtitle fallback",
      content: [{ type: "image", url: "https://example.com/a.jpg" }],
    });
    expect(excerpt).toBe("A subtitle fallback");
  });
});

describe("computeDashboardVisibility", () => {
  it("always shows every published installment plus the next announced upcoming one, with no collapse control when there's nothing more to hide", () => {
    const installments = [
      installment({ position: 1, isPublished: true, publishedAt: "2026-11-01T00:00:00Z" }),
      installment({ position: 2, isPublished: false, publishedAt: null }),
    ];
    const result = computeDashboardVisibility(installments, false);
    expect(result.alwaysShown.map((i) => i.position)).toEqual([1, 2]);
    expect(result.collapsible).toEqual([]);
    expect(result.canCollapse).toBe(false);
  });

  it("collapses additional announced-upcoming installments beyond the next one", () => {
    const installments = [
      installment({ position: 1, isPublished: true }),
      installment({ position: 2, isPublished: true }),
      installment({ position: 3, isPublished: true }),
      installment({ position: 4, isPublished: true }),
      installment({ position: 5, isPublished: false, publishedAt: null }),
      installment({ position: 6, isPublished: false, publishedAt: null }),
      installment({ position: 7, isPublished: false, publishedAt: null }),
    ];
    const result = computeDashboardVisibility(installments, false);
    expect(result.alwaysShown.map((i) => i.position)).toEqual([1, 2, 3, 4, 5]);
    expect(result.collapsible.map((i) => i.position)).toEqual([6, 7]);
    expect(result.canCollapse).toBe(true);
  });

  it("never collapses a published installment, even when it sorts after an unpublished one in the input", () => {
    // Shouldn't happen given upstream sorting by position, but the function
    // itself must never hide a published row regardless of input order.
    const installments = [
      installment({ position: 1, isPublished: true }),
      installment({ position: 2, isPublished: false, publishedAt: null }),
      installment({ position: 3, isPublished: true }),
    ];
    const result = computeDashboardVisibility(installments, false);
    const publishedPositions = installments.filter((i) => i.isPublished).map((i) => i.position);
    for (const position of publishedPositions) {
      expect(result.alwaysShown.some((i) => i.position === position)).toBe(true);
    }
  });

  it("shows every installment with no collapse control for a completed series", () => {
    const installments = [
      installment({ position: 1, isPublished: true }),
      installment({ position: 2, isPublished: true }),
      installment({ position: 3, isPublished: true }),
    ];
    const result = computeDashboardVisibility(installments, true);
    expect(result.alwaysShown).toEqual(installments);
    expect(result.collapsible).toEqual([]);
    expect(result.canCollapse).toBe(false);
  });
});
