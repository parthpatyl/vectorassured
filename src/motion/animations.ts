// Motion choreography helpers using anime.js while honoring prefers-reduced-motion accessibility settings.
import { animate, createTimeline, stagger, svg } from 'animejs';

export function shouldReduceMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function settleImmediately(targets: string | HTMLElement | NodeListOf<Element>): void {
  const elements: Element[] =
    typeof targets === 'string'
      ? Array.from(document.querySelectorAll(targets))
      : targets instanceof Element
        ? [targets]
        : Array.from(targets);

  elements.forEach((el) => {
    if (el instanceof HTMLElement) {
      el.style.opacity = '1';
      el.style.transform = 'none';
    }
  });
}

export function animateHeroEntrance(selector: string): void {
  if (shouldReduceMotion()) {
    settleImmediately(selector);
    return;
  }
  const targets = document.querySelectorAll(selector);
  if (targets.length === 0) return;

  const tl = createTimeline({
    defaults: {
      ease: 'outCubic',
      duration: 580,
    },
  });

  tl.add(targets, {
    opacity: [0, 1],
    translateY: [10, 0],
    delay: stagger(65),
  });
}

export function animateSectionReveal(section: HTMLElement): void {
  if (shouldReduceMotion()) {
    settleImmediately(section);
    section.classList.add('in-view');
    return;
  }

  section.classList.add('in-view');
  animate(section, {
    opacity: [0, 1],
    translateY: [22, 0],
    duration: 620,
    ease: 'outQuart',
  });
}

export function animateMatrixDots(selector: string): void {
  const nodes = document.querySelectorAll(selector);
  if (nodes.length === 0) return;
  if (shouldReduceMotion()) {
    settleImmediately(selector);
    return;
  }

  animate(nodes, {
    opacity: [0, 1],
    duration: 320,
    delay: stagger(28),
    ease: 'outCubic',
  });
}

export function animateTabTransition(container: HTMLElement): void {
  if (shouldReduceMotion()) {
    settleImmediately(container);
    return;
  }

  animate(container, {
    opacity: [0, 1],
    translateY: [8, 0],
    duration: 280,
    ease: 'outCubic',
  });
}

export function animateWeibullPaths(container: HTMLElement): void {
  const paths = container.querySelectorAll<SVGPathElement>('svg.stress-svg path[stroke]:not([stroke="none"])');
  if (paths.length === 0 || shouldReduceMotion()) return;

  // svg.createDrawable relies on SVGGeometryElement.getTotalLength (unavailable in jsdom)
  const canDrawSvg = typeof paths[0].getTotalLength === 'function';
  if (!canDrawSvg) {
    animate(paths, {
      opacity: [0, 1],
      duration: 380,
      delay: stagger(70),
      ease: 'outQuad',
    });
    return;
  }

  try {
    const drawables = svg.createDrawable(paths);
    animate(drawables, {
      draw: ['0 0', '0 1'],
      duration: 720,
      delay: stagger(90),
      ease: 'inOutQuad',
    });
  } catch (err) {
    console.warn('[VectorAssured] SVG stroke animation unavailable; falling back to opacity reveal:', err);
    animate(paths, {
      opacity: [0, 1],
      duration: 380,
      ease: 'outQuad',
    });
  }
}

export function animateStatCards(selector: string): void {
  const cards = document.querySelectorAll(selector);
  if (cards.length === 0 || shouldReduceMotion()) return;

  animate(cards, {
    opacity: [0.4, 1],
    translateY: [10, 0],
    duration: 420,
    delay: stagger(55),
    ease: 'outExpo',
  });
}
