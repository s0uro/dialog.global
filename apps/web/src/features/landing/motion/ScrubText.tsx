import type { CSSProperties, ElementType } from 'react';
import { cn } from '../../../lib/cn.ts';
import { useScrollProgress } from './useScrollProgress.ts';

interface ScrubTextProps {
  text: string;
  as?: ElementType;
  id?: string;
  className?: string;
}

/**
 * A statement whose words light up one after another as it scrolls through the viewport.
 * The text stays ordinary, selectable text in one element; only each word's opacity changes,
 * and with reduced motion every word is fully visible.
 */
export function ScrubText({ text, as: Tag = 'p', id, className }: ScrubTextProps) {
  const ref = useScrollProgress<HTMLElement>({ start: 0.9, end: 0.35 });
  const words = text.split(' ');
  return (
    <Tag ref={ref} id={id} className={cn(className)}>
      {words.map((word, index) => (
        <span
          key={index}
          className="scroll-word"
          style={{ '--i': (index / words.length).toFixed(3) } as CSSProperties}
        >
          {word}
          {index < words.length - 1 ? ' ' : ''}
        </span>
      ))}
    </Tag>
  );
}
