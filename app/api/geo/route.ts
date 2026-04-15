import { NextRequest, NextResponse } from 'next/server';

const COUNTRY_NAMES: Record<string, string> = {
    IN: 'India', US: 'the United States', GB: 'the United Kingdom', CA: 'Canada',
    AU: 'Australia', DE: 'Germany', FR: 'France', SG: 'Singapore', AE: 'the UAE',
    NZ: 'New Zealand', JP: 'Japan', BR: 'Brazil', NL: 'the Netherlands',
};

function getCountryName(code: string) {
    return COUNTRY_NAMES[code] || code;
}

export async function GET(request: NextRequest) {
    try {
        // First try Vercel's built-in geo headers (works on Vercel deployment)
        const vercelCountry = request.headers.get('x-vercel-ip-country');

        if (vercelCountry) {
            return NextResponse.json({
                country: vercelCountry,
                countryName: getCountryName(vercelCountry),
                isIndia: vercelCountry === 'IN',
                source: 'vercel'
            });
        }

        // Fallback: Use a free IP geolocation API with a short timeout.
        const forwarded = request.headers.get('x-forwarded-for');
        const ip = (forwarded ? forwarded.split(',')[0] : '127.0.0.1').trim();
        const isLocalIp = ip === '127.0.0.1' || ip === '::1' || ip.startsWith('192.168.') || ip.startsWith('10.');

        if (isLocalIp) {
            return NextResponse.json({
                country: 'US',
                countryName: 'the United States',
                isIndia: false,
                source: 'local-default'
            });
        }

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 1000);
        let geoResponse: Response;
        try {
            geoResponse = await fetch(`http://ip-api.com/json/${ip}?fields=countryCode`, {
                signal: controller.signal,
                cache: 'no-store',
            });
        } finally {
            clearTimeout(timeout);
        }

        if (geoResponse.ok) {
            const geoData = await geoResponse.json();
            const countryCode = geoData.countryCode || 'US';

            return NextResponse.json({
                country: countryCode,
                countryName: getCountryName(countryCode),
                isIndia: countryCode === 'IN',
                source: 'ip-api'
            });
        }

        // Default to international if detection fails
        return NextResponse.json({
            country: 'US',
            countryName: 'the United States',
            isIndia: false,
            source: 'default'
        });

    } catch (error) {
        return NextResponse.json({
            country: 'US',
            countryName: 'the United States',
            isIndia: false,
            source: 'error'
        });
    }
}
