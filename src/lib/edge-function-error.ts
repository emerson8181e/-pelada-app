import { FunctionsHttpError } from "@supabase/supabase-js";

export type EdgeFunctionErrorPayload = {
  error: string;
  code?: string;
};

/** Parses JSON body from a failed invoke() when available (FunctionsHttpError.context). */
export async function getInvokeErrorPayload(error: unknown): Promise<EdgeFunctionErrorPayload | null> {
  if (!(error instanceof FunctionsHttpError)) return null;
  try {
    const body = (await error.context.json()) as { error?: unknown; code?: unknown };
    const msg = typeof body?.error === "string" && body.error.length > 0 ? body.error : null;
    const code = typeof body?.code === "string" && body.code.length > 0 ? body.code : undefined;
    if (msg) return { error: msg, code };
  } catch {
    /* body may be empty or non-JSON */
  }
  return null;
}

/**
 * Human-readable message for invoke() failures.
 * Prefers JSON { error } from the function body, then FunctionsHttpError.context.json().
 */
export async function getInvokeErrorMessage(data: unknown, error: unknown): Promise<string> {
  const errFromData = (data as { error?: string } | null)?.error;
  if (typeof errFromData === "string" && errFromData.length > 0) return errFromData;

  const fromContext = await getInvokeErrorPayload(error);
  if (fromContext?.error) return fromContext.error;

  if (error instanceof Error && error.message) return error.message;
  return "Erro ao chamar função";
}

/** Same as getInvokeErrorMessage but includes machine code when present (e.g. for logging). */
export async function getInvokeErrorDetails(data: unknown, error: unknown): Promise<EdgeFunctionErrorPayload> {
  const message = await getInvokeErrorMessage(data, error);
  const fromData = data as { code?: string } | null;
  const codeFromData = typeof fromData?.code === "string" ? fromData.code : undefined;
  const fromCtx = await getInvokeErrorPayload(error);
  return { error: message, code: codeFromData ?? fromCtx?.code };
}
