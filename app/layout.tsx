import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Target75 – Smart Attendance Tracker",
  description:
    "Track your attendance intelligently. Get AI-powered insights on your safe-to-miss classes and receive alerts before you fall below 75%.",
  keywords: ["attendance", "vignan", "target75", "student", "tracker"],
  openGraph: {
    title: "Target75 – Smart Attendance Tracker",
    description: "Never fall below 75% again. Intelligent attendance dashboard.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#0a0a0f] antialiased">{children}</body>
    </html>
  );
}
