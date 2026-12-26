import type { Metadata } from 'next';
import Script from 'next/script';

export const metadata: Metadata = {
  title: 'Admin · Zion Portfolio',
  description: 'Portfolio CMS',
  robots: { index: false, follow: false },
  icons: { icon: '/assets/favicon.svg' },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap"
          rel="stylesheet"
        />
        <link rel="stylesheet" href="/assets/css/admin.css" />
      </head>
      <body>
        {children}
        <Script src="/assets/js/admin.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
