import { SiGithub } from "@icons-pack/react-simple-icons";
import { Mail } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { FooterAccountLinks } from "@/components/footer/footer-auth-links";
import { APP_NAME } from "@/lib/constants/site";

export default function Footer() {
  return (
    <footer className="w-full border-t border-foreground/10 bg-transparent">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 mb-6">
          <div className="md:col-span-4 flex flex-col gap-3">
            <Link
              href="/"
              className="flex items-center gap-3 font-semibold text-base hover:text-primary transition-colors"
            >
              <Image
                src="/logo512.png"
                alt="Logo"
                width={20}
                height={20}
                quality={100}
              />
              <span>{APP_NAME}</span>
            </Link>
            <p className="text-sm text-foreground/60 max-w-xs">
              Transforming math education <br /> with interactive, engaging
              courses.
            </p>
          </div>

          <div className="md:col-span-8 grid grid-cols-3 gap-6">
            <div className="flex flex-col gap-3">
              <p className="font-medium text-sm text-foreground">Explore</p>
              <nav
                aria-label="Footer Links"
                className="flex flex-col gap-2 text-sm"
              >
                <Link
                  href="/#courses"
                  className="text-foreground/70 hover:text-primary transition-colors"
                >
                  Courses
                </Link>
                <Link
                  href="/#faq"
                  className="text-foreground/70 hover:text-primary transition-colors"
                >
                  FAQ
                </Link>
              </nav>
            </div>

            <div className="flex flex-col gap-3">
              <p className="font-medium text-sm text-foreground">Account</p>
              <nav
                aria-label="Account Links"
                className="flex flex-col gap-2 text-sm"
              >
                <FooterAccountLinks />
              </nav>
            </div>

            <div className="flex flex-col gap-3">
              <p className="font-medium text-sm text-foreground">Connect</p>
              <Link
                href="https://github.com/maciekt07/nextjs-math-course"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-sm text-foreground/70 hover:text-primary transition-colors w-fit"
              >
                <SiGithub size={18} />
                <span>GitHub</span>
              </Link>
              <a
                href="mailto:contact@maciejtwarog.dev"
                className="flex items-center gap-2 text-sm text-foreground/70 hover:text-primary transition-colors w-fit"
              >
                <Mail size={18} />
                <span>Contact</span>
              </a>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-foreground/10 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-center text-xs text-foreground/50">
            © {new Date().getFullYear()} {APP_NAME}. All rights reserved.
          </p>
          <nav
            aria-label="Legal"
            className="flex flex-wrap justify-center gap-4 text-xs text-foreground/60"
          >
            <Link
              href="/legal/privacy-policy"
              className="hover:text-primary transition-colors"
            >
              Privacy Policy
            </Link>
            <Link
              href="/legal/terms-of-service"
              className="hover:text-primary transition-colors"
            >
              Terms of Service
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
