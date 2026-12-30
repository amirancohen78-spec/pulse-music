import type { GenerateContentConfig, GoogleGenAI } from "@google/genai";

export const MAKEOVER_GEMINI_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.5-flash",
  "gemini-3.0-flash",
] as const;

type GenerateContents = Parameters<
  GoogleGenAI["models"]["generateContent"]
>[0]["contents"];

function extractStatusAndMessage(err: unknown): {
  status: number | null;
  code: string;
  message: string;
} {
  if (!err || typeof err !== "object") {
    return { status: null, code: "", message: String(err ?? "") };
  }
  const e = err as {
    status?: number | string;
    code?: number | string;
    message?: string;
    error?: { code?: number | string; status?: string; message?: string };
  };

  const numericStatus =
    typeof e.status === "number"
      ? e.status
      : typeof e.code === "number"
        ? e.code
        : typeof e.error?.code === "number"
          ? e.error.code
          : null;

  const code = String(e.error?.status || e.code || e.status || "").toUpperCase();
  const message = String(e.error?.message || e.message || "");

  return { status: numericStatus, code, message };
}

export function isOverloadError(err: unknown): boolean {
  const { status, code, message } = extractStatusAndMessage(err);
  const lower = message.toLowerCase();
  return (
    status === 503 ||
    code.includes("UNAVAILABLE") ||
    lower.includes("503") ||
    lower.includes("high demand") ||
    lower.includes("overloaded") ||
    lower.includes("unavailable")
  );
}

export function isRateLimitError(err: unknown): boolean {
  const { status, code, message } = extractStatusAndMessage(err);
  const lower = message.toLowerCase();
  return (
    status === 429 ||
    code.includes("RESOURCE_EXHAUSTED") ||
    lower.includes("429") ||
    lower.includes("rate limit") ||
    lower.includes("quota") ||
    lower.includes("resource_exhausted")
  );
}

export function isTransientGeminiError(err: unknown): boolean {
  return isOverloadError(err) || isRateLimitError(err);
}

export function isModelNotFoundError(err: unknown): boolean {
  const { status, code, message } = extractStatusAndMessage(err);
  const lower = message.toLowerCase();
  return (
    status === 404 ||
    code.includes("NOT_FOUND") ||
    lower.includes("404") ||
    lower.includes("no longer available") ||
    lower.includes("not found")
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function generateWithGeminiFallback(params: {
  ai: GoogleGenAI;
  contents: GenerateContents;
  config?: GenerateContentConfig;
  models?: readonly string[];
  maxRetriesPerModel?: number;
  baseDelayMs?: number;
}) {
  const {
    ai,
    contents,
    config,
    models = MAKEOVER_GEMINI_MODELS,
    maxRetriesPerModel = 2,
    baseDelayMs = 600,
  } = params;

  let lastError: unknown = new Error("Gemini request failed");

  for (const model of models) {
    for (let attempt = 0; attempt <= maxRetriesPerModel; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents,
          config,
        });
        return { response, modelUsed: model };
      } catch (err: unknown) {
        lastError = err;

        if (isModelNotFoundError(err)) {
          console.warn(
            `Gemini model ${model} unavailable (404), trying next fallback model.`,
          );
          break;
        }

        if (isTransientGeminiError(err)) {
          const isLastAttemptForModel = attempt === maxRetriesPerModel;
          if (!isLastAttemptForModel) {
            const jitter = Math.floor(Math.random() * 150);
            const delay = baseDelayMs * Math.pow(2, attempt) + jitter;
            console.warn(
              `Transient error on ${model} (attempt ${attempt + 1}/${maxRetriesPerModel + 1}), retrying in ${delay}ms...`,
            );
            await sleep(delay);
            continue;
          }
          console.warn(
            `Exhausted retries on ${model}, falling back to next model if available.`,
          );
          break;
        }

        // Non-transient error (e.g., invalid key / bad request) — fail fast
        throw err;
      }
    }
  }

  throw lastError;
}

export function formatGeminiErrorResponse(err: unknown): {
  message: string;
  httpStatus: number;
} {
  if (isOverloadError(err)) {
    return {
      message: "שרתי ה-AI עמוסים כרגע, אנא נסה שוב בעוד מספר שניות.",
      httpStatus: 503,
    };
  }
  if (isRateLimitError(err)) {
    return {
      message: "בוצעו יותר מדי בקשות ברצף ל-AI. המתן מספר שניות ונסה שוב.",
      httpStatus: 429,
    };
  }
  const { status, code, message } = extractStatusAndMessage(err);
  const lower = message.toLowerCase();
  if (
    status === 401 ||
    status === 403 ||
    code.includes("PERMISSION_DENIED") ||
    code.includes("UNAUTHENTICATED") ||
    lower.includes("api key")
  ) {
    return {
      message:
        "מפתח ה-GEMINI_API_KEY אינו תקין או ללא הרשאה. בדוק את הגדרות השרת.",
      httpStatus: status === 401 ? 401 : 403,
    };
  }
  if (isModelNotFoundError(err)) {
    return {
      message: "מודל ה-AI אינו זמין כרגע. אנא נסה שוב מאוחר יותר.",
      httpStatus: 503,
    };
  }
  return {
    message: "שרתי ה-AI נתקלו בשגיאה זמנית, אנא נסה שוב בעוד מספר שניות.",
    httpStatus: 500,
  };
}
