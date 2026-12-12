import type { ReactNode } from "react";

export function OptionalLabel({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <span className="ml-1 font-normal text-[#85877f] dark:text-[#96a094]">(facultatif)</span>
    </>
  );
}

export function RequiredLabel({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <span className="ml-1 text-red-600" aria-hidden="true">*</span>
    </>
  );
}

export function StickyFormActions({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`sticky bottom-0 z-20 mt-4 flex flex-wrap items-center gap-2 border-t border-[#e8e5de] bg-[#fbfaf7]/95 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-8px_20px_rgba(30,40,32,0.08)] backdrop-blur dark:border-[#2b342c] dark:bg-[#171d18]/95 ${className}`}>
      {children}
    </div>
  );
}
