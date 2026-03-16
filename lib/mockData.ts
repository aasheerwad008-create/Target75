/**
 * lib/mockData.ts
 *
 * Mock data for development and demonstration.
 * Replace with real Supabase queries in production.
 */

export interface SubjectData {
  subject_code: string;
  subject_name: string;
  total_classes: number;
  attended_classes: number;
  percentage: number;
}

export interface StudentData {
  ht_no: string;
  student_name: string;
  branch: string;
  section: string;
  semester: string;
  overall_percentage: number;
  overall_attended: number;
  overall_total: number;
  safe_to_miss: number | null;
  need_to_attend: number | null;
  status: "safe" | "warning" | "danger";
  last_synced: string;
  subjects: SubjectData[];
}

/** Calculates insight metrics given total and attended class counts */
function calculateInsights(
  total: number,
  attended: number,
  target = 0.75
): { safe_to_miss: number | null; need_to_attend: number | null; status: "safe" | "warning" | "danger" } {
  const pct = total > 0 ? attended / total : 0;

  if (pct >= target) {
    // Classes student can miss while staying at or above target
    const safeMiss = Math.floor(attended / target - total);
    const status: "safe" | "warning" | "danger" =
      pct >= 0.80 ? "safe" : "warning";
    return { safe_to_miss: Math.max(0, safeMiss), need_to_attend: null, status };
  } else {
    // Classes needed to reach target: (0.75*(T+n) = A+n) => n = (0.75T - A) / 0.25
    const needed = Math.ceil((target * total - attended) / (1 - target));
    return { safe_to_miss: null, need_to_attend: Math.max(0, needed), status: "danger" };
  }
}

/**
 * Generates mock student data seeded from the HT number.
 * In production this is replaced by Supabase queries.
 */
export function getMockStudentData(htNo: string): StudentData {
  // Deterministic seed from the HT number so demo data is consistent
  const seed = htNo
    .split("")
    .reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const rand = (min: number, max: number) =>
    min + ((seed * 7 + min * 13) % (max - min + 1));

  const subjects: SubjectData[] = [
    { subject_code: "DM", subject_name: "Discrete Mathematics", total_classes: rand(60, 80), attended_classes: 0, percentage: 0 },
    { subject_code: "ATCD", subject_name: "Automata Theory & Compiler Design", total_classes: rand(55, 75), attended_classes: 0, percentage: 0 },
    { subject_code: "DBMS", subject_name: "Database Management Systems", total_classes: rand(65, 85), attended_classes: 0, percentage: 0 },
    { subject_code: "OS", subject_name: "Operating Systems", total_classes: rand(60, 78), attended_classes: 0, percentage: 0 },
    { subject_code: "CN", subject_name: "Computer Networks", total_classes: rand(50, 70), attended_classes: 0, percentage: 0 },
    { subject_code: "SE", subject_name: "Software Engineering", total_classes: rand(45, 65), attended_classes: 0, percentage: 0 },
  ];

  // Assign attendance percentages spread across a realistic range
  const basePercentages = [82, 68, 91, 77, 55, 88];
  subjects.forEach((s, i) => {
    const pct = Math.min(100, Math.max(0, basePercentages[i] + ((seed % 7) - 3)));
    s.attended_classes = Math.round((pct / 100) * s.total_classes);
    s.percentage = Math.round((s.attended_classes / s.total_classes) * 100 * 10) / 10;
  });

  const overallTotal = subjects.reduce((a, s) => a + s.total_classes, 0);
  const overallAttended = subjects.reduce((a, s) => a + s.attended_classes, 0);
  const overallPercentage =
    Math.round((overallAttended / overallTotal) * 100 * 10) / 10;

  const insights = calculateInsights(overallTotal, overallAttended);

  return {
    ht_no: htNo,
    student_name: "Student",
    branch: "CSE",
    section: "A",
    semester: "II-II",
    overall_percentage: overallPercentage,
    overall_attended: overallAttended,
    overall_total: overallTotal,
    ...insights,
    last_synced: new Date().toISOString(),
    subjects,
  };
}
