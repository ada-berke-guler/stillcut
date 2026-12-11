import { useCallback, useEffect, useState } from 'react';

/**
 * Kurulabilir uygulama ve çevrimdışı çalışma.
 * Service worker yalnızca yayın derlemesinde kaydedilir (geliştirmede önbellek kafa karıştırır).
 * Ayrıntılar: public/sw.js üretimi vite.config.ts içinde.
 */
export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((e) => console.warn('Service worker kaydedilemedi.', e));
  });
}

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/**
 * Tarayıcı uygulamanın kurulabileceğini bildirirse (Chrome/Edge) kurulumu başlatan bir
 * işlev döndürür, aksi halde null. Kurulduktan sonra yeniden null olur.
 */
export function useInstallPrompt(): (() => void) | null {
  const [event, setEvent] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvent(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setEvent(null);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const install = useCallback(() => {
    if (!event) return;
    event.prompt();
    event.userChoice.finally(() => setEvent(null));
  }, [event]);

  return event ? install : null;
}
