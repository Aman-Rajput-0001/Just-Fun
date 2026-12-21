"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import InterestForm from "@/components/InterestForm";

// One shared enquiry entry point for every customer route.
export default function EnquireNow() {
  const dialog = useRef(null);
  const pathname = usePathname();

  useEffect(() => {
    dialog.current?.close();
  }, [pathname]);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-controls="customer-enquiry"
        onClick={() => dialog.current?.showModal()}
        className={`${pathname === "/" ? "hidden md:block" : ""} fixed right-0 top-1/2 z-40 -translate-y-1/2 rounded-l-xl bg-navy px-3 py-5 text-xs font-bold tracking-wide text-white shadow-lg transition-colors hover:bg-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand`}
        style={{ writingMode: "vertical-rl", minHeight: 132 }}
      >
        Enquire Now
      </button>
      <dialog
        ref={dialog}
        id="customer-enquiry"
        aria-labelledby="customer-enquiry-title"
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-3xl border border-line bg-white p-4 text-ink shadow-2xl backdrop:bg-black/60 md:p-6"
        onClick={(event) => {
          if (event.target !== event.currentTarget) return;
          const bounds = event.currentTarget.getBoundingClientRect();
          if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.current?.close();
        }}
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id="customer-enquiry-title" className="text-lg font-extrabold">Enquire Now</h2>
          <button type="button" aria-label="Close enquiry" onClick={() => dialog.current?.close()} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-fill text-xl">×</button>
        </div>
        <InterestForm type="OTHER" title="Property assistance" source="floating_enquiry" />
      </dialog>
    </>
  );
}
