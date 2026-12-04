import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router';

/** Links to a homepage section: a plain in-page anchor on "/", a route link elsewhere. */
export function SectionLink({
  section,
  children,
  className,
  onClick,
}: {
  section: string;
  children: ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  const { pathname } = useLocation();
  return pathname === '/' ? (
    <a href={`#${section}`} className={className} onClick={onClick}>
      {children}
    </a>
  ) : (
    <Link to={`/#${section}`} className={className} onClick={onClick}>
      {children}
    </Link>
  );
}
