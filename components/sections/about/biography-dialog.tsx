"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { AboutBioBlock } from "@/lib/about-page";

/**
 * "View biography" for one Leadership member: a button styled as a text link,
 * whose hit area covers the whole (relative) card, and a native modal dialog.
 * The dialog is mounted only while open. Its layout, scroll lock and cursor
 * rules live in globals.css (.bio-dialog).
 */
export default function BiographyDialog({
  name,
  role,
  bio,
  portrait,
  labels,
}: {
  name: string;
  role: string | null;
  bio: AboutBioBlock[];
  portrait: ReactNode;
  labels: { trigger: string; triggerFor: string; close: string; biography: string };
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const pressedOutside = useRef(false);
  const id = useId();

  useEffect(() => {
    if (!open || !dialog.current || dialog.current.open) return;
    dialog.current.showModal();
    close.current?.focus();
  }, [open]);

  // The backdrop belongs to the dialog element, so compare the pointer with its box.
  const outside = (e: React.MouseEvent<HTMLDialogElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    return (
      e.target === e.currentTarget &&
      (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
    );
  };

  return (
    <>
      <button
        ref={trigger}
        type="button"
        data-bio-trigger
        aria-haspopup="dialog"
        aria-label={labels.triggerFor}
        onClick={() => setOpen(true)}
        className="mt-2 min-h-11 cursor-pointer text-[13px] font-bold text-brandblue-600 underline underline-offset-4 outline-none after:absolute after:inset-0 after:rounded-2xl hover:text-brandblue-800 hover:decoration-2"
      >
        {labels.trigger}
      </button>
      {open && (
        <dialog
          ref={dialog}
          className="bio-dialog"
          aria-labelledby={`${id}-name`}
          aria-describedby={role ? `${id}-role` : undefined}
          onClose={() => {
            setOpen(false);
            trigger.current?.focus({ preventScroll: true });
          }}
          onPointerDown={(e) => {
            pressedOutside.current = outside(e);
          }}
          onClick={(e) => {
            if (pressedOutside.current && outside(e)) e.currentTarget.close();
          }}
          // A native modal lets Tab leave for the browser chrome; keep it between the two stops.
          onKeyDown={(e) => {
            if (e.key !== "Tab") return;
            e.preventDefault();
            (document.activeElement === close.current ? body : close).current?.focus();
          }}
        >
          <button
            ref={close}
            type="button"
            className="bio-close"
            aria-label={labels.close}
            onClick={() => dialog.current?.close()}
          >
            <X aria-hidden size={20} />
          </button>
          <div className="bio-head">
            <div aria-hidden className="bio-portrait">
              {portrait}
            </div>
            <div className="min-w-0">
              <h3 id={`${id}-name`} className="bio-name">
                {name}
              </h3>
              {role && (
                <p id={`${id}-role`} className="bio-role">
                  {role}
                </p>
              )}
            </div>
          </div>
          <div ref={body} className="bio-body" role="region" aria-label={labels.biography} tabIndex={0}>
            {bio.map((block, i) =>
              block.type === "paragraph" ? (
                <p key={i}>{block.text}</p>
              ) : (
                <ul key={i}>
                  {block.items.map((item, j) => (
                    <li key={j}>{item}</li>
                  ))}
                </ul>
              ),
            )}
          </div>
        </dialog>
      )}
    </>
  );
}
