import { NextResponse, type NextRequest } from 'next/server';
import { hasSupabaseEnv } from '@/lib/supabase/env';
import { createPublicSupabase } from '@/lib/supabase/public';
import { isValidEmail } from '@/lib/utils';

export const runtime = 'nodejs';

function wantsJson(request: NextRequest): boolean {
  return (request.headers.get('accept') ?? '').includes('application/json');
}

function jsonReply(payload: Record<string, unknown>, status = 200): NextResponse {
  return NextResponse.json(payload, { status });
}

function redirectWith(request: NextRequest, query: string): NextResponse {
  return NextResponse.redirect(new URL(`/?${query}#contact`, request.url), 303);
}

function isSameOrigin(request: NextRequest): boolean {
  const host = request.headers.get('host');
  if (!host) return true;
  const candidate = request.headers.get('origin') || request.headers.get('referer');
  if (!candidate) return true;
  try {
    return new URL(candidate).host === host;
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const wantsJsonResponse = wantsJson(request);

  if (!isSameOrigin(request)) {
    return wantsJsonResponse
      ? jsonReply({ ok: false, message: 'Invalid request origin.' }, 403)
      : new NextResponse('Forbidden', { status: 403 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return wantsJsonResponse
      ? jsonReply({ ok: false, message: 'Invalid form submission.' }, 400)
      : redirectWith(request, 'contact=error&reason=validation');
  }

  const field = (key: string): string => {
    const value = formData.get(key);
    return typeof value === 'string' ? value.trim() : '';
  };

  // Honeypot: pretend success, never store.
  if (field('website') !== '') {
    return wantsJsonResponse
      ? jsonReply({ ok: true, message: 'Thanks! Your message has been sent.' })
      : redirectWith(request, 'contact=success');
  }

  const name = field('name');
  const email = field('email');
  const message = field('message');

  let validationError = '';
  if (name.length < 2 || name.length > 100) {
    validationError = 'Please enter your name (2–100 characters).';
  } else if (!isValidEmail(email)) {
    validationError = 'Please enter a valid email address.';
  } else if (message.length < 10 || message.length > 5000) {
    validationError = 'Please write a message between 10 and 5,000 characters.';
  }

  if (validationError) {
    return wantsJsonResponse
      ? jsonReply({ ok: false, message: validationError }, 400)
      : redirectWith(request, 'contact=error&reason=validation');
  }

  if (!hasSupabaseEnv()) {
    const configMessage =
      'The contact form is not connected yet. Please email me directly instead.';
    return wantsJsonResponse
      ? jsonReply({ ok: false, message: configMessage }, 503)
      : redirectWith(request, 'contact=error&reason=config');
  }

  const forwarded = request.headers.get('x-forwarded-for') ?? '';
  const ip = (forwarded.split(',')[0]?.trim() || request.headers.get('x-real-ip')?.trim() || '').slice(
    0,
    45,
  );
  const userAgent = (request.headers.get('user-agent') ?? '').slice(0, 255);

  try {
    const supabase = createPublicSupabase();
    const { error } = await supabase.rpc('submit_inquiry', {
      p_name: name,
      p_email: email,
      p_message: message,
      p_ip: ip || null,
      p_user_agent: userAgent || null,
    });

    if (error) {
      const dbMessage = error.message ?? '';
      if (dbMessage.includes('RATE_LIMIT')) {
        const rateMessage =
          'You have sent several messages recently. Please try again in a few minutes.';
        return wantsJsonResponse
          ? jsonReply({ ok: false, message: rateMessage }, 429)
          : redirectWith(request, 'contact=error&reason=rate');
      }
      if (dbMessage.includes('INVALID_')) {
        const invalidMessage = 'Please check your name, email and message and try again.';
        return wantsJsonResponse
          ? jsonReply({ ok: false, message: invalidMessage }, 400)
          : redirectWith(request, 'contact=error&reason=validation');
      }
      console.error('Contact RPC failed:', dbMessage);
      const serverMessage =
        'Something went wrong sending your message. Please email me directly instead.';
      return wantsJsonResponse
        ? jsonReply({ ok: false, message: serverMessage }, 500)
        : redirectWith(request, 'contact=error&reason=server');
    }
  } catch (error) {
    console.error('Contact submission failed:', error);
    const serverMessage =
      'Something went wrong sending your message. Please email me directly instead.';
    return wantsJsonResponse
      ? jsonReply({ ok: false, message: serverMessage }, 500)
      : redirectWith(request, 'contact=error&reason=server');
  }

  const successMessage = `Thanks, ${name}! Your message has been sent — I will get back to you soon.`;
  return wantsJsonResponse
    ? jsonReply({ ok: true, message: successMessage })
    : redirectWith(request, 'contact=success');
}
