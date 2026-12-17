"use client";

import { CameraIcon, CheckIcon } from "@/components/ui/icons";

/** Presentational thumbnail: photo or a dashed camera placeholder. */
export function PhotoThumb({
  photo,
  size,
  radius,
  doneBadge = false,
  progressBadge,
}: {
  photo: string | null;
  size: number;
  radius: number;
  doneBadge?: boolean;
  /** Partial-day counter like "1/2", shown instead of the done tick. */
  progressBadge?: string;
}) {
  const large = size >= 70;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photo}
          alt=""
          className="h-full w-full object-cover"
          style={{ borderRadius: radius }}
        />
      ) : (
        <div
          className="flex h-full w-full flex-col items-center justify-center gap-0.5 border-[1.5px] border-dashed bg-fill-2 text-eyebrow"
          style={{ borderRadius: radius, borderColor: "#cfccc3" }}
        >
          <CameraIcon size={large ? 22 : 21} />
          {large ? <span className="fs-10 font-bold text-eyebrow">Foto</span> : null}
        </div>
      )}
      {doneBadge ? (
        <span
          className="absolute -bottom-1 -right-1 flex h-[18px] w-[18px] items-center justify-center rounded-full border-2 border-app text-white"
          style={{ background: "var(--accent)" }}
        >
          <CheckIcon size={9} />
        </span>
      ) : progressBadge ? (
        <span
          className="absolute -bottom-1 -right-1.5 flex h-[18px] items-center rounded-full border-2 border-app px-1 font-mono fs-9 font-bold leading-none"
          style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
        >
          {progressBadge}
        </span>
      ) : null}
    </div>
  );
}
