import CryptoJS from 'crypto-js';
import { parseByEncoding, utf8Encode } from '../bytes.js';
import { bytesToWordArray } from '../wordarray.js';

const SHA_ALGORITHMS = {
    'SHA-1': CryptoJS.SHA1,
    'SHA-256': CryptoJS.SHA256,
    'SHA-512': CryptoJS.SHA512
};

const HMAC_ALGORITHMS = {
    'SHA-1': CryptoJS.HmacSHA1,
    'SHA-256': CryptoJS.HmacSHA256,
    'SHA-512': CryptoJS.HmacSHA512
};

function digestToBytes(wordArray) {
    return utf8Encode(wordArray.toString(CryptoJS.enc.Hex));
}

function shaParams() {
    return [
        {
            key: 'algorithm',
            type: 'select',
            label: { zh: '算法', en: 'Algorithm' },
            options: [
                { value: 'SHA-1', label: { zh: 'SHA-1', en: 'SHA-1' } },
                { value: 'SHA-256', label: { zh: 'SHA-256', en: 'SHA-256' } },
                { value: 'SHA-512', label: { zh: 'SHA-512', en: 'SHA-512' } }
            ],
            default: 'SHA-256'
        }
    ];
}

function hmacParams() {
    return [
        {
            key: 'algorithm',
            type: 'select',
            label: { zh: '算法', en: 'Algorithm' },
            options: [
                { value: 'SHA-1', label: { zh: 'SHA-1', en: 'SHA-1' } },
                { value: 'SHA-256', label: { zh: 'SHA-256', en: 'SHA-256' } },
                { value: 'SHA-512', label: { zh: 'SHA-512', en: 'SHA-512' } }
            ],
            default: 'SHA-256'
        },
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
        }
    ];
}

export default [
    {
        id: 'md5',
        category: 'hash',
        reversible: false,
        names: {
            forward: { zh: 'MD5', en: 'MD5' },
            inverse: { zh: 'MD5', en: 'MD5' }
        },
        description: { zh: '计算 MD5 摘要，输出十六进制文本', en: 'Compute MD5 digest as hexadecimal text' },
        params: [],
        canInvert: () => false,
        forward: (bytes) => digestToBytes(CryptoJS.MD5(bytesToWordArray(bytes))),
        inverse: () => {
            throw new Error('errors.notReversible');
        }
    },
    {
        id: 'sha',
        category: 'hash',
        reversible: false,
        names: {
            forward: { zh: 'SHA 哈希', en: 'SHA Hash' },
            inverse: { zh: 'SHA 哈希', en: 'SHA Hash' }
        },
        description: { zh: '计算 SHA-1、SHA-256、SHA-512 摘要', en: 'Compute SHA-1, SHA-256, SHA-512 digest' },
        params: shaParams(),
        canInvert: () => false,
        forward: (bytes, params) => {
            const algorithm = SHA_ALGORITHMS[params.algorithm || 'SHA-256'];
            if (!algorithm) throw new Error('errors.unknownAlgorithm');
            return digestToBytes(algorithm(bytesToWordArray(bytes)));
        },
        inverse: () => {
            throw new Error('errors.notReversible');
        }
    },
    {
        id: 'hmac',
        category: 'hash',
        reversible: false,
        names: {
            forward: { zh: 'HMAC', en: 'HMAC' },
            inverse: { zh: 'HMAC', en: 'HMAC' }
        },
        description: { zh: '使用密钥计算 HMAC 摘要', en: 'Compute HMAC digest with a key' },
        params: hmacParams(),
        canInvert: () => false,
        forward: (bytes, params) => {
            const algorithm = HMAC_ALGORITHMS[params.algorithm || 'SHA-256'];
            if (!algorithm) throw new Error('errors.unknownAlgorithm');
            const key = parseByEncoding(String(params.key || ''), params.keyEncoding || 'utf8');
            if (key.length === 0) throw new Error('errors.noKey');
            return digestToBytes(algorithm(bytesToWordArray(bytes), bytesToWordArray(key)));
        },
        inverse: () => {
            throw new Error('errors.notReversible');
        }
    }
];
