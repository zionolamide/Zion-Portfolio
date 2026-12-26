import type { Metadata } from 'next';
import Script from 'next/script';
import { getSiteUrl } from '@/lib/utils';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'Timehin Zion — Web Developer, Digital Designer and Content Creator',
  description:
    'I build websites and web apps, design brands and create content that helps businesses grow online.',
  alternates: { canonical: '/' },
  icons: { icon: '/assets/favicon.svg' },
  openGraph: {
    type: 'website',
    siteName: 'Timehin Zion',
    url: '/',
    title: 'Timehin Zion — Web Developer, Digital Designer and Content Creator',
    description:
      'I build websites and web apps, design brands and create content that helps businesses grow online.',
    images: [
      {
        url: '/assets/pictures/timehin-zion-portrait.jpg',
        width: 1024,
        height: 1024,
        alt: 'Timehin Zion',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Timehin Zion — Web Developer, Digital Designer and Content Creator',
    description:
      'I build websites and web apps, design brands and create content that helps businesses grow online.',
    images: ['/assets/pictures/timehin-zion-portrait.jpg'],
  },
};

export default function SiteRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <link rel="stylesheet" href="/assets/css/site.css" />
      </head>
      <body className="site-body">
        {children}
        <Script src="/assets/js/site.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
