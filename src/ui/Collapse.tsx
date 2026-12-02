import type { ReactNode } from 'react';

interface Props {
  open: boolean;
  id?: string;
  className?: string;
  children: ReactNode;
}

/**
 * Push-down drawer: the content stays mounted and its height animates open, pushing what is
 * below it down (and back up when it closes). Closed content is inert, so it can't be focused.
 */
export function Collapse({ open, id, className, children }: Props) {
  return (
    <div className={`collapse${className ? ` ${className}` : ''}`} data-open={open || undefined} id={id} {...(open ? {} : { inert: '' })}>
      <div className="collapse-inner">{children}</div>
    </div>
  );
}
