import { flushSync } from 'react-dom';

type ViewTransitionDoc = Document & {
  startViewTransition?: (updateCallback: () => void) => {
    ready: Promise<void>;
    finished: Promise<void>;
  };
};

/**
 * Triggers a smooth circular reveal theme transition (View Transitions API)
 * anchored to the clicked toggle button. Automatically respects
 * `prefers-reduced-motion: reduce` and falls back cleanly on older browsers.
 */
export function animateThemeToggle(
  applyToggle: () => void,
  event?: React.MouseEvent<HTMLElement>
) {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const doc = document as ViewTransitionDoc;
  if (prefersReduced || !doc.startViewTransition) {
    applyToggle();
    return;
  }

  let x = window.innerWidth / 2;
  let y = window.innerHeight / 2;
  if (event?.currentTarget) {
    const rect = event.currentTarget.getBoundingClientRect();
    x = rect.left + rect.width / 2;
    y = rect.top + rect.height / 2;
  }

  const maxRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  const transition = doc.startViewTransition(() => {
    flushSync(() => {
      applyToggle();
    });
  });

  transition.ready
    .then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${maxRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 460,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          pseudoElement: '::view-transition-new(root)',
        }
      );
    })
    .catch(() => {
      // Ignore interrupted transitions
    });
}
