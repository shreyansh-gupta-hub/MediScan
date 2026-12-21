import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import "./globals.css";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "MediScan AI — Smart Medical Report Analyzer",
  description:
    "Upload your medical report and receive instant AI-powered insights. Understand blood test results, identify abnormal values, and get clear explanations in seconds.",
  keywords: "medical report, AI health analysis, blood test analyzer, health insights",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600;9..40,700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        className={`${dmSans.variable} antialiased`}
        style={{ background: "var(--color-bg)", color: "var(--color-text-primary)" }}
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
