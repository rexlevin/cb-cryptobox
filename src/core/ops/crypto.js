import CryptoJS from 'crypto-js';
import { parseByEncoding } from '../bytes.js';
import { bytesToWordArray, wordArrayToBytes } from '../wordarray.js';

function validatePkcs7(bytes, blockSize) {
    if (bytes.length === 0 || bytes.length % blockSize !== 0) {
        throw new Error('errors.cryptoFailed');
    }
    const padding = bytes[bytes.length - 1];
    if (padding < 1 || padding > blockSize) {
        throw new Error('errors.cryptoFailed');
    }
    for (let i = bytes.length - padding; i < bytes.length; i++) {
        if (bytes[i] !== padding) throw new Error('errors.cryptoFailed');
    }
}

function cryptoCipher(algo, blockSize, mode, padding, keyBytes, ivBytes, input, encrypt) {
    if (!encrypt && input.length % blockSize !== 0) {
        throw new Error('errors.cryptoFailed');
    }
    if (encrypt && padding === 'NoPadding' && input.length % blockSize !== 0) {
        throw new Error('errors.noPaddingLength');
    }
    const options = {
        mode: mode === 'ECB' ? CryptoJS.mode.ECB : CryptoJS.mode.CBC,
        padding: encrypt
            ? (padding === 'NoPadding' ? CryptoJS.pad.NoPadding : CryptoJS.pad.Pkcs7)
            : CryptoJS.pad.NoPadding
    };
    if (mode === 'CBC') options.iv = bytesToWordArray(ivBytes);
    const key = bytesToWordArray(keyBytes);
    if (encrypt) {
        const result = algo.encrypt(bytesToWordArray(input), key, options);
        return wordArrayToBytes(result.ciphertext);
    }
    const result = algo.decrypt(
        CryptoJS.lib.CipherParams.create({ ciphertext: bytesToWordArray(input) }),
        key,
        options
    );
    const output = wordArrayToBytes(result);
    if (padding === 'NoPadding') return output;
    validatePkcs7(output, blockSize);
    return output.slice(0, output.length - output[output.length - 1]);
}

async function aesWebCrypto(mode, keyBytes, ivBytes, input, encrypt) {
    if (!globalThis.crypto || !globalThis.crypto.subtle) {
        throw new Error('errors.webcryptoUnavailable');
    }
    const algorithm = mode === 'GCM'
        ? { name: 'AES-GCM', iv: ivBytes, tagLength: 128 }
        : { name: 'AES-CTR', counter: ivBytes, length: 128 };
    const key = await crypto.subtle.importKey(
        'raw',
        keyBytes,
        { name: algorithm.name },
        false,
        [encrypt ? 'encrypt' : 'decrypt']
    );
    try {
        const result = await crypto.subtle[encrypt ? 'encrypt' : 'decrypt'](algorithm, key, input);
        return new Uint8Array(result);
    } catch (error) {
        throw new Error(mode === 'GCM' ? 'errors.gcmAuthFailed' : 'errors.cryptoFailed');
    }
}

function readAesParams(params) {
    const key = parseByEncoding(String(params.key || ''), params.keyEncoding || 'utf8');
    if (key.length === 0) throw new Error('errors.noKey');
    if (![16, 24, 32].includes(key.length)) throw new Error('errors.aesKeyLength');
    const mode = params.mode || 'CBC';
    const iv = parseByEncoding(String(params.iv || ''), params.ivEncoding || 'utf8');
    if (mode !== 'ECB') {
        const expected = mode === 'GCM' ? 12 : 16;
        if (iv.length !== expected) throw new Error('errors.ivLength');
    }
    return { key, iv, mode };
}

function readDesParams(params, keyLength, ivLength) {
    const key = parseByEncoding(String(params.key || ''), params.keyEncoding || 'utf8');
    if (key.length === 0) throw new Error('errors.noKey');
    if (key.length !== keyLength) {
        throw new Error(keyLength === 8 ? 'errors.desKeyLength' : 'errors.tripledesKeyLength');
    }
    const mode = params.mode === 'ECB' ? 'ECB' : 'CBC';
    const iv = parseByEncoding(String(params.iv || ''), params.ivEncoding || 'utf8');
    if (mode === 'CBC' && iv.length !== ivLength) throw new Error('errors.ivLength');
    return { key, iv, mode };
}

const SHARED_KEY_PARAMS = [
    {
        key: 'key',
        type: 'text',
        secret: true,
        label: { zh: '密钥', en: 'Key' },
        placeholder: { zh: '输入密钥', en: 'Enter key' },
        default: ''
    },
    {
        key: 'keyEncoding',
        type: 'select',
        label: { zh: '密钥编码', en: 'Key Encoding' },
        options: [
            { value: 'utf8', label: { zh: 'UTF-8', en: 'UTF-8' } },
            { value: 'hex', label: { zh: 'Hex', en: 'Hex' } },
            { value: 'base64', label: { zh: 'Base64', en: 'Base64' } }
        ],
        default: 'utf8'
    },
    {
        key: 'iv',
        type: 'text',
        secret: false,
        label: { zh: 'IV / 计数器', en: 'IV / Counter' },
        placeholder: { zh: '输入 IV 或计数器', en: 'Enter IV or counter' },
        default: ''
    },
    {
        key: 'ivEncoding',
        type: 'select',
        label: { zh: 'IV 编码', en: 'IV Encoding' },
        options: [
            { value: 'utf8', label: { zh: 'UTF-8', en: 'UTF-8' } },
            { value: 'hex', label: { zh: 'Hex', en: 'Hex' } },
            { value: 'base64', label: { zh: 'Base64', en: 'Base64' } }
        ],
        default: 'utf8'
    }
];

function cryptoParams(modes) {
    return [
        {
            key: 'mode',
            type: 'select',
            label: { zh: '模式', en: 'Mode' },
            options: modes.map((mode) => ({ value: mode, label: { zh: mode, en: mode } })),
            default: modes[0]
        },
        {
            key: 'padding',
            type: 'select',
            label: { zh: '填充', en: 'Padding' },
            options: [
                { value: 'Pkcs7', label: { zh: 'PKCS7', en: 'PKCS7' } },
                { value: 'NoPadding', label: { zh: '不填充', en: 'No Padding' } }
            ],
            default: 'Pkcs7'
        },
        ...SHARED_KEY_PARAMS
    ];
}

export default [
    {
        id: 'aes',
        category: 'crypto',
        reversible: true,
        names: {
            forward: { zh: 'AES 加密', en: 'AES Encrypt' },
            inverse: { zh: 'AES 解密', en: 'AES Decrypt' }
        },
        description: { zh: 'AES 对称加密，支持 CBC、ECB、CTR、GCM', en: 'AES symmetric encryption with CBC, ECB, CTR, GCM' },
        params: cryptoParams(['CBC', 'ECB', 'CTR', 'GCM']),
        canInvert: (params) => Boolean(params.key && String(params.key).trim()),
        forward: async (bytes, params) => {
            const { key, iv, mode } = readAesParams(params);
            if (mode === 'CTR' || mode === 'GCM') return aesWebCrypto(mode, key, iv, bytes, true);
            return cryptoCipher(CryptoJS.AES, 16, mode, params.padding || 'Pkcs7', key, iv, bytes, true);
        },
        inverse: async (bytes, params) => {
            const { key, iv, mode } = readAesParams(params);
            if (mode === 'CTR' || mode === 'GCM') return aesWebCrypto(mode, key, iv, bytes, false);
            return cryptoCipher(CryptoJS.AES, 16, mode, params.padding || 'Pkcs7', key, iv, bytes, false);
        }
    },
    {
        id: 'des',
        category: 'crypto',
        reversible: true,
        names: {
            forward: { zh: 'DES 加密', en: 'DES Encrypt' },
            inverse: { zh: 'DES 解密', en: 'DES Decrypt' }
        },
        description: { zh: 'DES 对称加密，支持 CBC 与 ECB', en: 'DES symmetric encryption with CBC and ECB' },
        params: cryptoParams(['CBC', 'ECB']),
        canInvert: (params) => Boolean(params.key && String(params.key).trim()),
        forward: async (bytes, params) => {
            const { key, iv, mode } = readDesParams(params, 8, 8);
            return cryptoCipher(CryptoJS.DES, 8, mode, params.padding || 'Pkcs7', key, iv, bytes, true);
        },
        inverse: async (bytes, params) => {
            const { key, iv, mode } = readDesParams(params, 8, 8);
            return cryptoCipher(CryptoJS.DES, 8, mode, params.padding || 'Pkcs7', key, iv, bytes, false);
        }
    },
    {
        id: 'tripledes',
        category: 'crypto',
        reversible: true,
        names: {
            forward: { zh: '3DES 加密', en: '3DES Encrypt' },
            inverse: { zh: '3DES 解密', en: '3DES Decrypt' }
        },
        description: { zh: '3DES 对称加密，支持 CBC 与 ECB', en: '3DES symmetric encryption with CBC and ECB' },
        params: cryptoParams(['CBC', 'ECB']),
        canInvert: (params) => Boolean(params.key && String(params.key).trim()),
        forward: async (bytes, params) => {
            const { key, iv, mode } = readDesParams(params, 24, 8);
            return cryptoCipher(CryptoJS.TripleDES, 8, mode, params.padding || 'Pkcs7', key, iv, bytes, true);
        },
        inverse: async (bytes, params) => {
            const { key, iv, mode } = readDesParams(params, 24, 8);
            return cryptoCipher(CryptoJS.TripleDES, 8, mode, params.padding || 'Pkcs7', key, iv, bytes, false);
        }
    }
];
