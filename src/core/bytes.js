const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8');
const fatalDecoder = new TextDecoder('utf-8', { fatal: true });

export function utf8Encode(text) {
    return encoder.encode(text);
}

export function utf8Decode(bytes) {
    return decoder.decode(bytes);
}

export function isValidUtf8(bytes) {
    try {
        fatalDecoder.decode(bytes);
        return true;
    } catch (error) {
        return false;
    }
}

export function bytesToBase64(bytes) {
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
        binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
    }
    return btoa(binary);
}

export function base64ToBytes(text) {
    const clean = String(text).replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(clean) || clean.length % 4 === 1) {
        throw new Error('errors.invalidBase64');
    }
    const padded = clean + '='.repeat((4 - (clean.length % 4)) % 4);
    try {
        const binary = atob(padded);
        return Uint8Array.from(binary, (char) => char.charCodeAt(0));
    } catch (error) {
        throw new Error('errors.invalidBase64');
    }
}

export function bytesToHex(bytes) {
    return Array.from(bytes, (value) => value.toString(16).padStart(2, '0')).join('');
}

export function hexToBytes(text) {
    const clean = String(text).replace(/\s+/g, '');
    if (clean.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(clean)) {
        throw new Error('errors.invalidHex');
    }
    const result = new Uint8Array(clean.length / 2);
    for (let i = 0; i < result.length; i++) {
        result[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
    }
    return result;
}

export function parseByEncoding(text, encoding) {
    if (encoding === 'utf8') return utf8Encode(String(text));
    if (encoding === 'hex') return hexToBytes(text);
    if (encoding === 'base64') return base64ToBytes(text);
    throw new Error('errors.unknownEncoding');
}

export function formatByEncoding(bytes, encoding) {
    if (encoding === 'utf8') return utf8Decode(bytes);
    if (encoding === 'hex') return bytesToHex(bytes);
    if (encoding === 'base64') return bytesToBase64(bytes);
    throw new Error('errors.unknownEncoding');
}
