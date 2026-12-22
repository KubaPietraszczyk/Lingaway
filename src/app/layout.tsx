import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { plPL } from "@clerk/localizations";
import "./globals.css";
import { Poppins } from "next/font/google";
import { SnackbarProvider } from "@/components/ui/SnackbarProvider";
import { UserProfileProvider } from "@/components/providers/UserProfileProvider";
import { OfflineSyncProvider } from "@/components/providers/OfflineSyncProvider";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
});

export const metadata: Metadata = {
  title: "Lingaway",
  description: "AI-powered travel language learning app",
  manifest: "/manifest.json",
};

const colorSchemeInitScript = `
try {
  var saved = localStorage.getItem("color-scheme") || localStorage.getItem("theme");
  var scheme = saved === "dark" || saved === "light" ? saved : "light dark";
  var meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) meta.content = scheme;
} catch (e) {}
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider localization={plPL}>
      <html lang="pl" suppressHydrationWarning>
        <head>
          <meta name="color-scheme" content="light dark" />
          <script dangerouslySetInnerHTML={{ __html: colorSchemeInitScript }} />
        </head>
        <body className={`${poppins.variable} font-sans antialiased`}>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-full focus:bg-primary focus:text-on-primary focus:text-sm focus:font-medium focus:shadow-lg"
          >
            Przejdź do treści
          </a>
          <SnackbarProvider>
            <OfflineSyncProvider>
              <UserProfileProvider>{children}</UserProfileProvider>
            </OfflineSyncProvider>
          </SnackbarProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
