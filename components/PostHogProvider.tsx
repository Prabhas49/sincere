'use client';

import { useEffect } from 'react';
import {
  COOKIE_CONSENT_KEY,
  COOKIE_CONSENT_EVENT,
  syncAnalyticsConsent,
} from '@/lib/analytics';

export function PostHogProvider() {
  useEffect(() => {
    syncAnalyticsConsent();

    const handleConsentChange = () => {
      syncAnalyticsConsent();
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== null && event.key !== COOKIE_CONSENT_KEY) {
        return;
      }

      syncAnalyticsConsent();
    };

    window.addEventListener(COOKIE_CONSENT_EVENT, handleConsentChange);
    window.addEventListener('storage', handleStorage);

    return () => {
      window.removeEventListener(COOKIE_CONSENT_EVENT, handleConsentChange);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  return null;
}
