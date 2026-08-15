import type { Metadata } from "next";
import { Geist, Geist_Mono, Lexend } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { ThemeProvider } from "@/components/theme-provider";
import { ColorThemeProvider, NO_FLASH_COLOR_THEME_SCRIPT } from "@/components/color-theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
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

const lexend = Lexend({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "https://mindloop-pink.vercel.app"),
  title: {
    default: "Mindloop — Study smarter with AI-powered active recall",
    template: "%s · Mindloop",
  },
  description:
    "Paste your notes or upload a document and Mindloop turns it into flashcards, adaptive quizzes, practice tests, and an AI tutor grounded in your own material.",
  openGraph: {
    title: "Mindloop",
    description:
      "Turn any study guide into flashcards, tests, and an AI tutor grounded in your own material.",
    siteName: "Mindloop",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Mindloop",
    description: "Turn any study guide into flashcards, tests, and an AI tutor.",
  },
  applicationName: "Mindloop",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <ClerkProvider>
      <html
        lang="en"
        suppressHydrationWarning
        className={`${geistSans.variable} ${geistMono.variable} ${lexend.variable} h-full antialiased`}
      >
        <body className="min-h-full flex flex-col">
          <script dangerouslySetInnerHTML={{ __html: NO_FLASH_COLOR_THEME_SCRIPT }} />
          <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
            <ColorThemeProvider>
              <TooltipProvider delayDuration={200}>
                {children}
                <Toaster richColors position="bottom-right" />
              </TooltipProvider>
            </ColorThemeProvider>
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
