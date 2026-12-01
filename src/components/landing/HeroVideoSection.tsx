"use client";

import React, { useEffect, useRef, useState } from "react";
import { HERO_VIDEO_CONFIG } from "@/data/landingData";
import { Pause, Play, Volume2, VolumeX, X } from "lucide-react";

export default function HeroVideoSection() {
  const hasNativeVideo = Boolean(
    HERO_VIDEO_CONFIG.mp4Src || HERO_VIDEO_CONFIG.webmSrc
  );
  const hasYoutube = !hasNativeVideo && Boolean(HERO_VIDEO_CONFIG.youtubeId);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) {
      setReducedMotion(true);
      setIsPlaying(false);
    }
  }, []);

  useEffect(() => {
    if (!isModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isModalOpen]);

  const togglePlay = () => {
    if (hasNativeVideo && videoRef.current) {
      if (videoRef.current.paused) {
        void videoRef.current.play();
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
      return;
    }
    setIsPlaying((prev) => !prev);
  };

  const toggleMute = () => {
    if (hasNativeVideo && videoRef.current) {
      videoRef.current.muted = !isMuted;
    }
    setIsMuted((prev) => !prev);
  };

  const youtubeBgSrc = `https://www.youtube.com/embed/${HERO_VIDEO_CONFIG.youtubeId}?autoplay=1&mute=1&loop=1&playlist=${HERO_VIDEO_CONFIG.youtubeId}&controls=0&rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&disablekb=1`;

  return (
    <section className="bg-[#F4F8F6] px-4 pb-10 pt-5 sm:px-6 sm:pb-12 sm:pt-7 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Clean Rectangular Real-Footage Cinema Hero */}
        <div className="relative aspect-[16/10] min-h-[340px] w-full overflow-hidden rounded-2xl bg-[#0C2A21] shadow-[0_24px_60px_-28px_rgba(12,42,33,0.4)] sm:aspect-[16/9] lg:aspect-[21/9] lg:max-h-[600px]">
          {/* Photorealistic RAS Facility Base Layer (visible immediately while video loads or when paused) */}
          <img
            src={HERO_VIDEO_CONFIG.posterSrc}
            alt={HERO_VIDEO_CONFIG.systemName}
            className="absolute inset-0 h-full w-full object-cover"
          />

          {/* Real Video Footage Layer */}
          {hasNativeVideo ? (
            <video
              ref={videoRef}
              className="absolute inset-0 h-full w-full object-cover"
              autoPlay={!reducedMotion}
              muted={isMuted}
              loop
              playsInline
              poster={HERO_VIDEO_CONFIG.posterSrc}
            >
              {HERO_VIDEO_CONFIG.webmSrc && (
                <source src={HERO_VIDEO_CONFIG.webmSrc} type="video/webm" />
              )}
              {HERO_VIDEO_CONFIG.mp4Src && (
                <source src={HERO_VIDEO_CONFIG.mp4Src} type="video/mp4" />
              )}
            </video>
          ) : (
            hasYoutube &&
            isPlaying &&
            !reducedMotion && (
              <div className="pointer-events-none absolute inset-0 overflow-hidden">
                <iframe
                  src={youtubeBgSrc}
                  title={HERO_VIDEO_CONFIG.systemName}
                  className="absolute left-1/2 top-1/2 aspect-video min-h-full min-w-full -translate-x-1/2 -translate-y-1/2 scale-[1.12] border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  tabIndex={-1}
                />
              </div>
            )
          )}

          {/* Restrained Bottom Scrim for Minimal Text Contrast */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#061813]/85 via-[#061813]/20 to-transparent" />

          {/* Minimalist Title & Subtle Corner Controls */}
          <div className="absolute inset-x-0 bottom-0 flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-end sm:p-9 lg:p-11">
            <div>
              <h1 className="text-[clamp(1.85rem,4.2vw,3.5rem)] font-extrabold leading-[1.06] tracking-[-0.025em] text-white">
                {HERO_VIDEO_CONFIG.systemName}
              </h1>
              <p className="mt-2 text-sm font-medium text-white/85 sm:text-base">
                {HERO_VIDEO_CONFIG.shortTagline}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-white/95 px-4 py-2 text-xs font-semibold text-[#0C2A21] transition-colors duration-200 hover:bg-white sm:text-sm"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Xem video
              </button>

              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? "Tạm dừng clip nền" : "Phát clip nền"}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/30 bg-[#0C2A21]/55 text-white backdrop-blur-xs transition-colors duration-200 hover:bg-[#0C2A21]/80"
              >
                {isPlaying ? (
                  <Pause className="h-4 w-4" />
                ) : (
                  <Play className="h-4 w-4 fill-current" />
                )}
              </button>

              {hasNativeVideo && (
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={isMuted ? "Bật âm thanh" : "Tắt âm thanh"}
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/30 bg-[#0C2A21]/55 text-white backdrop-blur-xs transition-colors duration-200 hover:bg-[#0C2A21]/80"
                >
                  {isMuted ? (
                    <VolumeX className="h-4 w-4" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Full Video Modal with Sound & Controls */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#061813]/85 p-4 backdrop-blur-xs sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Xem đầy đủ video giới thiệu hệ thống lọc nước RAS"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="w-full max-w-5xl overflow-hidden rounded-2xl border border-white/15 bg-[#0C2A21] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
              <span className="text-sm font-semibold text-white">
                {HERO_VIDEO_CONFIG.systemName}
              </span>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Đóng video"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white transition-colors hover:bg-white/15"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="aspect-video w-full bg-black">
              {hasNativeVideo ? (
                <video
                  className="h-full w-full object-contain"
                  controls
                  autoPlay
                  poster={HERO_VIDEO_CONFIG.posterSrc}
                >
                  {HERO_VIDEO_CONFIG.webmSrc && (
                    <source src={HERO_VIDEO_CONFIG.webmSrc} type="video/webm" />
                  )}
                  {HERO_VIDEO_CONFIG.mp4Src && (
                    <source src={HERO_VIDEO_CONFIG.mp4Src} type="video/mp4" />
                  )}
                </video>
              ) : (
                <iframe
                  src={`https://www.youtube.com/embed/${HERO_VIDEO_CONFIG.youtubeId}?autoplay=1&rel=0`}
                  title={HERO_VIDEO_CONFIG.systemName}
                  className="h-full w-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
