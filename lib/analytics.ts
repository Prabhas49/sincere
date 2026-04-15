'use client';

export const COOKIE_CONSENT_KEY = 'cookie-consent';
export const COOKIE_CONSENT_EVENT = 'cookie-consent-updated';

type ConsentState = 'accepted' | 'declined' | null;

type AnalyticsEventName =
  | 'flow_started'
  | 'occasion_selected'
  | 'mode_selected'
  | 'style_selected'
  | 'details_completed'
  | 'teaser_viewed'
  | 'checkout_started'
  | 'checkout_redirected'
  | 'payment_success_viewed'
  | 'letter_sent';

declare global {
  interface Window {
    __posthogInitialized?: boolean;
    __posthogScriptLoading?: boolean;
    __posthogMissingKeyWarned?: boolean;
    __posthogConsentState?: ConsentState;
    posthog?: {
      init: (key: string, config?: Record<string, unknown>) => void;
      capture: (event: string, properties?: Record<string, unknown>) => void;
      opt_in_capturing: () => void;
      opt_out_capturing: () => void;
    };
  }
}

const pendingEvents: Array<{
  event: AnalyticsEventName;
  properties?: Record<string, string | number | boolean | null | undefined>;
}> = [];

function getConsent(): ConsentState {
  if (typeof window === 'undefined') return null;
  const value = window.localStorage.getItem(COOKIE_CONSENT_KEY);
  if (value === 'accepted' || value === 'declined') return value;
  return null;
}

export function hasAnalyticsConsent(): boolean {
  return getConsent() === 'accepted';
}

export function initAnalytics(): void {
  if (typeof window === 'undefined' || window.__posthogInitialized) return;

  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com';
  if (!key) {
    if (!window.__posthogMissingKeyWarned) {
      // eslint-disable-next-line no-console
      console.warn('PostHog disabled: NEXT_PUBLIC_POSTHOG_KEY is missing.');
      window.__posthogMissingKeyWarned = true;
    }
    return;
  }

  const initialize = () => {
    if (!window.posthog || window.__posthogInitialized) return;

    window.posthog.init(key, {
      api_host: host,
      person_profiles: 'identified_only',
      capture_pageview: true,
      capture_pageleave: true,
      session_recording: {
        maskAllInputs: true,
        maskTextSelector: '*',
      },
    });

    window.__posthogInitialized = true;

    while (pendingEvents.length > 0) {
      const next = pendingEvents.shift();
      if (!next) continue;
      window.posthog.capture(next.event, next.properties);
    }
  };

  if (window.posthog) {
    initialize();
    return;
  }

  if (window.__posthogScriptLoading) return;

  window.__posthogScriptLoading = true;
  const script = document.createElement('script');
  script.async = true;
  script.src = `${host}/static/array.js`;
  script.onload = () => {
    window.__posthogScriptLoading = false;
    initialize();
    syncAnalyticsConsent();
  };
  script.onerror = () => {
    window.__posthogScriptLoading = false;
  };
  document.head.appendChild(script);
}

export function syncAnalyticsConsent(): void {
  if (typeof window === 'undefined') return;

  const consent = getConsent();

  if (consent === 'accepted') {
    initAnalytics();
    if (window.__posthogInitialized && window.__posthogConsentState !== 'accepted') {
      window.posthog?.opt_in_capturing();
      window.__posthogConsentState = 'accepted';
    }
    return;
  }

  if (window.__posthogInitialized && window.__posthogConsentState !== 'declined') {
    window.posthog?.opt_out_capturing();
    window.__posthogConsentState = 'declined';
  }
}

export function trackEvent(
  event: AnalyticsEventName,
  properties?: Record<string, string | number | boolean | null | undefined>
): void {
  if (!hasAnalyticsConsent()) return;
  initAnalytics();
  if (!window.__posthogInitialized) {
    pendingEvents.push({ event, properties });
    return;
  }
  window.posthog?.capture(event, properties);
}
