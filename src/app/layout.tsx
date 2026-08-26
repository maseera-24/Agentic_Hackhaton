import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const inter = Inter({
  variable: '--font-sans',
  subsets: ['latin'],
});

const jetbrainsMono = JetBrains_Mono({
  variable: '--font-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'PLACEMENT AI — Autonomous Campus Placement Operations Agent',
  description:
    'Startup-grade autonomous operations agent coordinating campus recruitment, JD parsing, candidate matching, conflict resolution, and scheduling.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${inter.variable} ${jetbrainsMono.variable} font-sans antialiased bg-[#090d16] text-slate-100 min-h-screen selection:bg-blue-500/20 selection:text-blue-300`}
      >
        {children}
      </body>
    </html>
  );
}
