// Error-handling, security-header, SVG icon, and semantic HTML verification tests.
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  arrowDownIcon,
  arrowRightIcon,
  arrowUpIcon,
  checkIcon,
  crossIcon,
  minusIcon,
  moonIcon,
  plusIcon,
  shieldIcon,
  sunIcon,
  warnIcon,
} from '../src/components/icons';
import { fetchDroneManifest } from '../src/three/gltfDroneLoader';

describe('External glTF manifest boundary validation and error surfacing', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns null cleanly when manifest disables external models', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        statusText: 'OK',
        json: async () => ({ enabled: false, modelUrl: '/models/drone.glb', partMap: {} }),
      }),
    );

    const manifest = await fetchDroneManifest();
    expect(manifest).toBeNull();
  });

  it('throws loudly on HTTP error responses instead of swallowing failures', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
      }),
    );

    await expect(fetchDroneManifest()).rejects.toThrow(/500 Internal Server Error/);
  });

  it('throws loudly when manifest JSON schema is invalid or enabled without modelUrl', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        statusText: 'OK',
        json: async () => ({ enabled: true, modelUrl: '  ' }),
      }),
    );

    await expect(fetchDroneManifest()).rejects.toThrow(/modelUrl/i);
  });
});

describe('Security headers, architectural SVG icons, and semantic document checks', () => {
  it('defines hardened security headers in public/_headers', () => {
    const headersPath = path.resolve(process.cwd(), 'public/_headers');
    const content = fs.readFileSync(headersPath, 'utf-8');

    expect(content).toContain('X-Frame-Options: DENY');
    expect(content).toContain('X-Content-Type-Options: nosniff');
    expect(content).toContain('Referrer-Policy: strict-origin-when-cross-origin');
    expect(content).toContain('Permissions-Policy:');
    expect(content).toContain('Content-Security-Policy:');
    expect(content).toContain("frame-ancestors 'none'");
    expect(content).toContain("object-src 'none'");
    expect(content).toMatch(/script-src\s+'self'\s+'wasm-unsafe-eval';/);
  });

  it('renders accessible inline SVG primitives with uniform 1.5px strokes', () => {
    const icons = [
      arrowRightIcon(),
      arrowDownIcon(),
      arrowUpIcon(),
      checkIcon(),
      crossIcon(),
      warnIcon(),
      shieldIcon(),
      sunIcon(),
      moonIcon(),
      plusIcon(),
      minusIcon(),
    ];

    for (const markup of icons) {
      expect(markup).toContain('<svg ');
      expect(markup).toContain('aria-hidden="true"');
      expect(markup).toContain('stroke="currentColor"');
      expect(markup).toContain('stroke-width="1.5"');
    }
  });

  it('has valid lang attribute, viewport meta, and valid FAQ JSON-LD in index.html', () => {
    const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf-8');
    expect(html).toContain('<html lang="en">');
    expect(html).toContain('name="viewport"');

    const jsonLdMatch = html.match(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/);
    expect(jsonLdMatch).not.toBeNull();
    const parsed = JSON.parse(jsonLdMatch![1]) as { '@graph': Array<{ '@type': string }> };
    expect(Array.isArray(parsed['@graph'])).toBe(true);
    expect(parsed['@graph'].some((item) => item['@type'] === 'FAQPage')).toBe(true);
  });
});
