import type { Metadata } from "next";
import { Allura, Cormorant_Garamond, Manrope, Playfair_Display, Gaegu, Quicksand } from "next/font/google";
import "./globals.css";
import { PostHogProvider } from "@/components/PostHogProvider";

const manrope = Manrope({
    subsets: ["latin"],
    variable: "--font-inter",
    display: "swap",
});

const gaegu = Gaegu({
    subsets: ["latin"],
    weight: ["400", "700"],
    variable: "--font-gaegu",
    display: "swap",
});

const quicksand = Quicksand({
    subsets: ["latin"],
    weight: ["500", "700"],
    variable: "--font-quicksand",
    display: "swap",
});

const cormorant = Cormorant_Garamond({
    subsets: ["latin"],
    weight: ["400", "500", "600", "700"],
    style: ["normal", "italic"],
    variable: "--font-playfair",
    display: "swap",
});

const playfairDisplay = Playfair_Display({
    subsets: ["latin"],
    weight: ["500", "600", "700", "800"],
    variable: "--font-caveat",
    display: "swap",
});

const allura = Allura({
    subsets: ["latin"],
    weight: ["400"],
    variable: "--font-dancing",
    display: "swap",
});

export const metadata: Metadata = {
    title: "Sincere",
    description: "A premium, focused environment to craft unforgettable love letters and confessions.",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en" suppressHydrationWarning>
            <body
                className={`${manrope.variable} ${cormorant.variable} ${playfairDisplay.variable} ${allura.variable} ${gaegu.variable} ${quicksand.variable} antialiased`}
            >
                <PostHogProvider />
                {children}
            </body>
        </html>
    );
}
