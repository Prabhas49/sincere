declare module 'qrcode' {
    interface QRCodeToStringOptions {
        type?: 'svg' | 'terminal' | 'utf8';
        errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
        margin?: number;
        width?: number;
        color?: {
            dark?: string;
            light?: string;
        };
    }

    const QRCode: {
        toString(text: string, options?: QRCodeToStringOptions): Promise<string>;
        toDataURL(text: string, options?: QRCodeToStringOptions): Promise<string>;
    };

    export default QRCode;
}
