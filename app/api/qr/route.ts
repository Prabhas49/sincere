import { NextRequest, NextResponse } from 'next/server';
import QRCode from 'qrcode';

export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url);
    const data = searchParams.get('data')?.trim() || '';

    if (!data) {
        return new NextResponse('Missing QR data', { status: 400 });
    }

    try {
        const qrDataUrl = await QRCode.toDataURL(data, {
            errorCorrectionLevel: 'M',
            margin: 2,
            width: 360,
            color: {
                dark: '#C41E3A',
                light: '#FFFFFF',
            },
        });

        const svg = `
            <svg width="420" height="520" viewBox="0 0 420 520" fill="none" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <linearGradient id="bg" x1="0" y1="0" x2="420" y2="520" gradientUnits="userSpaceOnUse">
                        <stop stop-color="#FFFFFF"/>
                        <stop offset="1" stop-color="#FFF5F7"/>
                    </linearGradient>
                    <linearGradient id="accent" x1="0" y1="0" x2="100%" y2="0" gradientUnits="userSpaceOnUse">
                        <stop stop-color="#FFB6C1"/>
                        <stop offset="1" stop-color="#C41E3A"/>
                    </linearGradient>
                    <filter id="shadow" x="0" y="0" width="420" height="520" filterUnits="userSpaceOnUse">
                        <feDropShadow dx="0" dy="20" stdDeviation="25" flood-color="#C41E3A" flood-opacity="0.08"/>
                    </filter>
                </defs>

                <rect x="20" y="20" width="380" height="480" rx="40" fill="url(#bg)" filter="url(#shadow)" stroke="#FFE4E9" stroke-width="1"/>
                
                {/* Decorative Elements */}
                <circle cx="60" cy="60" r="15" fill="#FFE4E9" fill-opacity="0.5"/>
                <circle cx="360" cy="460" r="20" fill="#FFE4E9" fill-opacity="0.3"/>
                <path d="M40 40Q80 20 120 40" stroke="#C41E3A" stroke-width="0.5" fill="none" opacity="0.2"/>

                <text x="210" y="70" text-anchor="middle" fill="#C41E3A" font-size="10" font-family="system-ui, -apple-system, sans-serif" font-weight="700" letter-spacing="4">SINCERE PRIVATE TRIBUTE</text>
                
                <text x="210" y="130" text-anchor="middle" fill="#2D1E1F" font-size="42" font-family="Georgia, 'Times New Roman', serif" font-weight="700">Sincere.</text>
                <text x="210" y="160" text-anchor="middle" fill="#7A6366" font-size="14" font-family="system-ui, -apple-system, sans-serif" font-weight="300" letter-spacing="1">A beautiful memory, preserved forever.</text>

                <rect x="75" y="200" width="270" height="270" rx="32" fill="#FFFFFF" stroke="#FFE4E9" stroke-width="1"/>
                <image href="${qrDataUrl}" x="95" y="220" width="230" height="230"/>

                <text x="210" y="445" text-anchor="middle" fill="#C41E3A" font-size="11" font-family="system-ui, -apple-system, sans-serif" font-weight="600" letter-spacing="3">SCAN TO UNWRAP</text>
            </svg>
        `.trim();

        return new NextResponse(svg, {
            headers: {
                'Content-Type': 'image/svg+xml; charset=utf-8',
                'Cache-Control': 'public, max-age=31536000, immutable',
            },
        });
    } catch {
        return new NextResponse('Failed to generate QR code', { status: 500 });
    }
}
