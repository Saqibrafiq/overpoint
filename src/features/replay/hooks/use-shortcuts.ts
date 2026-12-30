import { useEffect, useEffectEvent } from 'react';

interface Shortcuts {
  toggle: () => void;
  moveBall: (direction: 1 | -1) => void;
  moveOver: (direction: 1 | -1) => void;
}

/** These use the arrow keys or the space bar themselves. */
const usesArrows =
  'input, textarea, select, [contenteditable], [role=slider], [role=tab], [role=radio], [role=combobox], [role=menu], [role=dialog]';
const usesSpace = `${usesArrows}, button, a, summary`;

/** Whether the browser or the focused element has no use for this key. */
function isFree(event: KeyboardEvent) {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return false;
  const isSpace = event.key === ' ';
  if (isSpace && event.shiftKey) return false;
  const reserved = isSpace ? usesSpace : usesArrows;
  return !(event.target instanceof Element && event.target.closest(reserved));
}

/** Space plays and pauses, the arrows move by a ball, and with Shift by an over. */
export function useShortcuts({ toggle, moveBall, moveOver }: Shortcuts) {
  const handle = useEffectEvent((event: KeyboardEvent) => {
    const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key] as 1 | -1 | undefined;
    if ((event.key !== ' ' && !direction) || !isFree(event)) return;
    event.preventDefault();
    if (!direction) toggle();
    else if (event.shiftKey) moveOver(direction);
    else moveBall(direction);
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      handle(event);
    };
    document.addEventListener('keydown', listener);
    return () => {
      document.removeEventListener('keydown', listener);
    };
  }, []);
}
