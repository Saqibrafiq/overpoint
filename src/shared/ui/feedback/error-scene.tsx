'use client';

import { type ComponentProps, type ReactNode, useEffect, useRef } from 'react';
import { Badge } from '../badge';
import { scenes } from './scenes';

const tones = { 'not-found': 'neutral', broken: 'danger', offline: 'team-b' } satisfies Record<
  keyof typeof scenes,
  ComponentProps<typeof Badge>['tone']
>;

interface ErrorSceneProps {
  scene: keyof typeof scenes;
  badge: string;
  title: string;
  description: string;
  actions: ReactNode;
  reference?: ReactNode;
  /** Further content below the message, at full page width. */
  children?: ReactNode;
}

/** Full-page error. Uses no providers, so it also works when the main layout has failed. */
export function ErrorScene({ scene, badge, title, ...props }: ErrorSceneProps) {
  const Scene = scenes[scene];
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus();
  }, []);

  return (
    <main className="flex w-full flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-4 px-4 py-12 text-center md:py-20">
        <Scene />
        <Badge tone={tones[scene]}>{badge}</Badge>
        <h1 ref={heading} tabIndex={-1} className="text-h1 text-balance focus-ring">
          {title}
        </h1>
        <p className="max-w-md text-lg text-balance text-fg-muted">{props.description}</p>
        <div className="flex w-full flex-col justify-center gap-3 pt-2 sm:flex-row">
          {props.actions}
        </div>
        {props.reference && <div className="pt-8">{props.reference}</div>}
      </div>
      {props.children}
    </main>
  );
}
