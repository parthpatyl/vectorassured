import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  shouldReduceMotion,
  animateHeroEntrance,
  animateSectionReveal,
  animateMatrixDots,
  animateTabTransition,
  animateWeibullPaths,
} from '../src/motion/animations';

function mockMatchMedia(reduced: boolean): void {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('prefers-reduced-motion') ? reduced : false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

describe('anime.js motion controller', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    mockMatchMedia(false);
  });

  it('detects prefers-reduced-motion accurately', () => {
    mockMatchMedia(true);
    expect(shouldReduceMotion()).toBe(true);
    mockMatchMedia(false);
    expect(shouldReduceMotion()).toBe(false);
  });

  it('settles hero elements immediately without throwing when reduced motion is enabled', () => {
    mockMatchMedia(true);
    document.body.innerHTML = `
      <div class="hero-anim" style="opacity:0">A</div>
      <div class="hero-anim" style="opacity:0">B</div>
    `;
    animateHeroEntrance('.hero-anim');
    const items = document.querySelectorAll<HTMLElement>('.hero-anim');
    expect(items[0].style.opacity).toBe('1');
    expect(items[1].style.opacity).toBe('1');
  });

  it('triggers anime.js animations when reduced motion is off without throwing in jsdom', () => {
    mockMatchMedia(false);
    document.body.innerHTML = `
      <section class="reveal" style="opacity:0"><h2>Risk</h2></section>
      <div class="matrix-dot">bracket</div>
      <div class="matrix-dot">motor</div>
      <div id="tab-pane" style="opacity:0">Pane</div>
      <svg class="stress-svg"><path d="M0,10 L100,10" /></svg>
    `;
    const section = document.querySelector<HTMLElement>('section.reveal')!;
    const tabPane = document.getElementById('tab-pane')!;
    const svgWrap = document.querySelector<HTMLElement>('svg.stress-svg')!.parentElement!;

    expect(() => animateHeroEntrance('.reveal')).not.toThrow();
    expect(() => animateSectionReveal(section)).not.toThrow();
    expect(() => animateMatrixDots('.matrix-dot')).not.toThrow();
    expect(() => animateTabTransition(tabPane)).not.toThrow();
    expect(() => animateWeibullPaths(svgWrap)).not.toThrow();
  });
});
