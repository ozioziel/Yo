import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { film, type FrameSub } from './film';

export type Enter = 'none' | 'self' | 'wipe' | 'iris' | 'zoom' | 'glitch' | 'shutter' | 'crt' | 'pull' | 'ink' | 'tide';

interface Props {
  id: string;
  /** length in screens (entry + main + exit + covered) */
  len: number;
  enter: Enter;
  /** stage colour while it is entering */
  tone?: 'dark' | 'paper' | 'yellow' | 'blue' | 'clear';
  label: string;
  className?: string;
  /** called on every animation frame while the scene is on screen (see useFrame) */
  onFrame?: FrameSub;
  children: ReactNode;
}

/** One full-screen scene of the home film (see film.ts). */
export default function Scene({ id, len, enter, tone = 'dark', label, className, onFrame, children }: Props) {
  const ref = useRef<HTMLElement>(null);
  const subs = useRef(new Set<FrameSub>()).current;
  useEffect(() => {
    if (!onFrame) return;
    subs.add(onFrame);
    return () => {
      subs.delete(onFrame);
    };
  }, [onFrame, subs]);
  useEffect(() => film.add(ref.current!, len, subs), [len, subs]);
  return (
    <section
        ref={ref}
        id={id}
        className={`sc sc-${id}${className ? ` ${className}` : ''}`}
        data-enter={enter}
        data-tone={tone}
        aria-label={label}
        style={{ '--len': len } as CSSProperties}
      >
      <div className="sc-stage">{children}</div>
    </section>
  );
}

/** Stable frame callback for <Scene onFrame>; always calls the latest cb. */
export function useFrame(cb: FrameSub): FrameSub {
  const ref = useRef(cb);
  ref.current = cb;
  return useRef<FrameSub>(f => ref.current(f)).current;
}
