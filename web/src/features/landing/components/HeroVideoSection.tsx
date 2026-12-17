"use client";

/**
 * [UI Component] Khối Hero & trình phát video 3D trên Landing Page
 * Mục đích: Trình chiếu video mô phỏng hệ thống RAS 3D với điều khiển phát/tạm dừng, phụ đề theo cảnh và chế độ xem phóng to.
 */


import { useEffect, useRef, useState } from "react";
import { Expand, ExternalLink, Pause, Play, X } from "lucide-react";
import { HERO_VIDEO_CONFIG as film } from "@/data/landingData";

function useSceneCaption(active: boolean) {
  const captions = useRef<HTMLTrackElement>(null);
  const [caption, setCaption] = useState("");

  useEffect(() => {
    const track = captions.current?.track;
    if (!active || !track) return;
    track.mode = "hidden";
    const update = () => {
      const cue = track.activeCues?.[0] as VTTCue | undefined;
      setCaption(cue?.text ?? "");
    };
    update();
    track.addEventListener("cuechange", update);
    return () => track.removeEventListener("cuechange", update);
  }, [active]);

  return { captions, caption };
}

export default function HeroVideoSection() {
  const preview = useRef<HTMLVideoElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [inView, setInView] = useState(false);
  const [previewEnabled, setPreviewEnabled] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [previewFailed, setPreviewFailed] = useState(false);
  const [filmFailed, setFilmFailed] = useState(false);
  const { captions, caption } = useSceneCaption(open);
  const scene = useSceneCaption(true);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setPreviewEnabled(!preference.matches);
    updatePreference();
    preference.addEventListener("change", updatePreference);

    const bounds = frame.getBoundingClientRect();
    let intersects = bounds.bottom > 0 && bounds.top < window.innerHeight;
    const updateVisibility = () => setInView(intersects && !document.hidden);
    updateVisibility();
    const observer = new IntersectionObserver(([entry]) => {
      intersects = entry.isIntersecting;
      updateVisibility();
    });
    observer.observe(frame);
    document.addEventListener("visibilitychange", updateVisibility);
    return () => {
      observer.disconnect();
      preference.removeEventListener("change", updatePreference);
      document.removeEventListener("visibilitychange", updateVisibility);
    };
  }, []);

  useEffect(() => {
    const video = preview.current;
    if (!video) return;
    if (previewEnabled && inView && !open && !previewFailed) {
      void video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [inView, open, previewEnabled, previewFailed]);

  const togglePreview = () => {
    const video = preview.current;
    if (!video) return;
    if (video.paused) {
      setPreviewEnabled(true);
      void video.play().catch(() => {});
    } else {
      setPreviewEnabled(false);
      video.pause();
    }
  };

  return (
    <section
      aria-labelledby="ras-film-heading"
      className="pb-10 sm:pb-12"
    >
      <div className="relative overflow-hidden rounded-b-2xl bg-aqua-950 shadow-[0_24px_60px_-28px_rgba(13,48,54,0.4)]">
        <div
          id="ras-video-frame"
          ref={frameRef}
          className="relative h-[clamp(22rem,78vw,30rem)] overflow-hidden sm:h-auto sm:min-h-96 sm:aspect-[1.95] lg:aspect-[2.17]"
        >
          {/* Crop the baked-in titles and display the same cues below the fixed navbar. */}
          <video
            ref={preview}
            src={film.mp4Src}
            poster={film.posterSrc}
            preload="metadata"
            autoPlay={previewEnabled && inView && !open && !previewFailed}
            muted
            loop
            playsInline
            aria-hidden="true"
            onPlaying={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onError={() => setPreviewFailed(true)}
            className="absolute inset-x-0 bottom-0 h-[135%] w-full object-cover object-bottom"
          >
            <track
              ref={scene.captions}
              kind="metadata"
              src="/videos/ras-intro.vi.vtt"
              srcLang="vi"
              default
            />
          </video>
          <div className="pointer-events-none absolute inset-x-0 top-0 bg-linear-to-b from-aqua-950/85 via-aqua-950/55 to-transparent px-4 pt-20 pb-10 text-white sm:px-8 lg:px-11">
            <div className="max-w-4xl whitespace-pre-line pr-12 text-sm leading-relaxed first-line:text-xl first-line:font-bold sm:text-lg sm:first-line:text-3xl">
              {scene.caption}
            </div>
          </div>
          {!previewFailed && (
            <button
              type="button"
              onClick={togglePreview}
              aria-label={playing ? "Tạm dừng video nền" : "Phát video nền"}
              className="absolute right-3 top-20 grid size-11 cursor-pointer place-items-center rounded-full border border-white/40 bg-aqua-950/80 text-white hover:bg-aqua-950 focus-visible:outline-2 focus-visible:outline-white sm:right-5"
            >
              {playing ? <Pause size={17} /> : <Play size={17} />}
            </button>
          )}
        </div>

        <div className="pointer-events-none flex flex-col gap-5 p-5 text-white sm:absolute sm:inset-x-0 sm:bottom-0 sm:flex-row sm:items-end sm:justify-between sm:bg-gradient-to-t sm:from-aqua-950/85 sm:via-aqua-950/45 sm:to-transparent sm:px-8 sm:pb-8 sm:pt-20 lg:px-11 lg:pb-10">
          <div>
            <h1
              id="ras-film-heading"
              className="text-[clamp(1.85rem,4.2vw,3.5rem)] font-extrabold leading-[1.06] tracking-[-0.025em]"
            >
              {film.systemName}
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/90 sm:text-base">
              {film.shortTagline}
            </p>
          </div>
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => {
              dialog.current?.showModal();
              setFilmFailed(false);
              setOpen(true);
            }}
            className="pointer-events-auto inline-flex min-h-12 w-fit shrink-0 cursor-pointer items-center gap-3 rounded-full bg-aqua-300 px-5 text-sm font-bold text-aqua-800 hover:bg-aqua-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            <Expand size={16} aria-hidden="true" />
            Xem mở rộng
          </button>
        </div>
      </div>

      <dialog
        ref={dialog}
        aria-labelledby="ras-film-title"
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
        className="fixed inset-0 m-auto max-h-[92dvh] w-[min(64rem,calc(100%-2rem))] max-w-none overflow-y-auto rounded-2xl bg-aqua-950 text-white shadow-2xl backdrop:bg-aqua-950/85"
      >
        <div>
          <div className="flex items-center justify-between gap-3 px-4 py-2 sm:px-6">
            <h2 id="ras-film-title" className="font-semibold">
              {film.systemName}
            </h2>
            <button
              type="button"
              aria-label="Đóng phim"
              onClick={() => dialog.current?.close()}
              className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
            >
              <X size={20} />
            </button>
          </div>

          {open && (
            <video
              src={film.mp4Src}
              poster={film.posterSrc}
              autoPlay
              controls
              playsInline
              aria-label="Phim 3D về một vòng lọc nước RAS"
              aria-describedby="ras-film-description"
              onError={() => setFilmFailed(true)}
              className="aspect-video max-h-[68dvh] w-full bg-black"
            >
              <track
                ref={captions}
                kind="metadata"
                src="/videos/ras-intro.vi.vtt"
                srcLang="vi"
                label="Nội dung từng cảnh"
                default
              />
            </video>
          )}
          {open && caption && (
            <p className="whitespace-pre-line border-b border-white/15 px-4 py-3 text-sm leading-relaxed text-white/90 first-line:font-bold sm:hidden">
              {caption}
            </p>
          )}
          {filmFailed && (
            <p role="status" className="px-5 pt-3 text-sm">
              Trình duyệt chưa phát được phim.{" "}
              <a className="underline" href={film.mp4Src}>
                Mở tệp MP4
              </a>
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 text-xs leading-relaxed sm:px-6 sm:text-sm">
            <details className="max-w-xl">
              <summary className="cursor-pointer py-2 font-semibold">Nội dung phim</summary>
              <p id="ras-film-description" className="pb-2 text-white/85">
                Nước từ đáy bể đưa chất thải đến trống lọc. Lưới giữ cặn rắn để dàn phun rửa trôi ra đường xả.
                Trong bể lọc sinh học, vi khuẩn bám trên giá thể chuyển amoni thành nitrit rồi nitrat. Nước
                qua tháp tách CO₂, buồng UV và côn hòa tan oxy trước khi đường ống chia nước về hai bể nuôi.
              </p>
            </details>
            <div className="flex flex-wrap items-center gap-x-4">
              <span className="text-white/75">Tư liệu YouTube</span>
              {film.references.map((ref) => (
                <a
                  key={ref.url}
                  href={ref.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center gap-1 underline decoration-white/45 underline-offset-4 hover:decoration-white"
                >
                  {ref.name}
                  <ExternalLink size={12} aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </dialog>
    </section>
  );
}
