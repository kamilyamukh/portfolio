import type { Metadata } from "next";
import { VT323 } from "next/font/google";
import "./globals.css";

// Used only in retro mode (see globals.css).
const retro = VT323({ weight: "400", subsets: ["latin"], variable: "--font-retro" });

export const metadata: Metadata = {
  metadataBase: new URL("https://www.kmukh.me"),
  title: "Kamilya Mukh",
  description:
    "Kamilya Mukh, from Almaty, Kazakhstan. Piano, and the place where music, the mind and AI meet.",
  openGraph: {
    title: "Kamilya Mukh",
    description:
      "Piano, and the place where music, the mind and AI meet. Research in language and cognition, and things I've built.",
    url: "https://www.kmukh.me",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={retro.variable}>
      <body>{children}</body>
    </html>
  );
}
