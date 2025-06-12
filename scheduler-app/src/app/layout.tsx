import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Link from "next/link";
import { cookies } from 'next/headers';
import { createClient } from "@/utils/supabase/server"; // Server client for layout
import LogoutButton from "@/components/LogoutButton"; // Import the client component

export const dynamic = 'force-dynamic'; // Ensure layout is always dynamic

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FireShift Scheduler",
  description: "Shift scheduling application",
};

export default async function RootLayout({ // Make it async
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies(); // Await here as well, consistent with page usage
  const supabase = createClient(cookieStore);
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased flex flex-col min-h-screen`}
      >
        <header className="bg-gray-800 text-white p-4 shadow-md">
          <nav className="container mx-auto flex justify-between items-center">
            <Link href="/" className="text-xl font-bold hover:text-gray-300">
              FireShift
            </Link>
            <div className="flex items-center space-x-4">
              <Link href="/shifts" className="text-sm hover:text-gray-300">
                Shifts
              </Link>
              {user ? (
                <>
                  <Link href="/schedule" className="text-sm hover:text-gray-300">
                    Schedule
                  </Link>
                  <Link href="/reports" className="text-sm hover:text-gray-300">
                    Reports
                  </Link>
                  <Link href="/dashboard" className="text-sm hover:text-gray-300">
                    Dashboard
                  </Link>
                  <span className="text-sm">{user.email}</span>
                  <LogoutButton />
                </>
              ) : (
                <Link href="/login" className="text-sm py-2 px-3 rounded-md bg-blue-500 hover:bg-blue-600">
                  Login
                </Link>
              )}
            </div>
          </nav>
        </header>
        <main className="flex-grow container mx-auto p-6">
          {children}
        </main>
        <footer className="bg-gray-200 text-center p-4 text-xs text-gray-500">
          FireShift Scheduler App © 2025
        </footer>
      </body>
    </html>
  );
}
