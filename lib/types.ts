export interface GiftData {
  id?: string;
  recipientName: string;
  senderName: string;
  theme: 'classic' | 'sunset' | 'ocean' | 'coral';
  introImage?: string;
  celebrationImage?: string;
  letterImage?: string;
  openingTitle?: string;
  openingLine?: string;
  questionText?: string;
  yesButtonText?: string;
  noButtonText?: string;
  occasionTitle?: string;
  badgeText?: string;
  heroSubtitle?: string;
  memoryTitle?: string;
  memoryCaption?: string;
  balloonMessages?: string[];
  letterTitle?: string;
  letterSubtitle?: string;
  giftTitle?: string;
  giftSubtitle?: string;
  photos: string[];
  photoNotes?: string[];
  message: string;
  messageTitle?: string;
  reasons?: string[];
  createdAt?: string;
  musicUrl?: string;
  // Bouquet Coupon Cards
  coupons?: string[];
  couponTitle?: string;
  couponBouquetImage?: string;
  // Polaroid Password Screen
  polaroidImage?: string;
  polaroidCaption?: string;
  polaroidPassword?: string;
  polaroidPasswordType?: 'text' | 'pin';
  polaroidHint?: string;
  polaroidTitle?: string;
  // Extra Narrative Fields
  introNarrative?: string;
  introFinal?: string;
  letterSignOff?: string;
}
