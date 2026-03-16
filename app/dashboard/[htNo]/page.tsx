import { Metadata } from "next";
import DashboardClient from "@/components/DashboardClient";
import { getMockStudentData } from "@/lib/mockData";

interface Props {
  params: Promise<{ htNo: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { htNo } = await params;
  return {
    title: `Dashboard – ${htNo} | Target75`,
  };
}

export default async function DashboardPage({ params }: Props) {
  const { htNo } = await params;
  // In production: fetch real data from Supabase here (server-side)
  // const data = await getStudentAttendance(htNo);
  const data = getMockStudentData(htNo);

  return <DashboardClient data={data} htNo={htNo} />;
}
