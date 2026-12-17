import { createServerFn } from "@tanstack/react-start";
import type {
  CompanionHistoryItem,
  CompanionImagePayload,
  CompanionResult,
  CompanionSource,
} from "./companion.server";

export type { CompanionHistoryItem, CompanionImagePayload, CompanionResult, CompanionSource };

export interface AskCompanionInput {
  message: string;
  history: CompanionHistoryItem[];
  image?: CompanionImagePayload | null;
}

export interface FeedbackSubmissionInput {
  name: string;
  email: string;
  topic: string;
  message: string;
}

export interface FeedbackSubmissionResult {
  submittedAt: string;
  referenceId: string;
  deliveryMode: "recorded";
  summary: string;
}

type ValidationOutcome =
  { ok: true; value: AskCompanionInput } | { ok: false; errorMessage: string };

function validateAskPayload(raw: unknown): ValidationOutcome {
  if (!raw || typeof raw !== "object") {
    return { ok: false, errorMessage: "Invalid chat request payload." };
  }
  const obj = raw as Record<string, unknown>;
  const message = typeof obj["message"] === "string" ? obj["message"].slice(0, 4000) : "";

  const rawHistory = Array.isArray(obj["history"]) ? obj["history"] : [];
  const history: CompanionHistoryItem[] = [];
  for (const entry of rawHistory.slice(-14)) {
    if (entry && typeof entry === "object") {
      const item = entry as Record<string, unknown>;
      const role = item["role"] === "assistant" ? "assistant" : "user";
      const text = typeof item["text"] === "string" ? item["text"].slice(0, 4000) : "";
      if (text.trim()) {
        history.push({ role, text });
      }
    }
  }

  let image: CompanionImagePayload | null = null;
  if (obj["image"] != null) {
    if (typeof obj["image"] !== "object") {
      return {
        ok: false,
        errorMessage: "Uploaded image must be a valid PNG, JPG, or JPEG file under 5 MB.",
      };
    }
    const img = obj["image"] as Record<string, unknown>;
    const mimeType = img["mimeType"];
    const base64Data = img["base64Data"];
    if (
      (mimeType === "image/png" || mimeType === "image/jpeg") &&
      typeof base64Data === "string" &&
      base64Data.length > 0 &&
      base64Data.length <= 7_500_000
    ) {
      image = { mimeType, base64Data };
    } else {
      return {
        ok: false,
        errorMessage: "Uploaded image must be a valid PNG, JPG, or JPEG file under 5 MB.",
      };
    }
  }

  return { ok: true, value: { message, history, image } };
}

function validateFeedbackInput(raw: unknown): FeedbackSubmissionInput {
  if (!raw || typeof raw !== "object") {
    throw new Error("Invalid feedback payload.");
  }
  const obj = raw as Record<string, unknown>;
  const name = typeof obj["name"] === "string" ? obj["name"].trim() : "";
  const email = typeof obj["email"] === "string" ? obj["email"].trim() : "";
  const topic = typeof obj["topic"] === "string" ? obj["topic"].trim() : "General Feedback";
  const message = typeof obj["message"] === "string" ? obj["message"].trim() : "";

  if (name.length < 2) {
    throw new Error("Please enter your name (at least 2 characters).");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Please enter a valid email address.");
  }
  if (message.length < 10) {
    throw new Error("Please write a message of at least 10 characters.");
  }

  return {
    name: name.slice(0, 120),
    email: email.slice(0, 160),
    topic: topic.slice(0, 80),
    message: message.slice(0, 2000),
  };
}

export const askDramaCompanion = createServerFn({ method: "POST" })
  .inputValidator((raw: unknown) => raw)
  .handler(async ({ data }): Promise<CompanionResult> => {
    const validated = validateAskPayload(data);
    if (!validated.ok) {
      return {
        ok: false,
        errorCode: "INVALID_INPUT",
        errorMessage: validated.errorMessage,
      };
    }

    try {
      const { runDramaCompanion } = await import("./companion.server");
      return await runDramaCompanion(validated.value);
    } catch (error) {
      console.error("[DramaNest Companion] Unexpected server error:", error);
      return {
        ok: false,
        errorCode: "INTERNAL_ERROR",
        errorMessage:
          "Something went wrong while reaching the AI Drama Companion. Please try again.",
      };
    }
  });

export const submitFeedback = createServerFn({ method: "POST" })
  .inputValidator(validateFeedbackInput)
  .handler(async ({ data }): Promise<FeedbackSubmissionResult> => {
    const submittedAt = new Date().toISOString();
    const referenceId = `DN-${Date.now().toString(36).toUpperCase()}`;
    return {
      submittedAt,
      referenceId,
      deliveryMode: "recorded",
      summary: `Feedback (${data.topic}) received from ${data.name}.`,
    };
  });
