import { betterAuth } from 'better-auth';
import { emailOTP } from 'better-auth/plugins';
import { drizzleAdapter } from '@better-auth/drizzle-adapter';
import { drizzle } from 'drizzle-orm/d1';
import { authSchema } from '@/db/auth-schema';
import { sendAuthEmail } from '@/lib/auth-email';
import type { ApiBindings } from '@/types';

export function createAuth(env: ApiBindings, executionCtx: ExecutionContext) {
  if (!env.BETTER_AUTH_SECRET || env.BETTER_AUTH_SECRET.length < 32) {
    throw new Error('BETTER_AUTH_SECRET must be configured with at least 32 characters.');
  }
  if (!env.BETTER_AUTH_URL || !env.FRONTEND_ORIGIN) {
    throw new Error('BETTER_AUTH_URL and FRONTEND_ORIGIN must be configured.');
  }

  new URL(env.BETTER_AUTH_URL);
  new URL(env.FRONTEND_ORIGIN);
  const isLocalApi = ['localhost', '127.0.0.1'].includes(
    new URL(env.BETTER_AUTH_URL).hostname,
  );

  const db = drizzle(env.DB, { schema: authSchema });
  const deliverInBackground = (message: Parameters<typeof sendAuthEmail>[1]) => {
    executionCtx.waitUntil(
      sendAuthEmail(env, message).catch((error: unknown) => {
        console.error(
          '[auth-email] delivery failed',
          error instanceof Error ? error.message : 'Unknown email delivery error',
        );
      }),
    );
  };

  return betterAuth({
    appName: 'DanBi',
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: [
      env.FRONTEND_ORIGIN,
      ...(isLocalApi
        ? ['http://localhost:4321', 'http://127.0.0.1:4321']
        : []),
    ],
    database: drizzleAdapter(db, {
      provider: 'sqlite',
      schema: authSchema,
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      autoSignIn: true,
      requireEmailVerification: true,
      revokeSessionsOnPasswordReset: true,
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: true,
      expiresIn: 60 * 60,
      sendVerificationEmail: async ({ user, url }) => {
        deliverInBackground({
          to: user.email,
          subject: 'DanBi 이메일 확인',
          text: `가입 또는 로그인을 계속하려면 아래 링크에서 이메일 주소를 확인해 주세요. 링크는 1시간 동안 유효합니다.\n\n${url}`,
        });
      },
    },
    user: {
      changeEmail: {
        enabled: true,
        updateEmailWithoutVerification: false,
        sendChangeEmailConfirmation: async ({ user, newEmail, url }) => {
          deliverInBackground({
            to: user.email,
            subject: 'DanBi 이메일 변경 확인',
            text: `계정 이메일을 ${newEmail} 주소로 변경하려면 현재 이메일에서 아래 링크를 확인해 주세요.\n\n${url}`,
          });
        },
      },
    },
    plugins: [
      emailOTP({
        otpLength: 6,
        expiresIn: 5 * 60,
        allowedAttempts: 3,
        rateLimit: { window: 60, max: 3 },
        storeOTP: 'hashed',
        sendVerificationOTP: async ({ email, otp, type }) => {
          const subject = type === 'forget-password'
            ? 'DanBi 비밀번호 재설정 코드'
            : 'DanBi 이메일 확인 코드';
          deliverInBackground({
            to: email,
            subject,
            text: `인증 코드: ${otp}\n\n이 코드는 5분 동안 유효하며 최대 3회까지 입력할 수 있습니다. 요청하지 않았다면 이 메일을 무시해 주세요.`,
          });
        },
      }),
    ],
    advanced: {
      ipAddress: {
        ipAddressHeaders: ['cf-connecting-ip'],
      },
    },
  });
}
