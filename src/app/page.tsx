import Script from 'next/script';
import { SitePage } from '@/components/SitePage';
import { getSiteData } from '@/lib/data';

export const dynamic = 'force-dynamic';

interface HomePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const [result, params] = await Promise.all([getSiteData(), searchParams]);
  const contact = typeof params.contact === 'string' ? params.contact : undefined;
  const contactReason = typeof params.reason === 'string' ? params.reason : undefined;

  return (
    <>
      <SitePage data={result.data} contact={contact} contactReason={contactReason} />
      <Script src="/assets/js/site.js" strategy="afterInteractive" />
    </>
  );
}
