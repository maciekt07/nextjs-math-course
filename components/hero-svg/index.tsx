"use client";

import dynamic from "next/dynamic";
import { type SVGProps, useEffect, useState } from "react";
import Floor from "@/components/hero-svg/floor";

const HeroElements = dynamic(() => import("./elements"), {
  ssr: false,
  loading: () => null,
});

const preloadHeroElements = () => import("./elements");

const HeroSvgComponent = (props: SVGProps<SVGSVGElement>) => {
  const [show, setShow] = useState<boolean>(false);

  useEffect(() => {
    let cancelled = false;
    const preload = preloadHeroElements();

    const showElements = () => {
      preload.then(() => {
        if (!cancelled) {
          setShow(true);
        }
      });
    };

    if ("requestIdleCallback" in window) {
      const id = requestIdleCallback(showElements, { timeout: 2000 });
      return () => {
        cancelled = true;
        cancelIdleCallback(id);
      };
    }

    const id = setTimeout(showElements, 500);
    return () => {
      cancelled = true;
      clearTimeout(id);
    };
  }, []);

  return (
    <svg
      width={500}
      height={500}
      viewBox="0 0 500 500"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <g id="Hero-SVG">
        {/* floor is SSR */}
        <Floor />
        {show && <HeroElements />}
      </g>
    </svg>
  );
};

export default HeroSvgComponent;
