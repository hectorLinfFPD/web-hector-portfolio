"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import LiquidEther from "../LiquidEther/LiquidEther";
import MeltText from "../MeltText/MeltText";

// Module-level constant so the array reference stays stable across renders
// (otherwise LiquidEther's useEffect would tear down/rebuild WebGL each render).
const HERO_LIQUID_COLORS = ["#D9E6FF"];

const HeroSection = () => {
  const sectionRef = useRef(null);
  const loaderRef = useRef(null);
  const loaderCounterRef = useRef(null);
  const stroke1Ref = useRef(null);
  const stroke2Ref = useRef(null);
  const endLineRef = useRef(null);
  const [loaderDone, setLoaderDone] = useState(false);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    document.body.style.overflow = "hidden";

    // Hide hero elements initially
    gsap.set([stroke1Ref.current, stroke2Ref.current], { autoAlpha: 0, width: "0%" });
    gsap.set(endLineRef.current, { autoAlpha: 0 });

    // Breaker line: invisible at the top of the page, fades in as the user
    // scrolls down. Tied to scroll position via scrub so it tracks Lenis
    // smooth-scroll precisely.
    const endLineTrigger = ScrollTrigger.create({
      trigger: sectionRef.current,
      start: "top top",
      end: "+=300",
      scrub: true,
      animation: gsap.to(endLineRef.current, { autoAlpha: 1, ease: "none" }),
    });

    // Pick stroke widths based on viewport so the strokes don't dwarf the hero
    // on phones.
    const isMobile = window.matchMedia("(max-width: 768px)").matches;
    const stroke1Width = isMobile ? "40vw" : "22vw";
    const stroke2Width = isMobile ? "30vw" : "16vw";

    const tl = gsap.timeline({
      onComplete: () => {
        setLoaderDone(true);
        document.body.style.overflow = "";
      },
    });

    const counter = { value: 0 };

    // Loader counter: 0 → 100
    tl.to(
      counter,
      {
        value: 100,
        duration: 2,
        ease: "power2.inOut",
        onUpdate: () => {
          if (loaderCounterRef.current) {
            loaderCounterRef.current.innerText = `${Math.floor(counter.value)}`;
          }
        },
      },
      "anim",
    );

    // Loader slide up
    tl.to(
      loaderRef.current,
      {
        y: "-100%",
        duration: 1.8,
        ease: "power3.out",
      },
      "anim+=2.2",
    );

    // Counter fade out
    tl.to(
      loaderCounterRef.current,
      {
        autoAlpha: 0,
        duration: 1,
        ease: "power2.out",
      },
      "anim+=2",
    );

    // Stroke 2 animation (right side, slightly earlier)
    tl.to(
      stroke2Ref.current,
      {
        autoAlpha: 1,
        width: stroke2Width,
        duration: 1,
        ease: "power2.out",
      },
      "anim+=4.3",
    );

    // Stroke 1 animation (left side)
    tl.to(
      stroke1Ref.current,
      {
        autoAlpha: 1,
        width: stroke1Width,
        duration: 1,
        ease: "power2.out",
      },
      "anim+=4.5",
    );

    return () => {
      tl.kill();
      endLineTrigger.kill();
      document.body.style.overflow = "";
    };
  }, []);

  return (
    <>
      {/* Loader */}
      <div id="loader" ref={loaderRef}>
        <div id="loader-counter" ref={loaderCounterRef}>
          0
        </div>
      </div>

      {/* Hero */}
      <div id="hero-section" ref={sectionRef}>
        {/* Animated fluid background */}
        <div id="hero-bg-fluid">
          <LiquidEther
            colors={HERO_LIQUID_COLORS}
            mouseForce={20}
            cursorSize={100}
            isViscous={false}
            viscous={30}
            iterationsViscous={32}
            iterationsPoisson={32}
            resolution={0.5}
            isBounce={false}
            autoDemo={true}
            autoSpeed={0.5}
            autoIntensity={2.2}
            takeoverDuration={0.25}
            autoResumeDelay={3000}
            autoRampDuration={0.6}
          />
        </div>

        {/* Back stroke (behind the 3D scene) */}
        <div id="hero-stroke-2" ref={stroke2Ref}>
          <img src="/Svg_Stroke.png" alt="" draggable="false" />
        </div>

        {/* 3D liquid cube + text */}
        <MeltText />

        {/* Front stroke (top-most) */}
        <div id="hero-stroke-1" ref={stroke1Ref}>
          <img src="/Svg_Stroke.png" alt="" draggable="false" />
        </div>

        {/* End-of-hero indicator line */}
        <div className="hero-end-line" ref={endLineRef}></div>
      </div>
    </>
  );
};

export default HeroSection;
