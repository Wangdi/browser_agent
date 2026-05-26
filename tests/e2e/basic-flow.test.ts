import { describe, it, expect, beforeAll } from 'vitest';
import { existsSync, readFileSync, statSync } from 'fs';
import { resolve } from 'path';

const distDir = resolve(__dirname, '../../dist');

describe('Build Output', () => {
  describe('Required Files', () => {
    it('produces manifest.json', () => {
      const manifestPath = resolve(distDir, 'manifest.json');
      expect(existsSync(manifestPath)).toBe(true);
    });

    it('produces background.js', () => {
      const backgroundPath = resolve(distDir, 'background.js');
      expect(existsSync(backgroundPath)).toBe(true);
    });

    it('produces content.js', () => {
      const contentPath = resolve(distDir, 'content.js');
      expect(existsSync(contentPath)).toBe(true);
    });

    it('produces ui.js', () => {
      const uiPath = resolve(distDir, 'ui.js');
      expect(existsSync(uiPath)).toBe(true);
    });
  });

  describe('Icons', () => {
    it('produces icon16.png', () => {
      const iconPath = resolve(distDir, 'icons/icon16.png');
      expect(existsSync(iconPath)).toBe(true);
    });

    it('produces icon48.png', () => {
      const iconPath = resolve(distDir, 'icons/icon48.png');
      expect(existsSync(iconPath)).toBe(true);
    });

    it('produces icon128.png', () => {
      const iconPath = resolve(distDir, 'icons/icon128.png');
      expect(existsSync(iconPath)).toBe(true);
    });

    it('icons are non-empty files', () => {
      const sizes = [16, 48, 128];
      sizes.forEach((size) => {
        const iconPath = resolve(distDir, `icons/icon${size}.png`);
        if (existsSync(iconPath)) {
          const stats = statSync(iconPath);
          expect(stats.size).toBeGreaterThan(0);
        }
      });
    });
  });
});

describe('Manifest Configuration', () => {
  let manifest: Record<string, unknown>;

  beforeAll(() => {
    const manifestPath = resolve(distDir, 'manifest.json');
    const content = readFileSync(manifestPath, 'utf-8');
    manifest = JSON.parse(content);
  });

  it('has manifest_version 3', () => {
    expect(manifest.manifest_version).toBe(3);
  });

  it('has required name field', () => {
    expect(manifest.name).toBeDefined();
    expect(typeof manifest.name).toBe('string');
  });

  it('has required version field', () => {
    expect(manifest.version).toBeDefined();
    expect(typeof manifest.version).toBe('string');
  });

  it('has required description field', () => {
    expect(manifest.description).toBeDefined();
    expect(typeof manifest.description).toBe('string');
  });

  it('has required permissions', () => {
    const permissions = manifest.permissions as string[];
    expect(permissions).toContain('activeTab');
    expect(permissions).toContain('storage');
  });

  it('has service worker background script', () => {
    const background = manifest.background as Record<string, unknown>;
    expect(background).toBeDefined();
    expect(background.service_worker).toBe('background.js');
    expect(background.type).toBe('module');
  });

  it('has content script configuration', () => {
    const contentScripts = manifest.content_scripts as Array<Record<string, unknown>>;
    expect(contentScripts).toBeDefined();
    expect(contentScripts.length).toBeGreaterThan(0);

    const contentScript = contentScripts[0];
    expect(contentScript.js).toContain('content.js');
    expect(contentScript.matches).toContain('<all_urls>');
  });

  it('has action configuration', () => {
    const action = manifest.action as Record<string, unknown>;
    expect(action).toBeDefined();
    expect(action.default_icon).toBeDefined();
  });

  it('has icons configuration', () => {
    const icons = manifest.icons as Record<string, string>;
    expect(icons).toBeDefined();
    expect(icons['16']).toBe('icons/icon16.png');
    expect(icons['48']).toBe('icons/icon48.png');
    expect(icons['128']).toBe('icons/icon128.png');
  });

  it('has web_accessible_resources', () => {
    const war = manifest.web_accessible_resources as Array<Record<string, unknown>>;
    expect(war).toBeDefined();
    expect(war.length).toBeGreaterThan(0);

    const resources = war[0];
    expect(resources.resources).toContain('ui.js');
    expect(resources.matches).toContain('<all_urls>');
  });
});

describe('Build Output Quality', () => {
  it('background.js is non-empty', () => {
    const backgroundPath = resolve(distDir, 'background.js');
    const stats = statSync(backgroundPath);
    expect(stats.size).toBeGreaterThan(100);
  });

  it('content.js is non-empty', () => {
    const contentPath = resolve(distDir, 'content.js');
    const stats = statSync(contentPath);
    expect(stats.size).toBeGreaterThan(100);
  });

  it('ui.js is non-empty', () => {
    const uiPath = resolve(distDir, 'ui.js');
    const stats = statSync(uiPath);
    expect(stats.size).toBeGreaterThan(100);
  });

  it('manifest.json is valid JSON', () => {
    const manifestPath = resolve(distDir, 'manifest.json');
    const content = readFileSync(manifestPath, 'utf-8');
    expect(() => JSON.parse(content)).not.toThrow();
  });
});
