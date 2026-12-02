import { useLayoutEffect, useRef, type ReactNode } from 'react';

interface Props {
  className: string;
  role?: string;
  children: ReactNode;
}

/**
 * A short-lived notice shown in the browser's top layer (a manual popover), so it stays visible above
 * an open full-screen dialog such as workout mode. Browsers without popovers show it as a fixed element.
 */
export function TopLayer({ className, role, children }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current as (HTMLDivElement & { showPopover?: () => void }) | null;
    try {
      el?.showPopover?.();
    } catch {
      // Already shown, or popovers unsupported: the fixed position still applies.
    }
  }, []);
  return (
    <div ref={ref} className={`layer ${className}`} role={role} aria-live="polite" {...({ popover: 'manual' } as Record<string, string>)}>
      {children}
    </div>
  );
}
