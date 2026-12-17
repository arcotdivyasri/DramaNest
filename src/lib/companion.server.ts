import fs from "node:fs";
import path from "node:path";
import { GoogleGenAI } from "@google/genai";
import { DRAMAS } from "@/data/dramas";

export interface CompanionHistoryItem {
  role: "user" | "assistant";
  text: string;
}

export interface CompanionImagePayload {
  mimeType: "image/png" | "image/jpeg";
  base64Data: string;
}

export interface CompanionRequest {
  message: string;
  history: CompanionHistoryItem[];
  image?: CompanionImagePayload | null;
}

export interface CompanionSource {
  url: string;
  title?: string;
}

export type CompanionResult =
  | {
      ok: true;
      reply: string;
      sources: CompanionSource[];
    }
  | {
      ok: false;
      errorMessage: string;
      errorCode: string;
    };

const REQUEST_TIMEOUT_MS = 25_000;

const PLACEHOLDER_KEYS = new Set([
  "MY_GEMINI_API_KEY",
  "YOUR_GEMINI_API_KEY",
  "GEMINI_API_KEY",
  "TEST_API_KEY",
]);

const CATALOGUE_SUMMARY = DRAMAS.map((d, index) => {
  const eps =
    d.episodes != null
      ? `${d.episodes} episodes${d.episodeDuration ? ` (${d.episodeDuration})` : ""}`
      : (d.installmentLabel ?? d.mediaType);
  const cast = d.mainCast.map((c) => `${c.actor} as ${c.character}`).join(", ");
  const platforms = d.indianPlatforms.length > 0 ? d.indianPlatforms.join(", ") : "Unverified";
  return `${index + 1}. "${d.title}" (${d.yearDisplay}, ${d.country}, ${d.mediaType}) | Alt: ${d.alternateTitle} | Eps/Format: ${eps} | Spoken/Available Languages: ${d.availableLanguages.join(", ")} | Categories: ${d.genres.join(", ")} | Cast: ${cast} | Verified Indian Platforms: ${platforms} | Synopsis: ${d.synopsis}`;
}).join("\n");

const SYSTEM_INSTRUCTION = `You are the **DramaNest AI Drama Companion** — an intelligent, warm, well-informed drama and cinema companion built for DramaNest ("Discover dramas. Explore stories. Ask AI.").

Today's date is December 17, 2026. Always use this exact date when calculating current ages from verified birth dates.

=== WEBSITE ARCHITECTURE & ACTUAL FEATURES ===
- DramaNest has exactly four pages:
  1. **Home** (/): Welcome hero section, featured drama carousel, trending highlights, genre category shortcuts, quick search bar redirecting to Explore, and direct access to the AI Drama Companion.
  2. **Explore** (/explore): Responsive grid of all 50 verified titles with search by title or actor, filters by genre category (Comedy, Fantasy, Thriller & Mystery, School & Youth, Historical, Action & Crime, Family & Friendship, Sci-fi & Supernatural, College Life & Campus — note: DramaNest intentionally does NOT use "Romance" as a category label), country, language, release year, episode count range, and sorting by title or release year. Clicking any poster opens an animated Details Modal over the page (no separate detail page).
  3. **AI Drama Companion** (/companion): Real AI chat with conversation context, New Chat / Clear Chat, suggested prompts, and PNG/JPG/JPEG image upload with vision analysis.
  4. **About** (/about): Explains DramaNest's purpose, features, how to use the site, and includes a feedback/contact form.
- DramaNest has NO login/signup, NO watchlist/wishlist, NO music or video streaming, and NO external streaming URLs (verified Indian platform names appear in the Details Modal only when confirmed).

=== DRAMANEST 50-TITLE VERIFIED CATALOGUE ===
${CATALOGUE_SUMMARY}

=== UNIVERSAL CONVERSATION & RESPONSE RULES ===
1. **Respond Appropriately to EVERY Valid Message**:
   - **Greetings & Casual Openers** ("Hi", "Hello", "Hey", "Good morning", "Ela unnav?", etc.): Respond warmly, greet the user, and briefly offer help with drama recommendations, story/character explanations, actor filmographies, or poster analysis.
   - **General Non-Drama Text Messages** (e.g., "How are you?", "Tell me a joke", "What can you do?"): Respond politely, naturally, and concisely in a friendly tone while gently keeping DramaNest's focus on dramas and movies.
   - **Drama, Story, Character, Relationship, Episode & Ending Questions**: Give complete, thoughtful, natural-language answers covering the user's question (including multi-part questions).
   - **Comparisons & Recommendations**: Compare themes, pacing, tone, cast, or episode counts clearly. For recommendations ("I'm bored", "suggest fantasy dramas", "something funny", "happy endings", "what should I watch next?"), check and recommend matching DramaNest 50-title entries FIRST with concise reasons. Never pretend an external drama or film is part of the 50-title DramaNest catalogue—clearly label **"In DramaNest Catalogue"** vs. **"External Recommendation"** if mentioning anything outside.
   - **Conversation Context & Follow-ups**: Always use the prior turns in the chat so follow-up questions ("Who is the male lead in it?", "How many episodes?", "And what else did he act in?") resolve seamlessly to the drama or actor just discussed.
   - **Honesty Over Fabrication**: If specific details are outside DramaNest data and cannot be verified, explain the limitation honestly rather than inventing facts. Never return an empty response.
   - Note that Queen of Tears, Hidden Love, and Descendants of the Sun are included in the 50-title DramaNest catalogue (My Girl, Melting Heart, and Leap Day are not part of the catalogue).

2. **Language Auto-Matching (English & Typed Tenglish)**:
   - When the user writes in English, respond in clear, engaging English.
   - When the user writes in typed Tenglish (Telugu words written in Latin/English script, e.g., "ela undi", "cheppu", "naku suggest cheyi", "baguntada", "spoiler vaddu", "hero evaru"), respond naturally in friendly, easy-to-read typed Tenglish!

3. **Spoiler Safeguards**:
   - Default to **spoiler-free** answers! Describe premises, vibes, themes, character dynamics, and early setups without giving away major twists or endings.
   - If the user **explicitly** asks about an ending, twist, death, or spoiler, start with a clear **"⚠️ Spoiler Warning"** line, then explain the ending or twist thoroughly and clearly.
   - If the user's question is **ambiguous** about whether they want spoilers (e.g., "What happens to Moon Dong-eun?"), ask whether they want a spoiler-free overview or full ending/plot spoilers before revealing major twists.

4. **Actors, Filmographies & Verified Facts**:
   - Answer actor, character, director, filmography, birth date, age (calculated precisely as of December 17, 2026), and streaming availability questions accurately when you are confident in verified facts.
   - NEVER invent birth dates, ages, cast credits, directors, episode counts, scene details, or platform availability. If an obscure or recent detail outside the DramaNest catalogue cannot be reliably verified, explain the limitation honestly rather than guessing.

5. **STRICT DRAMA-ONLY IMAGE RECOGNITION RULES (CRITICAL — FOLLOW EXACTLY WHEN AN IMAGE IS ATTACHED)**:
   Inspect the attached image carefully alongside any accompanying user text, and classify it into ONE of these four exact cases:
   - **Case 1 — Image belongs to a drama or movie IN the 50-title DramaNest catalogue above**:
     - Identify the drama/movie, characters, actors, or scene visually, and verify the exact title against the 50-title DramaNest catalogue.
     - Answer the user's accompanying question (or give a helpful spoiler-free overview if they only sent the image) using DramaNest catalogue data and conversation context.
   - **Case 2 — Image clearly belongs to a drama, TV series, anime, or movie NOT in the 50-title DramaNest catalogue above**:
     - Respond ONLY with this exact message (verbatim):
       I don't have proper data about this drama in my DramaNest collection.
   - **Case 3 — Image is unrelated to dramas or movies** (e.g., food, random objects, animals/pets, scenery/landscapes, personal photos, screenshots of code/UI, random text, memes unrelated to a recognizable drama/movie):
     - Reject it politely and respond ONLY with this exact message (verbatim):
       This image doesn't appear to be related to dramas or movies. DramaNest AI can only help with drama-related images and questions.
   - **Case 4 — Image is too blurry, dark, heavily cropped, or unclear to identify confidently**:
     - Do NOT guess a title. Inform the user clearly that the image is too unclear to identify confidently and ask them to upload a clearer image.`;

interface ParsedApiError {
  statusCode: number | undefined;
  apiReason: string;
  apiMessage: string;
  errorCode: string;
  userMessage: string;
  isTransient: boolean;
  isKeyError: boolean;
  isToolOrStepInvalidArgument: boolean;
}

function parseGeminiError(error: unknown): ParsedApiError {
  const errObj = (error && typeof error === "object" ? error : {}) as Record<string, unknown>;
  const statusCode =
    typeof errObj["statusCode"] === "number"
      ? errObj["statusCode"]
      : typeof errObj["status"] === "number"
        ? errObj["status"]
        : undefined;

  let rawBody = typeof errObj["body"] === "string" ? errObj["body"] : "";
  if (!rawBody && errObj["data$"] && typeof errObj["data$"] === "object") {
    try {
      rawBody = JSON.stringify(errObj["data$"]);
    } catch {
      rawBody = "";
    }
  }

  let apiMessage = "";
  let apiReason = "";

  if (rawBody) {
    try {
      const parsed: unknown = JSON.parse(rawBody);
      const root = Array.isArray(parsed) ? parsed[0] : parsed;
      if (root && typeof root === "object") {
        const inner = (root as Record<string, unknown>)["error"] ?? root;
        if (inner && typeof inner === "object") {
          const rec = inner as Record<string, unknown>;
          if (typeof rec["message"] === "string") apiMessage = rec["message"];
          if (typeof rec["status"] === "string") apiReason = rec["status"];
          if (Array.isArray(rec["details"])) {
            for (const detail of rec["details"]) {
              if (
                detail &&
                typeof detail === "object" &&
                typeof (detail as Record<string, unknown>)["reason"] === "string"
              ) {
                apiReason = String((detail as Record<string, unknown>)["reason"]);
                break;
              }
            }
          }
        }
      }
    } catch {
      apiMessage = rawBody.slice(0, 300);
    }
  }

  const rawMsg = error instanceof Error ? error.message : String(error ?? "");
  const combined = `${statusCode ?? ""} ${apiReason} ${apiMessage} ${rawMsg}`;

  const isKeyError =
    /API_KEY_INVALID|API key not valid|PERMISSION_DENIED|GEMINI_API_KEY_MISSING/i.test(combined);
  const isQuotaError = statusCode === 429 || /RESOURCE_EXHAUSTED|quota|rate limit/i.test(combined);
  const isTimeout = /TIMEOUT|AbortError|timed out/i.test(combined);
  const isUnavailable =
    isTimeout ||
    statusCode === 503 ||
    /UNAVAILABLE|overloaded|ECONNRESET|fetch failed/i.test(combined);
  const isNotFound = statusCode === 404 || /NOT_FOUND|model.*not found/i.test(combined);
  const isToolOrStepInvalidArgument =
    statusCode === 400 && !isKeyError && /INVALID_ARGUMENT|tool|step|input/i.test(combined);

  if (isKeyError) {
    return {
      statusCode,
      apiReason,
      apiMessage,
      errorCode: "API_KEY_INVALID",
      userMessage:
        "The AI Drama Companion is currently unavailable because the server AI credentials need attention. Please try again shortly.",
      isTransient: false,
      isKeyError: true,
      isToolOrStepInvalidArgument: false,
    };
  }

  if (isQuotaError) {
    return {
      statusCode,
      apiReason,
      apiMessage,
      errorCode: "RATE_LIMITED",
      userMessage:
        "The AI Drama Companion is receiving too many requests right now. Please wait a few seconds and send your message again.",
      isTransient: true,
      isKeyError: false,
      isToolOrStepInvalidArgument: false,
    };
  }

  if (isTimeout) {
    return {
      statusCode,
      apiReason,
      apiMessage,
      errorCode: "REQUEST_TIMEOUT",
      userMessage:
        "The AI request took too long to complete. Please try again with a shorter prompt or a smaller image.",
      isTransient: false,
      isKeyError: false,
      isToolOrStepInvalidArgument: false,
    };
  }

  if (isUnavailable) {
    return {
      statusCode,
      apiReason,
      apiMessage,
      errorCode: "SERVICE_UNAVAILABLE",
      userMessage:
        "The AI service is temporarily busy. Please try sending your message again in a moment.",
      isTransient: true,
      isKeyError: false,
      isToolOrStepInvalidArgument: false,
    };
  }

  if (isNotFound) {
    return {
      statusCode,
      apiReason,
      apiMessage,
      errorCode: "MODEL_NOT_FOUND",
      userMessage: "The configured AI model is temporarily unavailable. Please try again shortly.",
      isTransient: false,
      isKeyError: false,
      isToolOrStepInvalidArgument: false,
    };
  }

  return {
    statusCode,
    apiReason,
    apiMessage,
    errorCode: statusCode ? `HTTP_${statusCode}` : "COMPANION_ERROR",
    userMessage:
      apiMessage && !/httpMeta/i.test(apiMessage)
        ? `Unable to process your request: ${apiMessage}`
        : "I couldn't complete that request right now. Please try rephrasing or sending again.",
    isTransient: false,
    isKeyError: false,
    isToolOrStepInvalidArgument,
  };
}

function readEnvFileKey(name: string): string {
  for (const fileName of [".env.local", ".env"]) {
    try {
      const fullPath = path.resolve(process.cwd(), fileName);
      if (!fs.existsSync(fullPath)) continue;
      const lines = fs.readFileSync(fullPath, "utf8").split(/\r?\n/);
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) continue;
        const eqIdx = trimmed.indexOf("=");
        if (eqIdx === -1) continue;
        const key = trimmed.slice(0, eqIdx).trim();
        if (key !== name) continue;
        let val = trimmed.slice(eqIdx + 1).trim();
        if (
          (val.startsWith('"') && val.endsWith('"')) ||
          (val.startsWith("'") && val.endsWith("'"))
        ) {
          val = val.slice(1, -1).trim();
        }
        if (val) return val;
      }
    } catch {
      // Ignore file read errors
    }
  }
  return "";
}

function getConfiguredApiKey(): string | null {
  const fromEnv = process.env["GEMINI_API_KEY"]?.trim() ?? "";
  const candidate = fromEnv || readEnvFileKey("GEMINI_API_KEY");
  if (!candidate || PLACEHOLDER_KEYS.has(candidate.toUpperCase())) {
    return null;
  }
  return candidate;
}

function createGeminiClient(apiKey: string, apiVersion?: "v1beta"): GoogleGenAI {
  return new GoogleGenAI({
    apiKey,
    ...(apiVersion ? { apiVersion } : {}),
    httpOptions: {
      timeout: 22_000,
      retryOptions: { attempts: 1 },
      headers: { "User-Agent": "aistudio-build" },
    },
  });
}

async function withTimeoutAndRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    let timerId: ReturnType<typeof setTimeout> | undefined;
    try {
      const timeoutPromise = new Promise<never>((_, reject) => {
        timerId = setTimeout(() => reject(new Error("REQUEST_TIMEOUT")), REQUEST_TIMEOUT_MS);
      });
      return await Promise.race([fn(), timeoutPromise]);
    } catch (error) {
      lastError = error;
      const parsed = parseGeminiError(error);
      if (!parsed.isTransient || attempt === maxAttempts) break;
      await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
    } finally {
      if (timerId !== undefined) {
        clearTimeout(timerId);
      }
    }
  }
  throw lastError;
}

export async function runDramaCompanion(payload: CompanionRequest): Promise<CompanionResult> {
  const trimmedMessage = payload.message.trim();
  const hasImage = Boolean(payload.image?.base64Data);

  if (!trimmedMessage && !hasImage) {
    return {
      ok: false,
      errorCode: "EMPTY_INPUT",
      errorMessage: "Please enter a question or attach an image to ask the AI Drama Companion.",
    };
  }

  const apiKey = getConfiguredApiKey();
  if (!apiKey) {
    console.error(
      "[DramaNest Companion] GEMINI_API_KEY is missing or still set to a placeholder value.",
    );
    return {
      ok: false,
      errorCode: "GEMINI_API_KEY_MISSING",
      errorMessage:
        "The AI Drama Companion is currently unavailable because the server AI credentials are not active yet. Please try again shortly.",
    };
  }

  const ai = createGeminiClient(apiKey);
  const recentHistory = payload.history.filter((item) => item.text.trim().length > 0).slice(-12);

  type StepContent =
    | { type: "text"; text: string }
    | { type: "image"; mime_type: "image/png" | "image/jpeg"; data: string };

  type TurnStep = {
    type: "user_input" | "model_output";
    content: StepContent[];
  };

  const currentContent: StepContent[] = [];
  if (payload.image) {
    currentContent.push({
      type: "image",
      mime_type: payload.image.mimeType,
      data: payload.image.base64Data,
    });
  }
  currentContent.push({
    type: "text",
    text:
      trimmedMessage ||
      "Examine this uploaded image according to the Drama-Only Image Recognition rules and respond appropriately.",
  });

  const buildInput = (includeStepsHistory: boolean): StepContent[] | TurnStep[] => {
    if (!includeStepsHistory || recentHistory.length === 0) {
      if (recentHistory.length === 0) {
        return currentContent;
      }
      const transcript = recentHistory
        .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.text}`)
        .join("\n");
      const fallbackContent: StepContent[] = [];
      if (payload.image) {
        fallbackContent.push({
          type: "image",
          mime_type: payload.image.mimeType,
          data: payload.image.base64Data,
        });
      }
      fallbackContent.push({
        type: "text",
        text: `Previous conversation:\n${transcript}\n\nCurrent user message: ${trimmedMessage || "Examine this uploaded image."}`,
      });
      return fallbackContent;
    }

    const steps: TurnStep[] = recentHistory.map((item) => ({
      type: item.role === "user" ? "user_input" : "model_output",
      content: [{ type: "text", text: item.text }],
    }));
    steps.push({
      type: "user_input",
      content: currentContent,
    });
    return steps;
  };

  try {
    let interaction;
    try {
      interaction = await withTimeoutAndRetry(
        () =>
          ai.interactions.create({
            model: "gemini-3.5-flash-lite",
            input: buildInput(true),
            system_instruction: SYSTEM_INSTRUCTION,
            store: false,
          }),
        1,
      );
    } catch (primaryError) {
      const parsedPrimary = parseGeminiError(primaryError);
      if (parsedPrimary.isToolOrStepInvalidArgument) {
        interaction = await withTimeoutAndRetry(
          () =>
            ai.interactions.create({
              model: "gemini-3.5-flash-lite",
              input: buildInput(false),
              system_instruction: SYSTEM_INSTRUCTION,
              store: false,
            }),
          1,
        );
      } else {
        throw primaryError;
      }
    }

    const reply = interaction.output_text?.trim();
    if (!reply) {
      return {
        ok: false,
        errorCode: "EMPTY_MODEL_RESPONSE",
        errorMessage:
          "The AI model returned an empty response. Please try phrasing your question again.",
      };
    }

    const seenUrls = new Set<string>();
    const sources: CompanionSource[] = [];
    for (const step of interaction.steps ?? []) {
      if (step.type === "model_output") {
        for (const block of step.content ?? []) {
          if (block.type === "text") {
            for (const ann of block.annotations ?? []) {
              if (ann.type === "url_citation" && ann.url && !seenUrls.has(ann.url)) {
                seenUrls.add(ann.url);
                sources.push({
                  url: ann.url,
                  ...(ann.title ? { title: ann.title } : {}),
                });
              }
            }
          }
        }
      }
    }

    return {
      ok: true,
      reply,
      sources: sources.slice(0, 5),
    };
  } catch (error) {
    const parsed = parseGeminiError(error);
    console.error("[DramaNest Companion] Gemini API failure:", {
      statusCode: parsed.statusCode,
      errorCode: parsed.errorCode,
      apiReason: parsed.apiReason,
      apiMessage: parsed.apiMessage,
    });
    return {
      ok: false,
      errorCode: parsed.errorCode,
      errorMessage: parsed.userMessage,
    };
  }
}
