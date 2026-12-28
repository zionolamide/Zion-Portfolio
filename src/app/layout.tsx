import type { Metadata } from 'next';
import { getSiteUrl } from '@/lib/utils';
import './globals.css';

const siteUrl = getSiteUrl();
const siteTitle =
  'Timehin Zion | Full-Stack Web Developer, Graphic Designer & Content Creator in Lagos';
const siteDescription =
  'Timehin Zion is a full-stack web developer, graphic designer and content creator in Lagos, Nigeria, available for remote work. WordPress and Next.js websites, web apps, branding, content and virtual assistance.';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: siteTitle,
    template: '%s | Timehin Zion',
  },
  description: siteDescription,
  keywords: [
    'Lagos remote web developer',
    'remote web developer Nigeria',
    'full-stack web developer Lagos',
    'WordPress developer Lagos',
    'Next.js developer Nigeria',
    'React developer Lagos',
    'graphic designer Lagos',
    'content creator Lagos',
    'virtual assistant Nigeria',
    'WooCommerce developer',
    'branding and logo design Nigeria',
    'website designer Lagos',
  ],
  authors: [{ name: 'Timehin Zion', url: siteUrl }],
  creator: 'Timehin Zion',
  alternates: { canonical: '/' },
  icons: { icon: '/assets/favicon.svg' },
  openGraph: {
    type: 'website',
    locale: 'en_NG',
    url: '/',
    siteName: 'Timehin Zion',
    title: siteTitle,
    description: siteDescription,
    images: [
      {
        url: '/assets/pictures/timehin-zion-portrait.jpg',
        width: 1024,
        height: 1024,
        alt: 'Timehin Zion, full-stack web developer and graphic designer in Lagos',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: siteTitle,
    description: siteDescription,
    images: ['/assets/pictures/timehin-zion-portrait.jpg'],
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="scroll-smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#FAFAFA] font-sans text-[#111318] antialiased">
        {children}
      </body>
    </html>
  );
}
