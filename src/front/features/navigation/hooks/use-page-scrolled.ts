import { useSyncExternalStore } from 'react';

function onPageScroll(update: () => void) {
  window.addEventListener('scroll', update, { passive: true });
  return () => window.removeEventListener('scroll', update);
}

export function usePageScrolled() {
  return useSyncExternalStore(onPageScroll, () => window.scrollY > 0, () => false);
}
