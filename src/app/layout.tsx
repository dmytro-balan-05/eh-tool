import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { NavGate } from "@/features/nav/NavGate";
import { AppFooter } from "@/features/nav/AppFooter";

const geistSans = Geist({
    variable: "--font-geist-sans",
    subsets: ["latin"],
});
const geistMono = Geist_Mono({
    variable: "--font-geist-mono",
    subsets: ["latin"],
});

export const metadata: Metadata = {
    title: "EH Tool",
    description: "Dispatch workspace for offering vehicles, tracking requests and building daily reports.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    const sha = process.env.VERCEL_GIT_COMMIT_SHA;
    const build = sha ? sha.slice(0, 7) : "dev";

    return (
        <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`} suppressHydrationWarning>
        <body className="min-h-full flex flex-col"><Providers><NavGate />{children}<AppFooter build={build} /></Providers></body>
        </html>
    );
}