import type { Metadata } from 'next';
import Script from 'next/script';
import './admin.css';

export const metadata: Metadata = {
  title: 'Admin',
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Script src="/assets/js/admin.js" strategy="afterInteractive" />
    </>
  );
}
