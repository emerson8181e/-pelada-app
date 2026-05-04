import { supabase } from "@/integrations/supabase/client";
import type { FunctionInvokeOptions } from "@supabase/supabase-js";

/**
 * Invokes a Supabase Edge Function with Authorization: Bearer <access_token>.
 * Always refreshes session from storage so the token is current.
 */
export async function invokeEdgeFunction<T = unknown>(
  name: string,
  options: FunctionInvokeOptions = {},
): Promise<ReturnType<typeof supabase.functions.invoke<T>>> {
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;

  if (sessionError) {
    console.warn("[invokeEdgeFunction] getSession error", { name, message: sessionError.message });
  }

  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return supabase.functions.invoke<T>(name, { ...options, headers });
}
