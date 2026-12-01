import { useCallback, useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export interface PwaEnvironment {
  isIOS: boolean;
  isAndroid: boolean;
  isMobile: boolean;
  isStandalone: boolean;
}

export function detectPwaEnvironment(
  userAgent: string,
  displayModeStandalone: boolean,
  navigatorStandalone: boolean,
): PwaEnvironment {
  const ua = userAgent || '';
  const isIOS = /iPad|iPhone|iPod/i.test(ua);
  const isAndroid = /Android/i.test(ua);
  const isMobile = isIOS || isAndroid || /Mobile/i.test(ua);
  const isStandalone = Boolean(displayModeStandalone || navigatorStandalone);
  return { isIOS, isAndroid, isMobile, isStandalone };
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [env, setEnv] = useState<PwaEnvironment>(() => {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') {
      return { isIOS: false, isAndroid: false, isMobile: false, isStandalone: false };
    }
    const navStandalone = Boolean((navigator as { standalone?: boolean }).standalone);
    const displayStandalone = window.matchMedia?.('(display-mode: standalone)').matches ?? false;
    return detectPwaEnvironment(navigator.userAgent, displayStandalone, navStandalone);
  });
  const [showGuideModal, setShowGuideModal] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const mediaQuery = window.matchMedia('(display-mode: standalone)');
    const syncEnv = () => {
      const navStandalone = Boolean((navigator as { standalone?: boolean }).standalone);
      setEnv(detectPwaEnvironment(navigator.userAgent, mediaQuery.matches, navStandalone));
    };

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setShowGuideModal(false);
      syncEnv();
    };

    syncEnv();
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    mediaQuery.addEventListener?.('change', syncEnv);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      mediaQuery.removeEventListener?.('change', syncEnv);
    };
  }, []);

  const promptInstall = useCallback(async (): Promise<'accepted' | 'dismissed' | 'guide'> => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
      }
      return outcome;
    }
    setShowGuideModal(true);
    return 'guide';
  }, [deferredPrompt]);

  const dismissGuideModal = useCallback(() => {
    setShowGuideModal(false);
  }, []);

  return {
    canPromptNative: Boolean(deferredPrompt),
    isIOS: env.isIOS,
    isAndroid: env.isAndroid,
    isMobile: env.isMobile,
    isInstalled: env.isStandalone,
    showGuideModal,
    promptInstall,
    dismissGuideModal,
  };
}
