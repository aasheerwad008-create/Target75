/**
 * lib/supabase.ts
 *
 * Lightweight Supabase client utility for Target75.
 * Uses the public anon key for client-side reads protected by Row Level Security.
 * For server-side writes (e.g. from the sync engine), use the service_role key
 * exclusively in server environments (GitHub Actions, Next.js Server Actions).
 */

import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Missing Supabase environment variables. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in your .env.local file."
  );
}

/** Client-side Supabase instance (uses anon key, governed by RLS policies) */
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// ─── Type definitions mirroring Supabase table schema ──────────────────────

export interface SubjectAttendance {
  id: string;
  ht_no: string;
  subject_code: string;
  subject_name: string;
  total_classes: number;
  attended_classes: number;
  percentage: number;
  synced_at: string; // ISO timestamp
}

export interface AttendanceSnapshot {
  id: string;
  ht_no: string;
  student_name: string;
  overall_percentage: number;
  safe_to_miss: number | null; // null means already in danger zone
  need_to_attend: number | null; // null means already safe
  status: "safe" | "warning" | "danger";
  snapshot_date: string; // YYYY-MM-DD
  subjects: SubjectAttendance[];
}

// ─── Data fetching helpers ──────────────────────────────────────────────────

/**
 * Fetches the latest attendance snapshot for a given student.
 * Falls back to null if no data found (student not yet synced).
 */
export async function getLatestSnapshot(
  htNo: string
): Promise<AttendanceSnapshot | null> {
  const { data, error } = await supabase
    .from("attendance_snapshots")
    .select("*, subjects:subject_attendance(*)")
    .eq("ht_no", htNo.toUpperCase())
    .order("snapshot_date", { ascending: false })
    .limit(1)
    .single();

  if (error) {
    console.error("[Supabase] getLatestSnapshot error:", error.message);
    return null;
  }

  return data as AttendanceSnapshot;
}

/**
 * Fetches attendance history (last N days) for sparkline chart.
 */
export async function getAttendanceHistory(
  htNo: string,
  days = 30
): Promise<{ snapshot_date: string; overall_percentage: number }[]> {
  const since = new Date();
  since.setDate(since.getDate() - days);

  const { data, error } = await supabase
    .from("attendance_snapshots")
    .select("snapshot_date, overall_percentage")
    .eq("ht_no", htNo.toUpperCase())
    .gte("snapshot_date", since.toISOString().split("T")[0])
    .order("snapshot_date", { ascending: true });

  if (error) {
    console.error("[Supabase] getAttendanceHistory error:", error.message);
    return [];
  }

  return data ?? [];
}
