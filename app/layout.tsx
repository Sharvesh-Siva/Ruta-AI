import type { Metadata } from 'next';
import { Fraunces, Plus_Jakarta_Sans, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';
import { WorkspaceProvider } from '@/components/providers/WorkspaceProvider';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { AppShell } from '@/components/layout/AppShell';

const fraunces = Fraunces({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-serif',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'Ruta AI — Find Your Direction. Prove Your Potential.',
  description:
    'Experience realistic career challenges, receive structured rubric diagnostics, build constrained projects, and document evidence-backed readiness.',
  openGraph: {
    title: 'Ruta AI — Find Your Direction. Prove Your Potential.',
    description:
      'Experience realistic career challenges, receive structured rubric diagnostics, build constrained projects, and document evidence-backed readiness.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Ruta AI — Find Your Direction. Prove Your Potential.',
    description:
      'Experience realistic career challenges, receive structured rubric diagnostics, build constrained projects, and document evidence-backed readiness.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${plusJakarta.variable} ${ibmPlexMono.variable}`}
    >
      <body suppressHydrationWarning className="min-h-screen bg-[#F7F3FF] text-[#302044]">
        <ErrorBoundary>
          <WorkspaceProvider>
            <AppShell>{children}</AppShell>
          </WorkspaceProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
