import Link from "next/link";

export function AuthLegalNotice() {
  return (
    <p className="mt-4 text-center text-xs leading-relaxed text-muted-foreground">
      By continuing, you accept our{" "}
      <Link
        href="/legal/terms-of-service"
        className="underline underline-offset-2 hover:text-foreground"
      >
        Terms of Service
      </Link>{" "}
      and{" "}
      <Link
        href="/legal/privacy-policy"
        className="underline underline-offset-2 hover:text-foreground"
      >
        Privacy Policy
      </Link>
      .
    </p>
  );
}
