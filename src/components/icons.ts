// Architectural inline SVG icon primitives with consistent 1.5px strokes to replace raw Unicode symbols.

// Build an accessible inline SVG icon wrapper with uniform square stroke geometry.
function iconSvg(pathMarkup: string, size = 14, className = ''): string {
  const cls = className ? `ui-icon ${className}` : 'ui-icon';
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true">${pathMarkup}</svg>`;
}

// Rightward directional arrow for actions, flow steps, and axis indicators.
export function arrowRightIcon(size = 14, className = ''): string {
  return iconSvg('<path d="M2.5 8h10.5M9 4l4 4-4 4"/>', size, className);
}

// Downward directional arrow for scroll cues.
export function arrowDownIcon(size = 14, className = ''): string {
  return iconSvg('<path d="M8 2.5v10.5M4 9l4 4 4-4"/>', size, className);
}

// Upward directional arrow for vertical axis indicators.
export function arrowUpIcon(size = 12, className = ''): string {
  return iconSvg('<path d="M8 13V3M4.5 6.5L8 3l3.5 3.5"/>', size, className);
}

// Crisp checkmark for verified controls and passing engineering checks.
export function checkIcon(size = 13, className = ''): string {
  return iconSvg('<path d="M3 8.5l3.2 3.2L13 4.5"/>', size, className);
}

// Crisp cross mark for unverified or failing comparison rows and checks.
export function crossIcon(size = 13, className = ''): string {
  return iconSvg('<path d="M4 4l8 8M12 4l-8 8"/>', size, className);
}

// Architectural warning triangle with vertical stem for conditional check states.
export function warnIcon(size = 13, className = ''): string {
  return iconSvg('<path d="M8 2.5L14 13H2L8 2.5zM8 6.5v3M8 11.2v.2"/>', size, className);
}

// Geometric diamond-shield mark for security guarantees.
export function shieldIcon(size = 14, className = ''): string {
  return iconSvg('<path d="M8 1.8l5 2v4.3c0 3.2-2.1 5.4-5 6.3-2.9-.9-5-3.1-5-6.3V3.8l5-2z"/>', size, className);
}

// Sun icon for light-mode switch target when dark mode is active.
export function sunIcon(size = 15, className = ''): string {
  return iconSvg(
    '<circle cx="8" cy="8" r="3"/><path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1"/>',
    size,
    className,
  );
}

// Crescent moon icon for dark-mode switch target when light mode is active.
export function moonIcon(size = 15, className = ''): string {
  return iconSvg('<path d="M12.8 10.1A5.2 5.2 0 015.9 3.2a5.5 5.5 0 106.9 6.9z"/>', size, className);
}

// Plus symbol for zoom-in and collapsed accordion controls.
export function plusIcon(size = 13, className = ''): string {
  return iconSvg('<path d="M8 3v10M3 8h10"/>', size, className);
}

// Minus symbol for zoom-out and expanded accordion controls.
export function minusIcon(size = 13, className = ''): string {
  return iconSvg('<path d="M3 8h10"/>', size, className);
}
