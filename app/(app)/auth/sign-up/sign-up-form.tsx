"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { useRouter } from "nextjs-toploader/app";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { LoadingSwap } from "@/components/ui/loading-swap";
import { PasswordInput } from "@/components/ui/password-input";
import { Separator } from "@/components/ui/separator";
import { clientEnv } from "@/env/client";
import { authClient } from "@/lib/auth/auth-client";
import {
  PASSWORD_REQUIREMENTS,
  type SignUpSchema,
  signUpSchema,
} from "@/lib/auth/auth-validation";
import { AuthLegalNotice } from "../_components/auth-legal-notice";
import { GoogleAuthButton } from "../_components/google-auth-button";

export function SignUpForm({ returnTo }: { returnTo?: string }) {
  const router = useRouter();
  const [captchaToken, setCaptchaToken] = useState<string>();
  const turnstileRef = useRef<TurnstileInstance>(null);
  const form = useForm<SignUpSchema>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const { isSubmitting } = form.formState;

  function resetCaptcha() {
    turnstileRef.current?.reset();
    setCaptchaToken(undefined);
  }

  async function handleSignUp(data: SignUpSchema) {
    await authClient.signUp.email(
      {
        ...data,
        callbackURL: "/auth/email-verified",
        fetchOptions: {
          headers: captchaToken
            ? { "x-captcha-response": captchaToken }
            : undefined,
        },
      },
      {
        onError: resetCaptcha,
        onSuccess: () => {
          router.push("/auth/verify-email");
          router.refresh();
        },
      },
    );
  }

  return (
    <Form {...form}>
      <GoogleAuthButton title="Continue with Google" returnTo={returnTo} />

      <div className="relative my-7">
        <Separator />
        <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-card px-2 text-xs text-muted-foreground">
          Or continue with
        </span>
      </div>
      <form onSubmit={form.handleSubmit(handleSignUp)}>
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl>
                <Input required placeholder="Your Name" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>E-mail</FormLabel>
              <FormControl>
                <Input
                  required
                  type="email"
                  placeholder="Your E-mail"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Password</FormLabel>
              <FormControl>
                <PasswordInput
                  required
                  placeholder="Your Password"
                  {...field}
                />
              </FormControl>
              <FormDescription>{PASSWORD_REQUIREMENTS}</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="confirmPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Confirm Password</FormLabel>
              <FormControl>
                <PasswordInput
                  required
                  placeholder="Confirm Password"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div>
          {clientEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY ? (
            <div className="mb-4 -mt-1 flex w-full justify-center">
              <Turnstile
                ref={turnstileRef}
                siteKey={clientEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY}
                options={{ appearance: "always", size: "flexible" }}
                className="w-full"
                style={{ width: "100%", minWidth: 300 }}
                onSuccess={(token) => setCaptchaToken(token)}
                onExpire={resetCaptcha}
                onError={() => setCaptchaToken(undefined)}
              />
            </div>
          ) : null}

          <Button
            type="submit"
            size="lg"
            disabled={
              isSubmitting ||
              (!!clientEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY && !captchaToken)
            }
            className="w-full cursor-pointer"
          >
            <LoadingSwap isLoading={isSubmitting}>Create Account</LoadingSwap>
          </Button>
        </div>
      </form>

      <AuthLegalNotice />
    </Form>
  );
}
