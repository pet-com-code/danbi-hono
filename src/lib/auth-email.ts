import type { ApiBindings } from '@/types';

export type AuthEmailMessage = {
  to: string;
  subject: string;
  text: string;
};

/** Deliver auth email locally to the Wrangler console or through Resend. */
export async function sendAuthEmail(
  env: ApiBindings,
  message: AuthEmailMessage,
): Promise<void> {
  const hostname = new URL(env.BETTER_AUTH_URL).hostname;
  const isLocalApi = hostname === 'localhost' || hostname === '127.0.0.1';

  if (isLocalApi && env.AUTH_EMAIL_MODE === 'console') {
    console.info('[auth-email:console]', message);
    return;
  }

  if (env.AUTH_EMAIL_MODE !== 'resend') {
    throw new Error('Set AUTH_EMAIL_MODE to console (local only) or resend.');
  }
  if (!env.RESEND_API_KEY || !env.AUTH_EMAIL_FROM) {
    throw new Error('RESEND_API_KEY and AUTH_EMAIL_FROM are required for Resend.');
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: env.AUTH_EMAIL_FROM,
      to: [message.to],
      subject: message.subject,
      text: message.text,
    }),
  });

  if (!response.ok) {
    throw new Error(`Resend rejected the auth email with status ${response.status}.`);
  }
}
