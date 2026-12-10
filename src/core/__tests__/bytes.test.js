import { describe, expect, it } from 'vitest';
import {
    base64ToBytes,
    bytesToBase64,
    bytesToHex,
    hexToBytes,
    isValidUtf8,
    utf8Decode,
    utf8Encode
} from '../bytes.js';

describe('bytes', () => {
    it('Base64 往返', () => {
        const input = utf8Encode('你好, CryptoBox');
        expect(utf8Decode(base64ToBytes(bytesToBase64(input)))).toBe('你好, CryptoBox');
    });

    it('Hex 往返', () => {
        const input = utf8Encode('hello');
        expect(utf8Decode(hexToBytes(bytesToHex(input)))).toBe('hello');
    });

    it('空字节往返', () => {
        expect(base64ToBytes('')).toEqual(new Uint8Array(0));
        expect(hexToBytes('')).toEqual(new Uint8Array(0));
    });

    it('Hex 奇数长度报错', () => {
        expect(() => hexToBytes('abc')).toThrow('errors.invalidHex');
    });

    it('UTF-8 合法性判断', () => {
        expect(isValidUtf8(utf8Encode('中文'))).toBe(true);
        expect(isValidUtf8(new Uint8Array([0xff, 0xfe]))).toBe(false);
    });
});
