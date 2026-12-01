import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_ROUTE, ROUTES, Router, formatRoute, parseRoute, type Route, type RouterWindow } from '../../src/app/routes';

describe('parseRoute / formatRoute', () => {
  it('liest Name und Parameter', () => {
    expect(parseRoute('#/player?collection=abc&calibration=1')).toEqual({ name: 'player', params: { collection: 'abc', calibration: '1' } });
    expect(parseRoute('#/settings')).toEqual({ name: 'settings', params: {} });
    expect(parseRoute('#collections')).toEqual({ name: 'collections', params: {} });
  });

  it('unbekannte oder leere Adressen → Standardroute', () => {
    for (const h of ['', '#', '#/', '#/nope', '#/player/extra', 'player', '#/PLAYER', '#/../x']) expect(parseRoute(h)).toBe(DEFAULT_ROUTE);
  });

  it('Round-Trip inkl. Sonderzeichen in Parametern', () => {
    const r: Route = { name: 'player', params: { collection: 'a b&c=d' } };
    expect(parseRoute(formatRoute(r))).toEqual(r);
    expect(formatRoute({ name: 'scanner', params: {} })).toBe('#/scanner');
  });

  it('Navigation enthält alle fünf Screens', () => {
    expect(ROUTES.map((r) => r.name)).toEqual(['scanner', 'collections', 'generator', 'player', 'settings']);
    expect(ROUTES.every((r) => r.label.length > 2)).toBe(true);
  });
});

/** Fenster-Attrappe, die hashchange asynchron wie ein Browser auslöst. */
function fakeWindow(initial = ''): RouterWindow & { fire(): void; listeners: Array<() => void> } {
  let hash = initial;
  const listeners: Array<() => void> = [];
  const win = {
    listeners,
    location: {
      get hash() {
        return hash;
      },
      set hash(v: string) {
        if (v !== hash) {
          hash = v;
          queueMicrotask(() => [...listeners].forEach((l) => l()));
        }
      }
    },
    addEventListener: (_t: 'hashchange', l: () => void) => void listeners.push(l),
    removeEventListener: (_t: 'hashchange', l: () => void) => void listeners.splice(listeners.indexOf(l), 1),
    fire: () => listeners.forEach((l) => l())
  };
  return win as unknown as RouterWindow & { fire(): void; listeners: Array<() => void> };
}

const tick = (): Promise<void> => new Promise((r) => setTimeout(r, 0));

describe('Router', () => {
  it('mountet beim Start die Standardroute und setzt den Hash', () => {
    const win = fakeWindow('');
    const mount = vi.fn((_route: Route) => () => undefined);
    const router = new Router(win, mount);
    router.start();
    expect(mount).toHaveBeenCalledTimes(1);
    expect(mount.mock.calls[0]?.[0]).toMatchObject({ name: 'scanner' });
    expect(win.location.hash).toBe('#/scanner');
  });

  it('Navigation räumt den alten Screen auf, bevor der neue gemountet wird', async () => {
    const win = fakeWindow('#/scanner');
    const order: string[] = [];
    const router = new Router(win, (route) => {
      order.push(`mount-${route.name}`);
      return () => order.push(`dispose-${route.name}`);
    });
    router.start();
    router.navigate({ name: 'settings', params: {} });
    await tick();
    expect(order).toEqual(['mount-scanner', 'dispose-scanner', 'mount-settings']);
    expect(router.current.name).toBe('settings');
  });

  it('gleiche Route erneut öffnen baut den Screen neu auf', () => {
    const win = fakeWindow('#/scanner');
    const mount = vi.fn(() => () => undefined);
    const router = new Router(win, mount);
    router.start();
    router.navigate({ name: 'scanner', params: {} });
    expect(mount).toHaveBeenCalledTimes(2);
  });

  it('Guard kann das Verlassen verhindern: Hash wird zurückgesetzt, kein Wechsel', async () => {
    const win = fakeWindow('#/player');
    const mount = vi.fn(() => () => undefined);
    const onChange = vi.fn();
    const canLeave = vi.fn(() => false);
    const router = new Router(win, mount, canLeave, onChange);
    router.start();
    win.location.hash = '#/settings';
    await tick();
    await tick();
    expect(canLeave).toHaveBeenCalledTimes(1);
    expect(canLeave.mock.calls[0]).toMatchObject([{ name: 'player' }, { name: 'settings' }]);
    expect(win.location.hash).toBe('#/player');
    expect(mount).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('onChange meldet jede neue Route; stop entfernt den Listener und räumt auf', async () => {
    const win = fakeWindow('#/scanner');
    const dispose = vi.fn();
    const onChange = vi.fn();
    const router = new Router(win, () => dispose, () => true, onChange);
    router.start();
    router.start(); // zweiter Start ist wirkungslos
    expect(win.listeners).toHaveLength(1);
    router.stop();
    expect(dispose).toHaveBeenCalledTimes(1);
    expect(win.listeners).toHaveLength(0);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('Route mit Parametern erreicht den Screen', async () => {
    const win = fakeWindow('#/collections');
    const seen: Route[] = [];
    const router = new Router(win, (r) => {
      seen.push(r);
      return () => undefined;
    });
    router.start();
    router.navigate({ name: 'player', params: { collection: 'x' } });
    await tick();
    expect(seen.at(-1)).toEqual({ name: 'player', params: { collection: 'x' } });
  });

  it('replaceUrl entfernt Einmal-Parameter ohne Neuaufbau und erlaubt erneutes Öffnen derselben Link-Adresse', async () => {
    const win = fakeWindow('#/collections?import=abc');
    const replaceState = vi.fn((_d: unknown, _u: string, url?: string | URL | null) => {
      // history.replaceState löst im Browser KEIN hashchange aus
      const str = String(url ?? '');
      const idx = str.indexOf('#');
      if (idx >= 0) {
        // direkt auf das interne Feld über replaceState spiegeln: hier prüfen wir Aufruf + currentHash
      }
    });
    (win as RouterWindow).history = { replaceState };
    const seen: Route[] = [];
    let routerRef: Router | null = null;
    const router = new Router(win, (r) => {
      seen.push(r);
      if (r.params['import']) routerRef?.replaceUrl({ name: 'collections', params: {} });
      return () => undefined;
    });
    routerRef = router;
    router.start();
    // Beim ersten Start wurde replaceUrl noch vor Zuweisung nicht gerufen? Doch: routerRef ist vor router.start() gesetzt!
    expect(seen).toHaveLength(1);
    expect(seen[0]).toEqual({ name: 'collections', params: { import: 'abc' } });
    expect(router.current).toEqual({ name: 'collections', params: {} });
    expect(replaceState).toHaveBeenCalledWith(null, '', '#/collections');
    // Wird derselbe Link erneut geöffnet, erkennt der Router den Unterschied zu '#/collections' und mountet erneut:
    win.fire(); // win.location.hash ist im Mock noch '#/collections?import=abc', entspricht erneuter Link-Navigation
    expect(seen).toHaveLength(2);
    expect(seen[1]).toEqual({ name: 'collections', params: { import: 'abc' } });
  });
});
