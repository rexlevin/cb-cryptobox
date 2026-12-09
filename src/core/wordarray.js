import CryptoJS from 'crypto-js';

export function bytesToWordArray(bytes) {
    const words = [];
    for (let i = 0; i < bytes.length; i++) {
        const index = i >>> 2;
        words[index] = (words[index] || 0) | (bytes[i] << (24 - (i % 4) * 8));
    }
    return CryptoJS.lib.WordArray.create(words, bytes.length);
}

export function wordArrayToBytes(wordArray) {
    const bytes = new Uint8Array(wordArray.sigBytes);
    for (let i = 0; i < wordArray.sigBytes; i++) {
        bytes[i] = (wordArray.words[i >>> 2] >>> (24 - (i % 4) * 8)) & 0xff;
    }
    return bytes;
}
