import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';
import { createTraceId, getErrorDetails, logError, logInfo } from '@/lib/server-logging';

function getResendClient(): Resend {
    if (!process.env.RESEND_API_KEY) {
        throw new Error('RESEND_API_KEY is not defined');
    }
    return new Resend(process.env.RESEND_API_KEY);
}

export async function POST(request: NextRequest) {
    const traceId = createTraceId();

    try {
        const body = await request.json();
        const { buyerEmail, buyerName, letterId, viewUrl } = body;

        if (!buyerEmail || !letterId || !viewUrl) {
            return NextResponse.json(
                { error: 'Missing required fields: buyerEmail, letterId, viewUrl' },
                { status: 400 }
            );
        }

        logInfo('api.send-buyer-email.started', {
            traceId,
            buyerEmail,
            letterId,
        });

        const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://sincere.gift';
        const qrCodeUrl = `${baseUrl}/api/qr?data=${encodeURIComponent(viewUrl)}`;

        const resend = getResendClient();

        const response = await resend.emails.send({
            from: `${process.env.MAIL_FROM_NAME || 'Sincere'} <${process.env.MAIL_FROM_ADDRESS || 'tiscarlet56@gmail.com'}>`,
            to: buyerEmail,
            subject: 'Your Sincere Gift Link & QR Code 🎁',
            html: `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Your Sincere Gift</title>
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Caveat:wght@400;600;700&display=swap');
    </style>
</head>
<body style="margin:0;padding:24px;background:#fdf8f6;color:#2d1e1f;font-family:'Caveat',Georgia,'Times New Roman',serif;">
    <div style="max-width:600px;margin:0 auto;background:#fff;border-radius:20px;padding:40px 32px;box-shadow:0 8px 32px rgba(196,30,58,0.1);">
        <h1 style="margin:0 0 8px;font-size:36px;color:#c41e3a;text-align:center;">Your Sincere Gift is Ready! 🎉</h1>
        <p style="margin:0 0 24px;font-size:22px;text-align:center;color:#7d5a5a;">Hi${buyerName ? ` ${buyerName}` : ''}!</p>
        
        <p style="font-size:20px;line-height:1.6;color:#4a3f3f;">
            Your gift has been successfully created. Below is your <strong>private link</strong> and <strong>QR code</strong> that you can share with your loved one.
        </p>
        
        <div style="background:#fff5f7;border-radius:16px;padding:24px;margin:24px 0;text-align:center;border:2px dashed #ffcad4;">
            <p style="margin:0 0 16px;font-size:14px;letter-spacing:0.1em;text-transform:uppercase;color:#c41e3a;font-weight:bold;">Your Private Link</p>
            <a href="${viewUrl}" style="display:inline-block;background:#c41e3a;color:#fff;text-decoration:none;padding:14px 32px;border-radius:30px;font-size:18px;font-weight:bold;">
                View Your Gift 🎁
            </a>
        </div>
        
        <div style="text-align:center;margin:32px 0;">
            <p style="margin:0 0 16px;font-size:14px;letter-spacing:0.1em;text-transform:uppercase;color:#c41e3a;font-weight:bold;">QR Code</p>
            <img src="${qrCodeUrl}" alt="Sincere QR Code" style="max-width:200px;border-radius:16px;box-shadow:0 4px 16px rgba(0,0,0,0.1);" />
        </div>
        
        <p style="font-size:16px;color:#9b8b8b;text-align:center;margin-top:32px;padding-top:24px;border-top:1px solid #f0e8e6;">
            You can download the QR code and share it with your special someone. They can simply scan it to view your heartfelt message!
        </p>
        
        <p style="font-size:12px;color:#c9bdbd;text-align:center;margin-top:24px;">
            Made with ❤️ by <strong>Sincere</strong>
        </p>
    </div>
</body>
</html>
            `,
            text: `Your Sincere Gift is Ready!\n\nHi${buyerName ? ` ${buyerName}` : ''}!\n\nYour gift link: ${viewUrl}\n\nVisit the link or use the QR code to view your gift!\n\nMade with ❤️ by Sincere`,
        });

        if (response.error) {
            logError('api.send-buyer-email.resend_failed', {
                traceId,
                buyerEmail,
                error: response.error,
            });
            throw new Error(response.error.message || 'Failed to send email');
        }

        logInfo('api.send-buyer-email.succeeded', {
            traceId,
            buyerEmail,
            messageId: response.data?.id,
        });

        return NextResponse.json({ success: true, messageId: response.data?.id });
    } catch (error) {
        logError('api.send-buyer-email.failed', {
            traceId,
            error: getErrorDetails(error),
        });

        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Failed to send buyer email' },
            { status: 500 }
        );
    }
}