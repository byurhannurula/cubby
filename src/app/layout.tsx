import type { Metadata, Viewport } from 'next';
import { Sofia_Sans_Condensed, Wix_Madefor_Text } from 'next/font/google';
import { ThemeProvider } from 'next-themes';

import { ServiceWorker } from '@/components/app/service-worker';
import { Toaster } from '@/components/ui/sonner';

import './globals.css';

const body = Wix_Madefor_Text({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-body',
});
// Only for the markings printed on the drawn parts.
const label = Sofia_Sans_Condensed({
  subsets: ['latin', 'cyrillic', 'greek'],
  variable: '--font-label',
});

export const metadata: Metadata = {
  title: { default: 'Cubby', template: '%s · Cubby' },
  description: 'What you own, where it is, and what you paid.',
  applicationName: 'Cubby',
  appleWebApp: { capable: true, title: 'Cubby', statusBarStyle: 'default' },
  // Private home app: keep it out of search engines.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f6f6f7' },
    { media: '(prefers-color-scheme: dark)', color: '#111113' },
  ],
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    // next-themes sets the class before hydration.
    <html
      lang="en"
      className={`${body.variable} ${label.variable}`}
      suppressHydrationWarning
    >
      <body>
        <ThemeProvider attribute="class" disableTransitionOnChange>
          {children}
          <Toaster position="top-center" />
        </ThemeProvider>
        <ServiceWorker />
      </body>
    </html>
  );
}
