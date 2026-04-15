export let cashfreeScriptPromise: Promise<void> | null = null;

export const loadCashfreeSdk = (): Promise<void> => {
    if (typeof window === 'undefined') {
        return Promise.reject(new Error('Cashfree SDK can only be loaded in the browser'));
    }

    if ((window as any).Cashfree) {
        return Promise.resolve();
    }

    if (!cashfreeScriptPromise) {
        cashfreeScriptPromise = new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://sdk.cashfree.com/js/v3/cashfree.js';
            script.async = true;
            script.onload = () => resolve();
            script.onerror = () => reject(new Error('Failed to load Cashfree SDK'));
            document.body.appendChild(script);
        });
    }

    return cashfreeScriptPromise;
};
