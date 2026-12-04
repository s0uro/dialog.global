import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router';

/** Links to a homepage section: a plain in-page anchor on "/", a route link elsewhere. */
export function SectionLink({
  section,
  children,
  className,
  onClick,
  current,
}: {
  section: string;
  children: ReactNode;
  className?: string;
  current?: boolean;
  onClick?: () => void;
}) {
  const { pathname } = useLocation();
  return pathname === '/' ? (
    <a
      aria-current={current ? 'location' : undefined}
      href={`#${section}`}
      className={className}
      onClick={onClick}
    >
      {children}
    </a>
  ) : (
    <Link to={`/#${section}`} className={className} onClick={onClick}>
      {children}
    </Link>
  );
}
