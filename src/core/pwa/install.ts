/** Evento de Chrome y Edge que permite ofrecer la instalación desde un botón propio. */
interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ readonly outcome: 'accepted' | 'dismissed' }>;
}

/** `prompt`: un botón instala. `ios`: hay que explicar los pasos. `none`: ya está instalada o no se puede. */
export type InstallMode = 'prompt' | 'ios' | 'none';

let deferred: InstallPromptEvent | null = null;
let isInstalled = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

export const isIosDevice = (userAgent: string, platform: string, touchPoints: number): boolean =>
  // Los iPad se presentan como Mac, pero con pantalla táctil
  /iPhone|iPad|iPod/.test(userAgent) || (platform === 'MacIntel' && touchPoints > 1);

const isStandalone = (): boolean =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

export const getInstallMode = (): InstallMode => {
  if (isInstalled || isStandalone()) return 'none';
  if (deferred) return 'prompt';
  return isIosDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints) ? 'ios' : 'none';
};

export const subscribeInstall = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** Abre el aviso del navegador. Solo se puede usar una vez por evento. */
export const promptInstall = async (): Promise<void> => {
  const event = deferred;
  if (!event) return;
  deferred = null;
  await event.prompt();
  isInstalled = (await event.userChoice).outcome === 'accepted';
  notify();
};

/** Se llama antes de dibujar la app: el evento puede llegar muy temprano. */
export const setupPwa = (): void => {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as InstallPromptEvent;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    isInstalled = true;
    notify();
  });

  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then(() => Promise.all([navigator.serviceWorker.ready, document.fonts.ready]))
      .then(([{ active }]) => {
        const files = performance
          .getEntriesByType('resource')
          .map((r) => new URL(r.name))
          .filter((u) => u.origin === location.origin && u.pathname.startsWith('/assets/'))
          .map((u) => u.pathname);
        active?.postMessage({ files: [...new Set(files)] });
      })
      .catch((error: unknown) => console.warn('[pwa]', error));
  });
};
