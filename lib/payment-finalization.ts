import { PaymentGateway, resolvePaymentLetterData } from '@/lib/payment-letter';
import { uploadPhotos } from '@/lib/photo-blob';
import {
    getLetter,
    LetterData,
    getPaymentFinalization,
    saveLetter,
    savePaymentFinalization,
} from '@/lib/storage';

function normalizeTheme(value: unknown): 'classic' | 'sunset' | 'ocean' | 'coral' {
    if (value === 'sunset' || value === 'ocean' || value === 'coral') return value;
    return 'classic';
}

function normalizeLetterData(letterData: Record<string, unknown>): Omit<LetterData, 'createdAt'> {
    return {
        recipientName: typeof letterData.recipientName === 'string' ? letterData.recipientName : '',
        senderName: typeof letterData.senderName === 'string' ? letterData.senderName : '',
        recipientEmail: typeof letterData.recipientEmail === 'string' ? letterData.recipientEmail : undefined,
        senderEmail: typeof letterData.senderEmail === 'string' ? letterData.senderEmail : undefined,
        isAnonymous: letterData.isAnonymous === true || letterData.isAnonymous === 'true',
        theme: normalizeTheme(letterData.theme ?? letterData.letterStyle),
        introImage: typeof letterData.introImage === 'string' ? letterData.introImage : '',
        celebrationImage: typeof letterData.celebrationImage === 'string' ? letterData.celebrationImage : '',
        letterImage: typeof letterData.letterImage === 'string' ? letterData.letterImage : '',
        openingTitle: typeof letterData.openingTitle === 'string' ? letterData.openingTitle : '',
        openingLine: typeof letterData.openingLine === 'string' ? letterData.openingLine : '',
        questionText: typeof letterData.questionText === 'string' ? letterData.questionText : '',
        yesButtonText: typeof letterData.yesButtonText === 'string' ? letterData.yesButtonText : '',
        noButtonText: typeof letterData.noButtonText === 'string' ? letterData.noButtonText : '',
        occasionTitle: typeof letterData.occasionTitle === 'string' ? letterData.occasionTitle : '',
        badgeText: typeof letterData.badgeText === 'string' ? letterData.badgeText : '',
        heroSubtitle: typeof letterData.heroSubtitle === 'string' ? letterData.heroSubtitle : '',
        memoryTitle: typeof letterData.memoryTitle === 'string' ? letterData.memoryTitle : '',
        memoryCaption: typeof letterData.memoryCaption === 'string' ? letterData.memoryCaption : '',
        balloonMessages: Array.isArray(letterData.balloonMessages)
            ? letterData.balloonMessages.filter((message): message is string => typeof message === 'string' && message.trim().length > 0)
            : [],
        letterTitle: typeof letterData.letterTitle === 'string' ? letterData.letterTitle : '',
        letterSubtitle: typeof letterData.letterSubtitle === 'string' ? letterData.letterSubtitle : '',
        giftTitle: typeof letterData.giftTitle === 'string' ? letterData.giftTitle : '',
        giftSubtitle: typeof letterData.giftSubtitle === 'string' ? letterData.giftSubtitle : '',
        photos: Array.isArray(letterData.photos)
            ? letterData.photos.filter((photo): photo is string => typeof photo === 'string')
            : [],
        photoNotes: Array.isArray(letterData.photoNotes)
            ? letterData.photoNotes.filter((note): note is string => typeof note === 'string')
            : [],
        message: typeof letterData.message === 'string'
            ? letterData.message
            : typeof letterData.letterContent === 'string'
                ? letterData.letterContent
                : '',
        messageTitle: typeof letterData.messageTitle === 'string' ? letterData.messageTitle : '',
        reasons: Array.isArray(letterData.reasons)
            ? letterData.reasons.filter((reason): reason is string => typeof reason === 'string' && reason.trim().length > 0)
            : [],
        coupons: Array.isArray(letterData.coupons)
            ? letterData.coupons.filter((coupon): coupon is string => typeof coupon === 'string')
            : [],
        couponTitle: typeof letterData.couponTitle === 'string' ? letterData.couponTitle : '',
        couponBouquetImage: typeof letterData.couponBouquetImage === 'string' ? letterData.couponBouquetImage : '',
        polaroidImage: typeof letterData.polaroidImage === 'string' ? letterData.polaroidImage : '',
        polaroidCaption: typeof letterData.polaroidCaption === 'string' ? letterData.polaroidCaption : '',
        polaroidPassword: typeof letterData.polaroidPassword === 'string' ? letterData.polaroidPassword : '',
        polaroidPasswordType: letterData.polaroidPasswordType === 'pin' ? 'pin' : 'text',
        polaroidHint: typeof letterData.polaroidHint === 'string' ? letterData.polaroidHint : '',
        polaroidTitle: typeof letterData.polaroidTitle === 'string' ? letterData.polaroidTitle : '',
        musicUrl: typeof letterData.musicUrl === 'string' ? letterData.musicUrl : '',
    };
}

function deriveLetterId(gateway: PaymentGateway, paymentId: string): string {
    return `${gateway}_${paymentId}`
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '')
        .slice(0, 40);
}

export interface FinalizePaidGiftResult {
    letterId: string;
    pendingId: string | null;
    existing: boolean;
    letterData?: Awaited<ReturnType<typeof getLetter>>;
    senderEmail?: string;
    senderName?: string;
    recipientName?: string;
}

export async function finalizePaidGift(
    gateway: PaymentGateway,
    paymentId: string,
): Promise<FinalizePaidGiftResult> {
    const existing = await getPaymentFinalization(gateway, paymentId);
    if (existing) {
        const existingLetter = await getLetter(existing.letterId);
        if (existingLetter) {
            return {
                letterId: existing.letterId,
                pendingId: existing.pendingId ?? null,
                existing: true,
                letterData: existingLetter,
                senderEmail: existingLetter.senderEmail,
                senderName: existingLetter.senderName,
                recipientName: existingLetter.recipientName,
            };
        }
    }

    const resolved = await resolvePaymentLetterData(paymentId, gateway);
    if (!resolved.letterData) {
        const error = new Error('Letter data not found for this payment');
        (error as Error & { status?: number }).status = 404;
        throw error;
    }

    const normalizedLetter = normalizeLetterData(resolved.letterData);
    const letterId = deriveLetterId(gateway, paymentId);
    const existingDerivedLetter = await getLetter(letterId);
    if (existingDerivedLetter) {
        await savePaymentFinalization({
            gateway,
            paymentId,
            pendingId: resolved.pendingId,
            letterId,
        });

        return {
            letterId,
            pendingId: resolved.pendingId ?? null,
            existing: true,
            senderEmail: normalizedLetter.senderEmail,
            senderName: normalizedLetter.senderName,
            recipientName: normalizedLetter.recipientName,
        };
    }

    const uploadedPhotos = normalizedLetter.photos.length > 0
        ? await uploadPhotos(normalizedLetter.photos, letterId)
        : [];

    await saveLetter({
        ...normalizedLetter,
        photos: uploadedPhotos,
    }, letterId);
    const savedLetter = await getLetter(letterId);
    await savePaymentFinalization({
        gateway,
        paymentId,
        pendingId: resolved.pendingId,
        letterId,
    });

    return {
        letterId,
        pendingId: resolved.pendingId ?? null,
        existing: false,
        letterData: savedLetter,
        senderEmail: normalizedLetter.senderEmail,
        senderName: normalizedLetter.senderName,
        recipientName: normalizedLetter.recipientName,
    };
}
