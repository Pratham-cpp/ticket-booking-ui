import type { Metadata } from "next";
import { Bricolage_Grotesque, Geist } from "next/font/google";
import { AuthProvider } from "@/components/auth-dialog";
import { Header } from "@/components/header";
import { Tabs } from "@/components/tabs";
import "./globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Ticket Booking", template: "%s | Ticket Booking" },
  description: "Find an event and book your seats.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geist.variable} ${bricolage.variable} antialiased`}>
      <body className="font-sans">
        <AuthProvider>
          <Header />
          <Tabs />
          {/* The space at the bottom keeps the phone's tab bar from covering anything. */}
          <main className="mx-auto max-w-6xl px-4 pt-6 pb-28 sm:px-6 sm:pt-10 sm:pb-16">{children}</main>
        </AuthProvider>
      </body>
    </html>
  );
}
