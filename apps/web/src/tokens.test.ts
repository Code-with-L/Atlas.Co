import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';

const tokens = readFileSync(resolve(process.cwd(), 'src/styles/tokens.css'), 'utf8');
const styles = readFileSync(resolve(process.cwd(), 'src/styles/global.css'), 'utf8');

describe('ATLAS design tokens (NFR-08)', () => {
  test('contains the approved brand palette', () => {
    for (const token of [
      '--atlas-color-workspace: #f6f7f0',
      '--atlas-color-surface: #ffffff',
      '--atlas-color-emphasis: #1f1f1f',
      '--atlas-color-text: #202020',
      '--atlas-color-text-secondary: #777777',
      '--atlas-color-border: #e5e5e5',
      '--atlas-color-secondary-surface: #f5f5f5',
      '--atlas-color-success: #2f7a4f',
      '--atlas-color-success-surface: #e8f3ec',
    ]) {
      expect(tokens).toContain(token);
    }
  });

  test('contains accessible supporting shades from the brand brief', () => {
    expect(tokens).toContain('--atlas-color-text-secondary-accessible: #6b6b6b');
    expect(tokens).toContain('--atlas-color-border-interactive: #8f8f8f');
    expect(tokens).toContain('--atlas-color-action-hover: #333333');
  });

  test('uses Geist Sans with a system fallback', () => {
    expect(tokens).toMatch(/--atlas-font-sans:\s*'Geist Sans'/);
    expect(tokens).toContain('system-ui');
  });

  test('defines desktop and mobile breakpoints for responsive checks', () => {
    expect(tokens).toContain('--atlas-breakpoint-tablet: 64rem');
    expect(tokens).toContain('--atlas-breakpoint-mobile: 48rem');
  });

  test('applies tablet and mobile layout rules', () => {
    expect(styles).toContain('@media (max-width: 64rem)');
    expect(styles).toContain('@media (max-width: 48rem)');
    expect(styles).toMatch(/\.mobile-header\s*\{\s*display: none;/);
    expect(styles).toMatch(/\.app-sidebar\.is-open\s*\{\s*display: flex;/);
  });
});
