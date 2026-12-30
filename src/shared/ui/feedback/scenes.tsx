import type { ReactNode } from 'react';

/** Chart card that all scenes share. Decorative: the page text says the same in words. */
function SceneFrame({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 420 134"
      className="w-full max-w-md rounded-md border bg-surface"
      fill="none"
      strokeWidth={2}
      strokeLinejoin="round"
    >
      <path
        className="stroke-chart-grid"
        strokeWidth={1}
        d="M84 0v134M168 0v134M252 0v134M336 0v134M0 27h420M0 54h420M0 81h420M0 108h420"
      />
      {children}
    </svg>
  );
}

const line = 'animate-draw stroke-chart-team-a';

/** 404: the line climbs off the chart. */
function LeftTheChart() {
  return (
    <SceneFrame>
      <path className="animate-appear stroke-chart-scenario" d="M276 16v118" />
      <path
        className={line}
        pathLength={1}
        d="M0 68l21-4 18 8 21-13 18 8 21-12 21 10 21-7 21 12 18-7 20 10 21-12 21-9 18-18 16-18 9-20"
      />
    </SceneFrame>
  );
}

/** 500: the line drops to the floor. */
function Broken() {
  return (
    <SceneFrame>
      <path
        className={line}
        pathLength={1}
        d="M0 68l21-4 18 8 21-13 18 8 21-12 21 10 21-7 21 12 18-7 20 10 20-13 15 60h185"
      />
      <circle className="animate-appear fill-chart-wicket" cx="235" cy="119" r="6" />
    </SceneFrame>
  );
}

/** Offline: the line stops, and the rest is only a guess. */
function Disconnected() {
  return (
    <SceneFrame>
      <path
        className={line}
        pathLength={1}
        d="M0 68l21-4 18 8 21-13 18 8 21-12 21 10 21-7 21 12 18-7 20 10"
      />
      <path
        className="animate-appear stroke-fg-faint"
        strokeDasharray="3 7"
        d="M217 67l21 8 18-12 21 8 20-10 20 9 20-8 20 10 21-7 21 4 21-5"
      />
    </SceneFrame>
  );
}

export const scenes = { 'not-found': LeftTheChart, broken: Broken, offline: Disconnected };
