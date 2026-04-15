import { GiftData } from '@/lib/types';

export const CREATE_DRAFT_STORAGE_KEY = 'valentines:create-draft';

function readDraftStorage(): Storage | null {
    if (typeof window === 'undefined') return null;
    return window.localStorage;
}

export const DEFAULT_GIFT_DATA: GiftData = {
    recipientName: 'Sarah',
    senderName: 'Avi',
    theme: 'classic',
    introImage: '/assets/brand-hero.png',
    celebrationImage: '/assets/hero-couple.png',
    letterImage: '/assets/cta-love-letter.png',
    openingTitle: 'Something for You.',
    openingLine: "A small collection of reasons why you make the world a warmer place.",
    questionText: 'Will you be my Valentine? ❤️',
    yesButtonText: 'YES! ✨',
    noButtonText: 'No.. ☁️',
    occasionTitle: 'SIMPLY UNFORGETTABLE',
    badgeText: '#1 Always',
    heroSubtitle: 'A cinematic journey through the little moments that turned into everything.',
    memoryTitle: 'Our Cherished Frames',
    memoryCaption: 'These are the scenes I return to whenever I want to feel close to you again.',
    balloonMessages: ['Stay', 'Mine', 'Always'],
    letterTitle: 'The Soundtrack of Us',
    letterSubtitle: 'A collection of melodies that remind me of our journey together.',
    messageTitle: 'What I Never Want You To Forget',
    message: `Meeting you was like finally hearing a song I'd known the melody to my whole life. You make even the simplest days feel like a cinematic masterpiece.\n\nI hope this little tribute reminds you how deeply you are cherished.\n\nAlways and forever.`,
    reasons: [
        'My safest place',
        'Ridiculously cute',
        'Steady heart',
        'My home',
        'Pure magic',
        'Still my favorite',
    ],
    coupons: [
        'Free hug anytime 🤗',
        'Movie night 🎬',
        'I will cook dinner tonight 🍳',
        'Your wish is my command 💫',
    ],
    couponTitle: 'A Bouquet of Promises 🌸',
    couponBouquetImage: '/assets/bouquet.png',
    polaroidTitle: 'Unlock a Secret Memory 🔐',
    polaroidCaption: 'My favorite moment with you ♡',
    polaroidPassword: 'love',
    polaroidPasswordType: 'text',
    polaroidHint: 'Hint: a four-letter word that describes everything 💕',
    polaroidImage: '',
    photos: ['', '', '', ''],
    photoNotes: ['', '', '', ''],
    introNarrative: 'spent time curating this just for you. 🌹',
    introFinal: 'We hope this brings a smile to your face today.',
    letterSignOff: 'Always and forever,',
};

export function normalizeGiftData(data: GiftData): GiftData {
    const photos = [...(data.photos ?? [])];
    while (photos.length < 4) photos.push('');
    
    const photoNotes = [...(data.photoNotes ?? [])];
    while (photoNotes.length < 4) photoNotes.push('');

    return {
        ...data,
        openingTitle: data.openingTitle || 'Something for You.',
        openingLine: data.openingLine || "A small collection of reasons why you make the world a warmer place.",
        questionText: data.questionText || 'Will you be my Valentine? ❤️',
        yesButtonText: data.yesButtonText || 'YES! ✨',
        noButtonText: data.noButtonText || 'No.. ☁️',
        photos: photos.slice(0, 4),
        photoNotes: photoNotes.slice(0, 4),
        balloonMessages: (data.balloonMessages ?? ['', '', '']).slice(0, 3),
        reasons: (data.reasons ?? []).slice(0, 6),
        coupons: (data.coupons ?? [
            'Free hug anytime 🤗',
            'Movie night 🎬',
            'I will cook dinner tonight 🍳',
            'Your wish is my command 💫',
        ]).slice(0, 4),
        introNarrative: data.introNarrative || 'spent time curating this just for you. 🌹',
        introFinal: data.introFinal || 'We hope this brings a smile to your face today.',
        letterSignOff: data.letterSignOff || 'Always and forever,',
    };
}

export function getCreateDraft(): GiftData | null {
    const storage = readDraftStorage();
    if (!storage || typeof window === 'undefined') return null;

    const stored = storage.getItem(CREATE_DRAFT_STORAGE_KEY)
        ?? window.sessionStorage.getItem(CREATE_DRAFT_STORAGE_KEY);
    if (!stored) return null;

    try {
        const parsed = normalizeGiftData(JSON.parse(stored) as GiftData);
        storage.setItem(CREATE_DRAFT_STORAGE_KEY, JSON.stringify(parsed));
        window.sessionStorage.removeItem(CREATE_DRAFT_STORAGE_KEY);
        return parsed;
    } catch {
        return null;
    }
}

export function saveCreateDraft(data: GiftData) {
    const storage = readDraftStorage();
    if (!storage || typeof window === 'undefined') return;

    const serialized = JSON.stringify(normalizeGiftData(data));
    storage.setItem(CREATE_DRAFT_STORAGE_KEY, serialized);
    // Keep the old key cleared so draft behavior is consistent across tabs and restarts.
    window.sessionStorage.removeItem(CREATE_DRAFT_STORAGE_KEY);
}

export function clearCreateDraft() {
    const storage = readDraftStorage();
    if (!storage || typeof window === 'undefined') return;
    storage.removeItem(CREATE_DRAFT_STORAGE_KEY);
    window.sessionStorage.removeItem(CREATE_DRAFT_STORAGE_KEY);
}
