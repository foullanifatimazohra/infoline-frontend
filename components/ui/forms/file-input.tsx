"use client";

import { Paperclip, X } from "lucide-react";

/**
 * File picker with our own localized text. The browser's native control prints
 * "Choose file" in the browser's language, not the page's, so the real input is
 * kept (keyboard, screen reader, drag and drop) but laid transparently over it.
 */
export default function FileInput({
  id,
  name,
  accept,
  file,
  onChange,
  invalid,
  describedBy,
  required,
  chooseLabel,
  removeLabel,
}: {
  id: string;
  name: string;
  accept: string;
  file: File | null;
  onChange: (file: File | null) => void;
  invalid: boolean;
  describedBy?: string;
  required?: boolean;
  chooseLabel: string;
  removeLabel: string;
}) {
  return (
    <div
      className={`relative flex h-11.5 items-center gap-3 rounded-md border bg-white ps-4 pe-1 text-[14px] leading-5 transition-[border-color,box-shadow] duration-200 focus-within:border-brandblue-400 focus-within:shadow-[0_0_0_3px_rgba(11,180,255,.14)] ${invalid ? "border-red-400" : "border-[#e0e0e0] hover:border-slate-300"}`}
    >
      <Paperclip aria-hidden className="size-4 shrink-0 text-brandblue-600" />
      <span id={`${id}-file`} className={`min-w-0 flex-1 truncate ${file ? "text-slate-800" : "text-slate-500"}`}>
        {file ? <bdi>{file.name}</bdi> : chooseLabel}
      </span>
      <input
        id={id}
        name={name}
        type="file"
        accept={accept}
        aria-invalid={invalid || undefined}
        aria-required={required || undefined}
        aria-describedby={[`${id}-file`, describedBy].filter(Boolean).join(" ")}
        className="absolute inset-0 size-full cursor-pointer opacity-0"
        // Cleared first, so choosing the same file again still counts as a change.
        onClick={(e) => {
          e.currentTarget.value = "";
        }}
        onChange={(e) => {
          const chosen = e.target.files?.[0];
          if (chosen) onChange(chosen);
        }}
      />
      {file && (
        <button
          type="button"
          aria-label={removeLabel}
          onClick={() => onChange(null)}
          className="relative flex size-9 shrink-0 cursor-pointer items-center justify-center rounded text-slate-500 hover:text-slate-800"
        >
          <X aria-hidden className="size-4" />
        </button>
      )}
    </div>
  );
}
