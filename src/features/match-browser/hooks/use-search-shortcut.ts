import { useEffect } from 'react';

function isTyping(target: EventTarget | null) {
  return target instanceof HTMLElement && Boolean(target.closest('input, textarea, select'));
}

/** Opens the search with Ctrl+K or ⌘K, and with / outside of text fields. */
export function useSearchShortcut(onOpen: () => void) {
  useEffect(() => {
    const listen = (event: KeyboardEvent) => {
      const hasModifier = event.ctrlKey || event.metaKey;
      const isCommand = hasModifier && event.key.toLowerCase() === 'k';
      const isSlash = !hasModifier && event.key === '/' && !isTyping(event.target);
      if (!isCommand && !isSlash) return;
      event.preventDefault();
      onOpen();
    };
    window.addEventListener('keydown', listen);
    return () => {
      window.removeEventListener('keydown', listen);
    };
  }, [onOpen]);
}
