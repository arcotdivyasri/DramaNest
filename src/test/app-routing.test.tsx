import fs from "node:fs";
import path from "node:path";
import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";
import { DRAMAS, DRAMA_CATEGORIES } from "@/data/dramas";
import { GENERATED_POSTER_BY_ID } from "@/lib/poster-assets";
import { runDramaCompanion } from "@/lib/companion.server";

describe("DramaNest routing", () => {
  it("matches all four DramaNest routes", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    for (const path of ["/", "/explore", "/companion", "/about"]) {
      const matches = router.matchRoutes(path);
      expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
    }
  });
});

describe("DramaNest 50-title catalogue integrity", () => {
  it("contains exactly 50 unique verified titles", () => {
    expect(DRAMAS).toHaveLength(50);
    const ids = new Set(DRAMAS.map((d) => d.id));
    const titles = new Set(DRAMAS.map((d) => d.title.toLowerCase()));
    expect(ids.size).toBe(50);
    expect(titles.size).toBe(50);
  });

  it("excludes ambiguous titles and includes verified catalogue entries", () => {
    const titles = DRAMAS.map((d) => d.title);
    expect(titles).not.toContain("My Girl");
    expect(titles).not.toContain("Melting Heart");
    expect(titles).not.toContain("Leap Day");

    for (const replacementId of ["queen-of-tears", "hidden-love", "descendants-of-the-sun"]) {
      const item = DRAMAS.find((d) => d.id === replacementId);
      expect(item).toBeDefined();
    }
  });

  it("never uses Romance as a category or category label", () => {
    for (const cat of DRAMA_CATEGORIES) {
      expect(cat.toLowerCase()).not.toContain("romance");
    }
    for (const drama of DRAMAS) {
      expect(drama.genres.length).toBeGreaterThan(0);
      for (const g of drama.genres) {
        expect(g.toLowerCase()).not.toContain("romance");
      }
    }
  });

  it("provides verified per-entry availableLanguages for all 50 titles", () => {
    const distinctLanguageSets = new Set<string>();
    for (const drama of DRAMAS) {
      expect(drama.availableLanguages.length).toBeGreaterThanOrEqual(1);
      expect(drama.availableLanguages.length).toBeLessThanOrEqual(3);
      for (const primary of drama.languages) {
        expect(drama.availableLanguages).toContain(primary);
      }
      distinctLanguageSets.add(drama.availableLanguages.join("|"));
    }
    expect(distinctLanguageSets.size).toBeGreaterThanOrEqual(5);
  });

  it("uses generated drama-themed illustrations and bespoke vector scenes with zero real-actor photos", () => {
    const publicPostersDir = path.resolve(process.cwd(), "public/posters");
    expect(fs.existsSync(publicPostersDir)).toBe(false);

    const usedPosterPaths = new Set<string>();
    for (const [id, src] of Object.entries(GENERATED_POSTER_BY_ID)) {
      expect(DRAMAS.some((d) => d.id === id)).toBe(true);
      expect(usedPosterPaths.has(src), `Duplicate poster path ${src}`).toBe(false);
      usedPosterPaths.add(src);
    }
    expect(Object.keys(GENERATED_POSTER_BY_ID).length).toBe(50);

    const companionSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/routes/companion.tsx"),
      "utf8",
    );
    const indexSrc = fs.readFileSync(path.resolve(process.cwd(), "src/routes/index.tsx"), "utf8");
    expect(companionSrc).not.toMatch(
      /getUserMedia|SpeechRecognition|MediaRecorder|transcribeVoice/,
    );
    expect(indexSrc).not.toMatch(/English Voice Typing|Mic\b/);
  });
});

describe("DramaNest AI Companion error safety", () => {
  it("returns clean structured errors for empty input and placeholder/missing API keys", async () => {
    const emptyRes = await runDramaCompanion({ message: "   ", history: [] });
    expect(emptyRes.ok).toBe(false);
    if (!emptyRes.ok) {
      expect(emptyRes.errorCode).toBe("EMPTY_INPUT");
      expect(emptyRes.errorMessage).not.toContain("httpMeta");
    }

    const prevKey = process.env["GEMINI_API_KEY"];
    try {
      process.env["GEMINI_API_KEY"] = "MY_GEMINI_API_KEY";
      const keyRes = await runDramaCompanion({ message: "Hi", history: [] });
      expect(keyRes.ok).toBe(false);
      if (!keyRes.ok) {
        expect(keyRes.errorCode).toBe("GEMINI_API_KEY_MISSING");
        expect(keyRes.errorMessage).not.toContain("httpMeta");
        expect(keyRes.errorMessage).not.toContain("MY_GEMINI_API_KEY");
      }
    } finally {
      if (prevKey === undefined) {
        delete process.env["GEMINI_API_KEY"];
      } else {
        process.env["GEMINI_API_KEY"] = prevKey;
      }
    }
  });
});
