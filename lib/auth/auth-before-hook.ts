import "server-only";

import {
  APIError,
  createAuthMiddleware,
  getSessionFromCtx,
} from "better-auth/api";
import type { User } from "better-auth/types";
import {
  nameSchema,
  passkeyNameSchema,
  passwordSchema,
} from "@/lib/auth/auth-validation";
import { LIMITS } from "@/lib/constants/limits";

const PATHS = {
  SIGN_UP: "/sign-up/email",
  RESET_PASSWORD: "/reset-password",
  CHANGE_PASSWORD: "/change-password",
  REQUEST_PASSWORD_RESET: "/request-password-reset",
  UPDATE_USER: "/update-user",
  CHANGE_EMAIL: "/change-email",
  PASSKEY_VERIFY_REGISTRATION: "/passkey/verify-registration",
  PASSKEY_UPDATE: "/passkey/update-passkey",
} as const satisfies Record<string, string>;

type AuthPath = (typeof PATHS)[keyof typeof PATHS];

const PATH_RULES: Record<string, ReadonlySet<AuthPath>> = {
  password: new Set<AuthPath>([
    PATHS.SIGN_UP,
    PATHS.RESET_PASSWORD,
    PATHS.CHANGE_PASSWORD,
  ]),
  name: new Set<AuthPath>([PATHS.UPDATE_USER]),
  emailVerified: new Set<AuthPath>([
    PATHS.RESET_PASSWORD,
    PATHS.CHANGE_PASSWORD,
    PATHS.REQUEST_PASSWORD_RESET,
    PATHS.UPDATE_USER,
    PATHS.CHANGE_EMAIL,
  ]),
  credentialsOnly: new Set<AuthPath>([
    PATHS.CHANGE_PASSWORD,
    PATHS.CHANGE_EMAIL,
  ]),
  credentialsOnlyByEmail: new Set<AuthPath>([
    PATHS.REQUEST_PASSWORD_RESET,
    PATHS.RESET_PASSWORD,
  ]),
  passkeyName: new Set<AuthPath>([
    PATHS.PASSKEY_VERIFY_REGISTRATION,
    PATHS.PASSKEY_UPDATE,
  ]),
  passkeyLimit: new Set<AuthPath>([PATHS.PASSKEY_VERIFY_REGISTRATION]),
};

const AUTH_PATH_SET = new Set(Object.values(PATHS));

function isAuthPath(path: string): path is AuthPath {
  return AUTH_PATH_SET.has(path as AuthPath);
}

type CTX = Parameters<Parameters<typeof createAuthMiddleware>[0]>[0];

const validators = {
  password(ctx: CTX) {
    const password = ctx.body.password ?? ctx.body.newPassword;
    if (!passwordSchema.safeParse(password).success) {
      throw new APIError("BAD_REQUEST", {
        message: "Password not strong enough",
      });
    }
  },

  name(ctx: CTX) {
    if (!nameSchema.safeParse(ctx.body.name).success) {
      throw new APIError("BAD_REQUEST", { message: "Invalid name" });
    }
  },

  passkeyName(ctx: CTX) {
    if (ctx.body?.name === undefined) return;
    if (!passkeyNameSchema.safeParse(ctx.body.name).success) {
      throw new APIError("BAD_REQUEST", { message: "Invalid passkey name" });
    }
  },

  async passkeyLimit(ctx: CTX) {
    const session = await getSessionFromCtx(ctx, { disableCookieCache: true });
    if (!session?.user?.id) return;

    const passkeys = await ctx.context.adapter.findMany({
      model: "passkey",
      where: [{ field: "userId", value: session.user.id }],
    });

    if (passkeys.length >= LIMITS.auth.maxPasskeys) {
      throw new APIError("FORBIDDEN", {
        message: `You can have at most ${LIMITS.auth.maxPasskeys} passkeys.`,
      });
    }
  },

  async emailVerified(ctx: CTX) {
    const session = await getSessionFromCtx(ctx, { disableCookieCache: true });
    const email = session?.user?.email ?? ctx.body?.email;
    if (!email) return;

    const user = (await ctx.context.adapter.findOne({
      model: "user",
      where: [{ field: "email", value: email }],
    })) as User | null;

    if (user && !user.emailVerified) {
      throw new APIError("FORBIDDEN", {
        message: "Please verify your email before performing this action",
      });
    }
  },

  async credentialsOnly(ctx: CTX) {
    const session = await getSessionFromCtx(ctx, { disableCookieCache: true });
    if (!session?.user?.id) return;

    const accounts = (await ctx.context.adapter.findMany({
      model: "account",
      where: [{ field: "userId", value: session.user.id }],
    })) as Array<{ providerId: string }>;

    if (!accounts.some((acc) => acc.providerId === "credential")) {
      throw new APIError("FORBIDDEN", {
        message: "This action requires a credentials account.",
      });
    }
  },

  async credentialsOnlyByEmail(ctx: CTX) {
    const email = ctx.body?.email;
    if (!email) return;

    const user = (await ctx.context.adapter.findOne({
      model: "user",
      where: [{ field: "email", value: email }],
    })) as User | null;

    if (!user) return;

    const accounts = (await ctx.context.adapter.findMany({
      model: "account",
      where: [{ field: "userId", value: user.id }],
    })) as Array<{ providerId: string }>;

    if (!accounts.some((acc) => acc.providerId === "credential")) {
      throw new APIError("FORBIDDEN", {
        message: "This action requires a credentials account.",
      });
    }
  },
};

export const authBeforeHook = createAuthMiddleware(async (ctx) => {
  if (!isAuthPath(ctx.path)) return;

  const checks = Object.entries(PATH_RULES) as [
    keyof typeof validators,
    ReadonlySet<AuthPath>,
  ][];

  for (const [rule, paths] of checks) {
    if (paths.has(ctx.path)) {
      await validators[rule](ctx);
    }
  }
});
