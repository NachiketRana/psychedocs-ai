import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { MorphBackground } from "@/components/morph-background";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "PsycheDocs AI",
  description: "Clinical Intake Intelligence Platform for mental health",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="relative min-h-full">
        <MorphBackground />
        <div className="relative z-10 flex min-h-full flex-col">{children}</div>
        <Toaster />
      </body>
    </html>
  );
}
