import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import ProgressBar from './ProgressBar.svelte';

function fillWidth() {
  const fill = screen.getByRole('progressbar').querySelector<HTMLElement>('.progress-bar-fill');
  return fill?.style.width;
}

describe('ProgressBar', () => {
  it('fills to the first slide of four', () => {
    render(ProgressBar, { current: 1, total: 4 });
    expect(fillWidth()).toBe('25%');
  });

  it('is full on the last slide', () => {
    render(ProgressBar, { current: 4, total: 4 });
    expect(fillWidth()).toBe('100%');
  });

  it('is full for a single-slide deck', () => {
    render(ProgressBar, { current: 1, total: 1 });
    expect(fillWidth()).toBe('100%');
  });

  it('exposes the slide number and count as a progress indicator', () => {
    render(ProgressBar, { current: 2, total: 4 });
    const bar = screen.getByRole('progressbar', { name: 'Slide 2 of 4' });
    expect(bar.getAttribute('aria-valuemin')).toBe('1');
    expect(bar.getAttribute('aria-valuemax')).toBe('4');
    expect(bar.getAttribute('aria-valuenow')).toBe('2');
  });

  it('reflects disabled animations so the width changes instantly', () => {
    render(ProgressBar, { current: 1, total: 4, disableAnimations: true });
    expect(screen.getByRole('progressbar').dataset.disableAnimations).toBe('true');
  });

  it('animates by default', () => {
    render(ProgressBar, { current: 1, total: 4 });
    expect(screen.getByRole('progressbar').dataset.disableAnimations).toBe('false');
  });
});
