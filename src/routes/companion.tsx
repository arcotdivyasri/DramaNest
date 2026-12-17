import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Send,
  ImagePlus,
  Trash2,
  PlusSquare,
  X,
  AlertCircle,
  ExternalLink,
  Sparkles,
} from "lucide-react";
import { askDramaCompanion, type CompanionSource } from "@/lib/companion.functions";

type CompanionSearch = {
  ask?: string;
};

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  imagePreviewUrl?: string;
  sources?: CompanionSource[];
  failed?: boolean;
}

interface AttachedImage {
  mimeType: "image/png" | "image/jpeg";
  base64Data: string;
  previewUrl: string;
  fileName: string;
}

const SESSION_STORAGE_KEY = "dramanest_companion_messages_v1";
const CLIENT_TIMEOUT_MS = 35_000;
const MAX_IMAGE_FILE_BYTES = 5 * 1024 * 1024;
const TARGET_UPLOAD_DIMENSION = 1280;
const TARGET_COMPRESS_THRESHOLD_BYTES = 700 * 1024;

const SUGGESTED_PROMPTS = [
  "Recommend a drama",
  "I'm bored — suggest something binge-worthy",
  "Explain the ending of Goblin (spoiler warning ok)",
  "Find dramas by Cha Eun-woo with release years",
  "Naku oka manchi fantasy drama suggest cheyi",
];

export const Route = createFileRoute("/companion")({
  validateSearch: (search: Record<string, unknown>): CompanionSearch => ({
    ...(typeof search["ask"] === "string" && search["ask"].trim() ? { ask: search["ask"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: "AI Drama Companion — DramaNest" },
      {
        name: "description",
        content:
          "Chat with the DramaNest AI Drama Companion in English or Tenglish, upload posters/screenshots for AI vision analysis, and search actor filmographies.",
      },
    ],
  }),
  component: CompanionPage,
});

function renderFormattedReply(text: string) {
  const lines = text.split("\n");
  return lines.map((line, index) => {
    const isSpoilerHeader = /spoiler\s*warning/i.test(line);
    const formattedSegments = line.split(/(\*\*[^*]+\*\*)/g).map((part, pIdx) => {
      if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
        return (
          <strong key={pIdx} className="font-semibold text-soft-white">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return part;
    });

    if (isSpoilerHeader) {
      return (
        <div
          key={index}
          className="my-1.5 rounded-lg border border-soft-pink/40 bg-soft-pink/10 px-3 py-1.5 text-xs font-semibold text-soft-pink"
        >
          {formattedSegments}
        </div>
      );
    }

    if (line.trim() === "") {
      return <div key={index} className="h-2" />;
    }

    return (
      <p key={index} className="leading-relaxed">
        {formattedSegments}
      </p>
    );
  });
}

function getSafeHostname(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

function sanitizeClientErrorMessage(raw: unknown): string {
  const msg = raw instanceof Error ? raw.message : typeof raw === "string" ? raw : "";
  if (msg === "CLIENT_REQUEST_TIMEOUT") {
    return "The request took too long and timed out. Please try again (or use a smaller image).";
  }
  if (!msg || /httpMeta|Seroval|SRV\d+|Unexpected token|JSON/i.test(msg)) {
    return "Unable to reach the AI Drama Companion right now. Please try again.";
  }
  return msg;
}

async function withClientTimeout<T>(promise: Promise<T>, ms = CLIENT_TIMEOUT_MS): Promise<T> {
  let timerId: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeoutPromise = new Promise<never>((_, reject) => {
      timerId = setTimeout(() => reject(new Error("CLIENT_REQUEST_TIMEOUT")), ms);
    });
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timerId !== undefined) {
      clearTimeout(timerId);
    }
  }
}

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Could not read file."));
      }
    };
    reader.onerror = () => reject(new Error("Failed to read file."));
    reader.readAsDataURL(blob);
  });
}

async function optimizeImageForUpload(
  file: File,
  initialMime: "image/png" | "image/jpeg",
): Promise<{ mimeType: "image/png" | "image/jpeg"; dataUrl: string; base64Data: string }> {
  const rawDataUrl = await readBlobAsDataUrl(file);
  const commaIdx = rawDataUrl.indexOf(",");
  if (commaIdx === -1 || !rawDataUrl.slice(commaIdx + 1)) {
    throw new Error("Could not read the selected image file.");
  }

  // Keep small files crisp as-is; downscale/compress larger uploads so RPC stays fast and reliable
  if (file.size <= TARGET_COMPRESS_THRESHOLD_BYTES) {
    return {
      mimeType: initialMime,
      dataUrl: rawDataUrl,
      base64Data: rawDataUrl.slice(commaIdx + 1),
    };
  }

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Image decode failed"));
      el.src = rawDataUrl;
    });

    const maxSide = Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height);
    const scale = maxSide > TARGET_UPLOAD_DIMENSION ? TARGET_UPLOAD_DIMENSION / maxSide : 1;
    const width = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
    const height = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return {
        mimeType: initialMime,
        dataUrl: rawDataUrl,
        base64Data: rawDataUrl.slice(commaIdx + 1),
      };
    }

    ctx.drawImage(img, 0, 0, width, height);
    const targetMime: "image/png" | "image/jpeg" =
      initialMime === "image/png" && file.size <= 1_400_000 ? "image/png" : "image/jpeg";
    const compressedUrl =
      targetMime === "image/jpeg"
        ? canvas.toDataURL("image/jpeg", 0.86)
        : canvas.toDataURL("image/png");
    const cComma = compressedUrl.indexOf(",");
    const compressedBase64 = cComma !== -1 ? compressedUrl.slice(cComma + 1) : "";
    if (compressedBase64 && compressedBase64.length < rawDataUrl.length) {
      return {
        mimeType: targetMime,
        dataUrl: compressedUrl,
        base64Data: compressedBase64,
      };
    }
  } catch {
    // Fall back to original bytes if canvas optimization fails
  }

  return {
    mimeType: initialMime,
    dataUrl: rawDataUrl,
    base64Data: rawDataUrl.slice(commaIdx + 1),
  };
}

function CompanionPage() {
  const { ask } = Route.useSearch();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState(ask ?? "");
  const [attachedImage, setAttachedImage] = useState<AttachedImage | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scrollAnchorRef = useRef<HTMLDivElement | null>(null);
  const isSubmittingRef = useRef(false);

  // Load session conversation history on client mount
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as ChatMessage[];
        if (Array.isArray(parsed)) {
          setMessages(parsed);
        }
      }
    } catch {
      // Ignore storage read errors
    }
  }, []);

  // Persist conversation history within current browser session (text + metadata)
  useEffect(() => {
    try {
      const serializable = messages.map(({ imagePreviewUrl: _omit, ...rest }) => rest);
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(serializable));
    } catch {
      // Ignore quota errors
    }
  }, [messages]);

  // Sync deep-link ?ask=... prompt into editable input
  useEffect(() => {
    if (ask) {
      setInput(ask);
    }
  }, [ask]);

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    scrollAnchorRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleImagePick = async (event: ChangeEvent<HTMLInputElement>) => {
    setErrorBanner(null);
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    let resolvedMime: "image/png" | "image/jpeg" | null = null;
    if (file.type === "image/png") {
      resolvedMime = "image/png";
    } else if (file.type === "image/jpeg" || file.type === "image/jpg") {
      resolvedMime = "image/jpeg";
    } else if (!file.type && lowerName.endsWith(".png")) {
      resolvedMime = "image/png";
    } else if (!file.type && (lowerName.endsWith(".jpg") || lowerName.endsWith(".jpeg"))) {
      resolvedMime = "image/jpeg";
    }

    if (!resolvedMime) {
      setErrorBanner("Unsupported image format. Please upload a PNG, JPG, or JPEG file.");
      return;
    }

    if (file.size === 0) {
      setErrorBanner("The selected image file is empty. Please choose a valid PNG, JPG, or JPEG.");
      return;
    }

    if (file.size > MAX_IMAGE_FILE_BYTES) {
      setErrorBanner("Image is too large. Please select a PNG or JPG/JPEG smaller than 5 MB.");
      return;
    }

    try {
      const optimized = await optimizeImageForUpload(file, resolvedMime);
      setAttachedImage({
        mimeType: optimized.mimeType,
        base64Data: optimized.base64Data,
        previewUrl: optimized.dataUrl,
        fileName: file.name,
      });
    } catch (err) {
      setErrorBanner(sanitizeClientErrorMessage(err));
    }
  };

  const sendMessage = async (overrideText?: string) => {
    const textToSend = (overrideText ?? input).trim();
    if ((!textToSend && !attachedImage) || isLoading || isSubmittingRef.current) return;

    isSubmittingRef.current = true;

    setErrorBanner(null);
    const currentImage = attachedImage;
    const userBubbleText = textToSend || "Please examine this uploaded drama image.";
    const userMsgId = `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const userMsg: ChatMessage = {
      id: userMsgId,
      role: "user",
      text: userBubbleText,
      ...(currentImage ? { imagePreviewUrl: currentImage.previewUrl } : {}),
    };

    const priorHistory = messages
      .filter((m) => !m.failed && m.text.trim().length > 0)
      .map((m) => ({
        role: m.role,
        text: m.text,
      }));

    setMessages((prev) => [...prev, userMsg]);
    if (!overrideText) setInput("");
    setAttachedImage(null);
    setIsLoading(true);

    try {
      const response = await withClientTimeout(
        askDramaCompanion({
          data: {
            message: textToSend,
            history: priorHistory,
            image: currentImage
              ? {
                  mimeType: currentImage.mimeType,
                  base64Data: currentImage.base64Data,
                }
              : null,
          },
        }),
      );

      if (!response.ok) {
        setMessages((prev) => prev.map((m) => (m.id === userMsgId ? { ...m, failed: true } : m)));
        setErrorBanner(response.errorMessage);
        return;
      }

      const assistantMsg: ChatMessage = {
        id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        role: "assistant",
        text: response.reply,
        ...(response.sources.length > 0 ? { sources: response.sources } : {}),
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (error) {
      setMessages((prev) => prev.map((m) => (m.id === userMsgId ? { ...m, failed: true } : m)));
      setErrorBanner(sanitizeClientErrorMessage(error));
    } finally {
      isSubmittingRef.current = false;
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessage();
    }
  };

  const handleResetChat = () => {
    setMessages([]);
    setAttachedImage(null);
    setErrorBanner(null);
    try {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="mx-auto flex h-[calc(100dvh-4rem)] max-w-5xl flex-col px-3 py-3 sm:px-6 sm:py-5">
      {/* Top Chat Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-lavender/20 bg-deep-purple/50 px-4 py-3">
        <div>
          <h1 className="font-display text-lg font-bold text-soft-white sm:text-xl">
            AI Drama Companion
          </h1>
          <p className="text-xs text-muted-foreground">
            English &amp; Tenglish · Spoiler-safe by default · Vision &amp; actor search
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleResetChat}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-lavender/25 bg-midnight/70 px-3 py-1.5 text-xs font-medium text-soft-white transition-colors hover:border-lavender hover:bg-deep-purple"
          >
            <PlusSquare className="h-3.5 w-3.5 text-lavender" />
            <span>New Chat</span>
          </button>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleResetChat}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-soft-pink/25 bg-midnight/70 px-3 py-1.5 text-xs font-medium text-soft-pink transition-colors hover:bg-deep-purple"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear Chat</span>
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Conversation Area */}
      <div className="mt-3 flex-1 overflow-y-auto rounded-2xl border border-lavender/15 bg-[#141226]/85 p-4 sm:p-5">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-lavender/30 bg-deep-purple/70 text-soft-pink">
              <Sparkles className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-display text-xl font-bold text-soft-white sm:text-2xl">
              Ask anything about dramas, actors, or scenes
            </h2>
            <p className="mt-2 max-w-lg text-sm text-muted-foreground">
              Chat in English or typed Tenglish. Ask about all 50 DramaNest titles, actor
              filmographies and ages, scene explanations, or attach a PNG/JPG poster image.
            </p>

            <div className="mt-6 flex max-w-2xl flex-wrap justify-center gap-2">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void sendMessage(prompt)}
                  className="rounded-xl border border-lavender/25 bg-deep-purple/50 px-3.5 py-2 text-xs font-medium text-soft-white transition-colors hover:border-lavender hover:bg-deep-purple"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm sm:max-w-[78%] ${
                    msg.role === "user"
                      ? "bg-lavender text-midnight font-medium rounded-br-sm"
                      : "border border-lavender/20 bg-deep-purple/70 text-soft-white/95 rounded-bl-sm"
                  }`}
                >
                  {msg.imagePreviewUrl && (
                    <img
                      src={msg.imagePreviewUrl}
                      alt="Uploaded drama attachment"
                      referrerPolicy="no-referrer"
                      className="mb-2.5 max-h-56 rounded-xl border border-midnight/20 object-contain"
                    />
                  )}

                  {msg.role === "user" ? (
                    <>
                      <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                      {msg.failed && !isLoading && (
                        <button
                          type="button"
                          onClick={() => void sendMessage(msg.text)}
                          className="mt-1.5 inline-flex items-center rounded-md bg-midnight/20 px-2 py-0.5 text-[11px] font-semibold text-midnight underline hover:bg-midnight/30"
                        >
                          Retry message
                        </button>
                      )}
                    </>
                  ) : (
                    <div className="space-y-1">{renderFormattedReply(msg.text)}</div>
                  )}

                  {msg.sources && msg.sources.length > 0 && (
                    <div className="mt-3 border-t border-lavender/20 pt-2">
                      <p className="text-[11px] font-semibold text-soft-pink">Verified Sources</p>
                      <ul className="mt-1 flex flex-wrap gap-2">
                        {msg.sources.map((src) => (
                          <li key={src.url}>
                            <a
                              href={src.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg border border-lavender/25 bg-midnight/60 px-2 py-1 text-[11px] text-lavender hover:text-soft-pink"
                            >
                              <span className="max-w-[180px] truncate">
                                {src.title || getSafeHostname(src.url)}
                              </span>
                              <ExternalLink className="h-3 w-3 shrink-0" />
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex justify-start" aria-live="polite" aria-label="AI is typing">
                <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-lavender/20 bg-deep-purple/70 px-4 py-3">
                  <span className="typing-dot h-2 w-2 rounded-full bg-lavender [animation-delay:0ms]" />
                  <span className="typing-dot h-2 w-2 rounded-full bg-soft-pink [animation-delay:150ms]" />
                  <span className="typing-dot h-2 w-2 rounded-full bg-lavender [animation-delay:300ms]" />
                </div>
              </div>
            )}

            <div ref={scrollAnchorRef} />
          </div>
        )}
      </div>

      {/* Inline Error Feedback */}
      {errorBanner && (
        <div
          role="alert"
          className="mt-2.5 flex items-start justify-between gap-3 rounded-xl border border-destructive/45 bg-destructive/15 px-3.5 py-2.5 text-xs text-soft-white"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-soft-pink" />
            <span>{errorBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            aria-label="Dismiss message"
            className="text-muted-foreground hover:text-soft-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Composer Bar (Sticky at bottom of flex container so mobile keyboard stays clear) */}
      <form
        onSubmit={handleSubmit}
        className="mt-2.5 rounded-2xl border border-lavender/25 bg-deep-purple/60 p-3"
      >
        {attachedImage && (
          <div className="mb-2.5 flex items-center justify-between gap-3 rounded-xl border border-lavender/25 bg-midnight/80 p-2">
            <div className="flex items-center gap-3 overflow-hidden">
              <img
                src={attachedImage.previewUrl}
                alt="Selected upload preview"
                referrerPolicy="no-referrer"
                className="h-12 w-12 shrink-0 rounded-lg object-cover"
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-soft-white">
                  {attachedImage.fileName}
                </p>
                <p className="text-[11px] text-muted-foreground">Ready for AI image analysis</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAttachedImage(null)}
              aria-label="Remove attached image"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-deep-purple hover:text-soft-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="flex items-end gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".png,.jpg,.jpeg,image/png,image/jpeg"
            onChange={(e) => void handleImagePick(e)}
            className="hidden"
            aria-label="Upload PNG or JPG drama image"
          />

          <button
            type="button"
            disabled={isLoading}
            onClick={() => fileInputRef.current?.click()}
            title="Attach PNG, JPG, or JPEG image"
            aria-label="Attach PNG, JPG, or JPEG image"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-lavender/25 bg-midnight/75 text-soft-white transition-colors hover:border-lavender hover:bg-deep-purple disabled:cursor-not-allowed disabled:opacity-45"
          >
            <ImagePlus className="h-5 w-5 text-soft-pink" />
          </button>

          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            placeholder="Ask in English or Tenglish, or upload a poster..."
            aria-label="Message the AI Drama Companion"
            className="max-h-32 min-h-[44px] flex-1 resize-none rounded-xl border border-lavender/25 bg-midnight/85 px-3.5 py-2.5 text-sm text-soft-white placeholder:text-muted-foreground focus:border-lavender focus:outline-none focus:ring-2 focus:ring-lavender/40"
          />

          <button
            type="submit"
            disabled={isLoading || (!input.trim() && !attachedImage)}
            aria-label="Send message"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-lavender text-midnight transition-colors hover:bg-soft-pink disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Send className="h-5 w-5" />
          </button>
        </div>
      </form>
    </div>
  );
}
