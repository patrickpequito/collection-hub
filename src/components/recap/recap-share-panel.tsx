"use client";

import { useEffect, useRef, useState } from "react";
import { RECAP_GOLD } from "@/components/recap/recap-chapters";
import { SHARE_FORMATS, SHARE_SET_PAGES, type ShareFormat, type SharePayload, type ShareVariant } from "@/lib/recap/share-payload";

type Image = { url: string; blob: Blob };

const FORMAT_OPTIONS: { id: ShareFormat; title: string; note: string; icon: [number, number] }[] = [
  { id: "story", title: "Story · 9:16", note: "Instagram, Facebook and WhatsApp stories", icon: [9, 16] },
  { id: "post", title: "Post · 4:5", note: "Instagram and Facebook posts and carousels", icon: [12, 15] },
];
const VARIANT_OPTIONS: { id: ShareVariant; title: string; note: string }[] = [
  { id: "single", title: "One image", note: "Your year on a single card" },
  { id: "set", title: "Set of 4", note: "One image per chapter" },
];

const FRAME =
  "relative border before:pointer-events-none before:absolute before:-top-px before:-left-px before:size-2.5 before:border-t-2 before:border-l-2 before:content-[''] after:pointer-events-none after:absolute after:-right-px after:-bottom-px after:size-2.5 after:border-r-2 after:border-b-2 after:content-['']";
const frameColors = (on: boolean) =>
  on
    ? "border-[#e3c15a]/55 bg-[#e3c15a]/[0.08] before:border-[#e3c15a] after:border-[#e3c15a]"
    : "border-white/[0.12] bg-white/[0.025] before:border-white/70 after:border-white/70";

function OptionIcon({ variant, size }: { variant?: ShareVariant; size?: [number, number] }) {
  if (variant === "set") {
    return (
      <span className="inline-flex gap-0.5" aria-hidden>
        {Array.from({ length: 4 }, (_, i) => (
          <span key={i} className="h-[15px] w-1 border-[1.5px] border-current" />
        ))}
      </span>
    );
  }
  const [w, h] = size ?? [12, 15];
  return <span aria-hidden className="inline-block border-[1.5px] border-current" style={{ width: w, height: h }} />;
}

function Option({ on, title, note, icon, onClick }: { on: boolean; title: string; note: string; icon: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`${FRAME} ${frameColors(on)} flex flex-col gap-1 px-4 py-3.5 text-left transition hover:border-[#e3c15a]/45`}
    >
      <span
        className="flex items-center gap-2 font-display text-[17px] font-semibold uppercase tracking-[0.08em]"
        style={{ color: on ? RECAP_GOLD : "#e9e7e2" }}
      >
        {icon}
        {title}
      </span>
      <span className="text-[12.5px] text-ash">{note}</span>
    </button>
  );
}

/**
 * Share dialog (desktop) / bottom sheet (mobile): pick story or post, one image or the set of
 * four, preview them, then share (system share sheet, phones) or download the JPEGs.
 */
export function RecapSharePanel({ year, payload, onClose }: { year: number; payload: SharePayload; onClose: () => void }) {
  const [format, setFormat] = useState<ShareFormat>("story");
  const [variant, setVariant] = useState<ShareVariant>("set");
  const [images, setImages] = useState<Record<string, Image[]>>({});
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const key = `${format}-${variant}`;
  const current = images[key];
  const count = variant === "set" ? SHARE_SET_PAGES : 1;

  // Esc closes; the page behind does not scroll while the panel is open.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  // Render the chosen images once per format/variant (kept while the panel stays open).
  useEffect(() => {
    if (images[key]) return;
    let cancelled = false;
    Promise.all(
      Array.from({ length: count }, async (_, page) => {
        const res = await fetch(`/api/recap/share?format=${format}&variant=${variant}&page=${page}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error(`Image ${page + 1} failed (${res.status})`);
        const blob = await res.blob();
        return { url: URL.createObjectURL(blob), blob };
      }),
    )
      .then((list) => {
        if (!cancelled) setImages((prev) => ({ ...prev, [key]: list }));
      })
      .catch((reason: unknown) => {
        if (!cancelled) setError(reason instanceof Error ? reason.message : "Couldn't make the images");
      });
    return () => {
      cancelled = true;
    };
  }, [count, format, images, key, payload, variant]);

  // Free the object URLs when the panel closes.
  const imagesRef = useRef(images);
  useEffect(() => {
    imagesRef.current = images;
  }, [images]);
  useEffect(
    () => () => {
      for (const list of Object.values(imagesRef.current)) for (const image of list) URL.revokeObjectURL(image.url);
    },
    [],
  );

  const fileName = (page: number) => `collection-hub-${year}-recap-${format}${variant === "set" ? `-${page + 1}` : ""}.jpg`;
  const files = () => (current ?? []).map((image, page) => new File([image.blob], fileName(page), { type: "image/jpeg" }));

  const download = () => {
    (current ?? []).forEach((image, page) => {
      const link = document.createElement("a");
      link.href = image.url;
      link.download = fileName(page);
      document.body.appendChild(link);
      link.click();
      link.remove();
    });
  };

  const share = async () => {
    const list = files();
    if (!list.length) return;
    try {
      if (navigator.canShare?.({ files: list })) {
        await navigator.share({ files: list, title: `My ${year} in Destiny`, text: "Make yours at d2collector.site/recap" });
        return;
      }
    } catch (reason) {
      if (reason instanceof DOMException && reason.name === "AbortError") return;
    }
    // No system share sheet with files (most desktops): save them instead.
    download();
    setNotice(count > 1 ? "Images saved. Upload them to your story or post." : "Image saved. Upload it to your story or post.");
  };

  const { width, height } = SHARE_FORMATS[format];
  const ready = Boolean(current);
  const plural = count > 1 ? `${count} images` : "image";

  const options = (
    <>
      <div>
        <div className="ui-label mb-2.5 text-[11px]!">Format</div>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {FORMAT_OPTIONS.map((option) => (
            <Option
              key={option.id}
              on={format === option.id}
              title={option.title}
              note={option.note}
              icon={<OptionIcon size={option.icon} />}
              onClick={() => setFormat(option.id)}
            />
          ))}
        </div>
      </div>
      <div className="mt-[18px] sm:mt-[22px]">
        <div className="ui-label mb-2.5 text-[11px]!">Images</div>
        <div className="grid grid-cols-2 gap-2.5">
          {VARIANT_OPTIONS.map((option) => (
            <Option
              key={option.id}
              on={variant === option.id}
              title={option.title}
              note={option.note}
              icon={<OptionIcon variant={option.id} />}
              onClick={() => setVariant(option.id)}
            />
          ))}
        </div>
      </div>
    </>
  );

  const actions = (
    <div className="grid gap-2.5">
      <button
        type="button"
        onClick={share}
        disabled={!ready}
        className="inline-flex min-h-[44px] items-center justify-center px-5 font-display text-sm uppercase tracking-[0.16em] text-void transition hover:brightness-110 disabled:opacity-50"
        style={{ background: RECAP_GOLD }}
      >
        {`Share ${plural} →`}
      </button>
      <button
        type="button"
        onClick={download}
        disabled={!ready}
        className="inline-flex min-h-[44px] items-center justify-center border border-white/35 px-5 font-display text-sm uppercase tracking-[0.16em] transition hover:border-bone disabled:opacity-50"
      >
        {`Download ${plural}`}
      </button>
      {notice ? <p className="text-center text-xs text-ash">{notice}</p> : null}
    </div>
  );

  const preview = (
    <div className="min-w-0">
      <div className="mb-2.5 flex justify-between">
        <span className="ui-label text-[11px]!">Preview</span>
        <span className="ui-label text-[11px]!">{`${width} × ${height} · ${plural}`}</span>
      </div>
      {error ? (
        <p className="border border-white/[0.12] p-6 text-center text-sm text-ash">{error}</p>
      ) : (
        <div className="-mr-4 flex gap-2.5 overflow-x-auto pr-4 sm:mr-0 sm:overflow-visible sm:pr-0">
          {Array.from({ length: count }, (_, page) => {
            const image = current?.[page];
            return (
              <div
                key={`${key}-${page}`}
                className={`shrink-0 border border-white/[0.18] bg-white/[0.04] ${count > 1 ? "w-[150px] sm:w-[calc((100%-30px)/4)]" : "w-[180px] sm:w-[200px]"} ${image ? "" : "animate-pulse"}`}
                style={{ aspectRatio: `${width} / ${height}` }}
              >
                {image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={image.url} alt={`Share image ${page + 1}`} className="block size-full" />
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={`Share your ${year}`}>
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-[rgb(5_6_8/0.78)] backdrop-blur-[2px]" />
      <div
        className={`${FRAME} border-white/[0.12] before:border-white/70 after:border-white/70 relative flex max-h-[92dvh] w-full flex-col overflow-y-auto bg-[#101318] px-4 pt-3.5 pb-0 shadow-[0_30px_80px_rgba(0,0,0,0.6)] max-sm:border-x-0 max-sm:border-b-0 max-sm:border-t-[#e3c15a]/50 sm:max-w-[920px] sm:px-[34px] sm:pt-[30px] sm:pb-8`}
      >
        <div aria-hidden className="mx-auto mb-3.5 h-1 w-10 bg-white/25 sm:hidden" />
        <div className="flex items-center gap-2.5 sm:gap-3.5">
          <span className="size-2.5 rotate-45 border-[1.5px] sm:size-3" style={{ borderColor: RECAP_GOLD }} />
          <h2 className="font-display text-[22px] font-semibold uppercase tracking-[0.07em] sm:text-[30px]">{`Share your ${year}`}</h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="ml-auto flex size-10 items-center justify-center border border-white/20 text-xl text-ash transition hover:text-bone"
          >
            ×
          </button>
        </div>
        {/* Desktop: options and buttons on the left, preview on the right. */}
        <div className="mt-[26px] hidden grid-cols-[330px_minmax(0,1fr)] items-start gap-8 sm:grid">
          <div>
            {options}
            <div className="mt-7">{actions}</div>
          </div>
          {preview}
        </div>
        {/* Mobile: options, preview, then the buttons kept at the bottom. */}
        <div className="mt-[18px] sm:hidden">
          {options}
          <div className="mt-5">{preview}</div>
          <div className="sticky bottom-0 -mx-4 mt-5 bg-[linear-gradient(0deg,#101318_70%,rgba(16,19,24,0))] px-4 pt-3 pb-[max(22px,env(safe-area-inset-bottom))]">
            {actions}
          </div>
        </div>
      </div>
    </div>
  );
}
