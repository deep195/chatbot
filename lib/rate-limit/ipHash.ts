import "server-only";
import crypto from "node:crypto";
import { createServiceSupabaseClient } from "@/lib/supabase/server";
import { FREE_TIER_HOURLY_LIMIT } from "@/lib/rag/constants";

export function hashIp(ip: string): string {
  const salt = process.env.RATE_LIMIT_SALT;
  if (!salt) throw new Error("RATE_LIMIT_SALT is not set");
  return crypto.createHmac("sha256", salt).update(ip).digest("hex");
}

function currentHourWindowStart(): string {
  const now = new Date();
  now.setUTCMinutes(0, 0, 0);
  return now.toISOString();
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
}

/**
 * Fail-closed: if the DB call itself errors, we reject the request rather
 * than silently allowing unlimited free-tier usage against the builder's key.
 */
export async function checkAndIncrementRateLimit(
  ip: string,
): Promise<RateLimitResult> {
  const supabase = createServiceSupabaseClient();
  const ipHash = hashIp(ip);
  const windowStart = currentHourWindowStart();

  const { data, error } = await supabase.rpc("increment_rate_limit", {
    p_ip_hash: ipHash,
    p_window_start: windowStart,
  });

  if (error || data == null) {
    return { allowed: false, remaining: 0 };
  }

  const count = data as number;
  return {
    allowed: count <= FREE_TIER_HOURLY_LIMIT,
    remaining: Math.max(0, FREE_TIER_HOURLY_LIMIT - count),
  };
}

export function getClientIp(headers: Headers): string {
  const forwardedFor = headers.get("x-forwarded-for");
  if (forwardedFor) return forwardedFor.split(",")[0].trim();
  return headers.get("x-real-ip") ?? "unknown";
}
