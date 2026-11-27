import { AnimateIcon } from "@animate-ui/react/icons";
import Link from "next/link";
import { BookOpen } from "@/components/animate-ui/icons/book-open";
import { Compass } from "@/components/animate-ui/icons/compass";
import { CourseCard } from "@/components/course-card";
import { OneTap } from "@/components/one-tap";
import { OwnedCoursesProvider } from "@/components/ownership-provider";
import { Button } from "@/components/ui/button";
import { SITE_DESCRIPTION } from "@/lib/constants/site";
import { getCourses } from "@/lib/data/courses";
import { getUserCount } from "@/lib/data/users";
import { buildPublicMetadata, getLandingSocialImage } from "@/lib/seo";
import { cn } from "@/lib/ui";
import { CTASection } from "./_components/cta";
import { FAQ } from "./_components/faq";
import { GridBackground } from "./_components/grid-background";
import { HeroBadge } from "./_components/hero-badge";
import { HeroImage } from "./_components/hero-image";
import { WhyChoose } from "./_components/why-choose";

export const metadata = buildPublicMetadata({
  description: SITE_DESCRIPTION,
  path: "/",
  images: [getLandingSocialImage()],
});

export const dynamic = "force-static";
export const revalidate = 3600;

export default async function Home() {
  const [courses, userCount] = await Promise.all([
    getCourses(),
    getUserCount(),
  ]);

  const formattedUserCount = Math.max(10, Math.floor(userCount / 10) * 10);
  const featuredCourse = courses[0];
  const featuredPreviewLink =
    featuredCourse?.slug &&
    (featuredCourse.firstFreeLessonSlug ?? featuredCourse.firstLessonSlug)
      ? `/course/${featuredCourse.slug}/${featuredCourse.firstFreeLessonSlug ?? featuredCourse.firstLessonSlug}`
      : "#";

  return (
    <div className="w-full flex flex-col ">
      <OneTap />
      <GridBackground />
      <section className="mt-0 sm:mt-2 z-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
            <div className="flex flex-col gap-4 sm:gap-6 text-left order-1 lg:order-1">
              <div className="flex items-center justify-center md:justify-start">
                <HeroBadge />
              </div>
              <h1 className="text-3xl sm:text-5xl text-center md:text-left font-bold text-foreground leading-tight text-balance text-shadow-md">
                Master{" "}
                <span
                  className={cn(
                    "bg-clip-text",
                    "text-transparent",
                    "text-shadow-lg",
                    "bg-gradient-to-b",
                    "from-[color-mix(in_oklab,var(--primary)_96%,white_12%)]",
                    "to-[color-mix(in_oklab,var(--primary)_82%,black_5%)]",
                    "dark:from-[color-mix(in_oklab,var(--primary)_86%,white_50%)]",
                    "dark:to-[color-mix(in_oklab,var(--primary)_85%,var(--background)_10%)]",
                  )}
                >
                  Mathematics
                </span>{" "}
                with Engaging Courses
              </h1>
              <p className="text-md sm:text-lg text-center md:text-left text-muted-foreground max-w-xl">
                Learn from a{" "}
                <b className="text-foreground/80 text-shadow-md">
                  dedicated math educator
                </b>{" "}
                with interactive lessons, exercises, and real-life examples.
                Perfect for all learning styles.
              </p>

              <div className="flex flex-col sm:flex-row gap-4">
                <AnimateIcon animateOnHover>
                  <Button size="xl" asChild className="w-full">
                    <a href="#courses">
                      <Compass className="size-5" /> Explore Courses
                    </a>
                  </Button>
                </AnimateIcon>
                {courses.length > 0 && (
                  <AnimateIcon animateOnHover>
                    <Button
                      variant="outline"
                      size="xl"
                      asChild
                      className="backdrop-blur-2xl shadow-sm w-full"
                    >
                      {/* already prefetched */}
                      <Link href={featuredPreviewLink}>
                        <BookOpen className="size-4" /> Watch Free Demo
                      </Link>
                    </Button>{" "}
                  </AnimateIcon>
                )}
              </div>
              <div className="flex h-16 items-center gap-8 pt-4">
                <div>
                  <p className="text-2xl font-bold text-foreground">
                    {formattedUserCount}+
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Students Learning
                  </p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">
                    {courses.length}
                  </p>
                  <p className="text-sm text-muted-foreground">Courses</p>
                </div>
              </div>
            </div>
            <div className="flex flex-col items-center order-3 lg:order-2 w-full">
              <HeroImage className="h-[450px] -my-8 rounded-2xl sm:h-128 lg:h-150 max-w-md lg:max-w-none mx-auto" />
            </div>
          </div>
        </div>
      </section>
      {courses.length > 0 ? (
        <div className="mt-24 pb-16 bg-linear-to-b from-background to-neutral-100 dark:to-neutral-900">
          <div className="px-4 sm:px-6 max-w-7xl mx-auto text-center">
            <h2
              className="text-3xl sm:text-4xl font-bold text-foreground scroll-mt-24"
              id="courses"
            >
              Courses
            </h2>
            <p className="mt-2 text-md sm:text-lg text-muted-foreground max-w-2xl mx-auto">
              Explore our carefully designed math courses and interactive
              lessons to help you master concepts efficiently and confidently.
            </p>
          </div>

          <div className="mt-8 px-4 sm:px-6 max-w-7xl mx-auto w-full">
            <OwnedCoursesProvider
              courseIds={courses.map((course) => course.id)}
            >
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
                {courses.map((course) => (
                  <CourseCard key={course.id} course={course} owned={false} />
                ))}
              </div>
            </OwnedCoursesProvider>
          </div>
        </div>
      ) : (
        <div className="mt-16 px-4 sm:px-6 max-w-7xl mx-auto text-center text-muted-foreground">
          <h2 className="text-2xl sm:text-3xl font-semibold">
            No Courses Available
          </h2>
          <p className="mt-2 text-md sm:text-lg">
            No courses are available at the moment. Please check back later!
          </p>
        </div>
      )}

      <WhyChoose />
      <FAQ />
      <CTASection
        userCount={formattedUserCount}
        courseCount={courses.length}
        previewLink={courses.length > 0 ? featuredPreviewLink : undefined}
      />
    </div>
  );
}
