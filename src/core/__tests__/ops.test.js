import { webcrypto } from 'node:crypto';
import { beforeAll, describe, expect, it } from 'vitest';
import { getOp } from '../ops/index.js';
import { utf8Decode, utf8Encode } from '../bytes.js';

beforeAll(() => {
    if (!globalThis.crypto) globalThis.crypto = webcrypto;
});

function paramsOf(opId, overrides) {
    const op = getOp(opId);
    const result = {};
    for (const param of op.params) result[param.key] = param.default;
    return { ...result, ...overrides };
}

async function roundTrip(opId, direction, overrides, text) {
    const op = getOp(opId);
    const params = paramsOf(opId, overrides);
    const encoded = await op.forward(utf8Encode(text), params);
    const decoded = await op.inverse(encoded, params);
    return utf8Decode(decoded);
}

describe('编码算子往返', () => {
    it('Base64', async () => {
        expect(await roundTrip('base64', 'forward', {}, 'hello')).toBe('hello');
    });

    it('Base64URL', async () => {
        expect(await roundTrip('base64url', 'forward', {}, '你好?')).toBe('你好?');
    });

    it('Hex', async () => {
        expect(await roundTrip('hex', 'forward', {}, 'hello')).toBe('hello');
    });

    it('URL', async () => {
        expect(await roundTrip('url', 'forward', {}, 'a=1&b=你好')).toBe('a=1&b=你好');
    });

    it('Unicode', async () => {
        expect(await roundTrip('unicode', 'forward', {}, '你好\\n')).toBe('你好\\n');
    });

    it('HTML', async () => {
        expect(await roundTrip('html', 'forward', {}, '<a>你好&</a>')).toBe('<a>你好&</a>');
    });
});

describe('对称加密往返', () => {
    it('AES-CBC', async () => {
        const result = await roundTrip('aes', 'forward', {
            mode: 'CBC',
            padding: 'Pkcs7',
            key: '0123456789abcdef',
            keyEncoding: 'utf8',
            iv: 'abcdef0123456789',
            ivEncoding: 'utf8'
        }, 'hello AES CBC');
        expect(result).toBe('hello AES CBC');
    });

    it('AES-CTR', async () => {
        const result = await roundTrip('aes', 'forward', {
            mode: 'CTR',
            key: '0123456789abcdef',
            keyEncoding: 'utf8',
            iv: 'abcdef0123456789',
            ivEncoding: 'utf8'
        }, 'hello AES CTR');
        expect(result).toBe('hello AES CTR');
    });

    it('AES-GCM', async () => {
        const result = await roundTrip('aes', 'forward', {
            mode: 'GCM',
            key: '0123456789abcdef',
            keyEncoding: 'utf8',
            iv: 'abcdef012345',
            ivEncoding: 'utf8'
        }, 'hello AES GCM');
        expect(result).toBe('hello AES GCM');
    });

    it('DES-CBC', async () => {
        const result = await roundTrip('des', 'forward', {
            mode: 'CBC',
            padding: 'Pkcs7',
            key: '12345678',
            keyEncoding: 'utf8',
            iv: '87654321',
            ivEncoding: 'utf8'
        }, 'hello DES');
        expect(result).toBe('hello DES');
    });

    it('3DES-CBC', async () => {
        const result = await roundTrip('tripledes', 'forward', {
            mode: 'CBC',
            padding: 'Pkcs7',
            key: '123456789012345678901234',
            keyEncoding: 'utf8',
            iv: '87654321',
            ivEncoding: 'utf8'
        }, 'hello 3DES');
        expect(result).toBe('hello 3DES');
    });

    it('XOR', async () => {
        const result = await roundTrip('xor', 'forward', {
            key: 'k',
            keyEncoding: 'utf8'
        }, 'hello XOR');
        expect(result).toBe('hello XOR');
    });
});

describe('哈希算子', () => {
    it('MD5', async () => {
        const op = getOp('md5');
        expect(utf8Decode(await op.forward(utf8Encode('abc'), paramsOf('md5'))))
            .toBe('900150983cd24fb0d6963f7d28e17f72');
    });

    it('SHA-256', async () => {
        const op = getOp('sha');
        expect(utf8Decode(await op.forward(utf8Encode('abc'), paramsOf('sha', { algorithm: 'SHA-256' }))))
            .toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    });

    it('HMAC-SHA256', async () => {
        const op = getOp('hmac');
        const output = await op.forward(
            utf8Encode('The quick brown fox jumps over the lazy dog'),
            paramsOf('hmac', { algorithm: 'SHA-256', key: 'key', keyEncoding: 'utf8' })
        );
        expect(utf8Decode(output)).toBe('f7bc83f430538424b13298e6aa6fb143ef4d59a14946175997479dbc2d1a3cd8');
    });
});
