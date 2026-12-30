/**
 * Halo overlay — shows an animated ring + label over whatever UI element the
 * voice agent is acting on. Framework-free DOM overlay so it works over any
 * host app. Target resolution order:
 *   1. data-voice-target="<name>" attribute match (case-insensitive)
 *   2. #<action-derived> id match
 *   3. first visible anchor/button whose text contains the target name
 */

export interface HaloOptions {
  /** milliseconds the halo stays visible (default 2600) */
  duration?: number;
}

let activeHalo: HTMLElement | null = null;
let hideTimer: number | null = null;

function resolveTarget(name: string): HTMLElement | null {
  const clean = name.replace(/^navigate_/, '').toLowerCase();

  // 1. explicit voice targets
  const tagged = document.querySelectorAll<HTMLElement>('[data-voice-target]');
  for (const el of Array.from(tagged)) {
    if ((el.dataset.voiceTarget || '').toLowerCase() === clean) return el;
  }

  // 2. id conventions used by the demo pages
  const byId =
    document.getElementById(clean) ||
    document.getElementById(`${clean}-page`) ||
    document.getElementById(`${clean}-title`);
  if (byId) return byId;

  // 3. text match over links/buttons
  const candidates = document.querySelectorAll<HTMLElement>(
    'a[href], button, [role="tab"]'
  );
  for (const el of Array.from(candidates)) {
    const text = (el.textContent || '').trim().toLowerCase();
    if (text && (text === clean || text.includes(clean))) return el;
  }

  return null;
}

export function showHalo(name: string, opts: HaloOptions = {}): boolean {
  if (!name) return false;
  const target = resolveTarget(name);
  if (!target) return false;

  hideHalo(); // replace any previous halo

  const rect = target.getBoundingClientRect();
  const halo = document.createElement('div');
  halo.className = 'voice-halo';
  halo.setAttribute('aria-hidden', 'true');

  // Ring sized slightly larger than the target
  const pad = 8;
  halo.style.left = `${rect.left - pad}px`;
  halo.style.top = `${rect.top - pad}px`;
  halo.style.width = `${rect.width + pad * 2}px`;
  halo.style.height = `${rect.height + pad * 2}px`;

  // Floating label with the action name
  const label = document.createElement('span');
  label.className = 'voice-halo-label';
  label.textContent = name;
  halo.appendChild(label);

  document.body.appendChild(halo);
  activeHalo = halo;

  // Keep the target in view, then follow it on scroll/resize while visible.
  target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  halo.dataset.following = '1';

  const onMove = () => {
    if (!activeHalo) return;
    const r = target.getBoundingClientRect();
    activeHalo.style.left = `${r.left - pad}px`;
    activeHalo.style.top = `${r.top - pad}px`;
    activeHalo.style.width = `${r.width + pad * 2}px`;
    activeHalo.style.height = `${r.height + pad * 2}px`;
  };
  window.addEventListener('scroll', onMove, true);
  window.addEventListener('resize', onMove);

  const cleanup = () => {
    window.removeEventListener('scroll', onMove, true);
    window.removeEventListener('resize', onMove);
  };
  // Only the exit animation removes the halo (entry/pulse also fire animationend,
  // and the label's animation bubbles up to this element).
  halo.addEventListener('animationend', (e) => {
    if (e.target !== halo) return;
    if ((e as AnimationEvent).animationName !== 'halo-out') return;
    cleanup();
    hideHalo();
  });

  hideTimer = window.setTimeout(() => {
    cleanup();
    hideHalo();
  }, opts.duration ?? 2600);

  return true;
}

export function hideHalo(): void {
  if (hideTimer !== null) {
    window.clearTimeout(hideTimer);
    hideTimer = null;
  }
  if (activeHalo) {
    activeHalo.remove();
    activeHalo = null;
  }
}

/** Derive a halo target name from a learned action name (navigate_x → x). */
export function haloTargetFromAction(actionName: string): string {
  return actionName.replace(/^navigate_/, '');
}