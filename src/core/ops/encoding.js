import {
    utf8Encode,
    utf8Decode,
    bytesToBase64,
    base64ToBytes,
    bytesToHex,
    hexToBytes
} from '../bytes.js';

function codePointToString(codePoint) {
    if (!Number.isFinite(codePoint) || codePoint < 0 || codePoint > 0x10ffff) return null;
    try {
        return String.fromCodePoint(codePoint);
    } catch (error) {
        return null;
    }
}

const HTML_NAMED_ENCODE = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
};

const HTML_NAMED_DECODE = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: "'"
};

function unicodeEncode(bytes) {
    let output = '';
    for (const char of utf8Decode(bytes)) {
        const codePoint = char.codePointAt(0);
        if (char === '\\') {
            output += '\\\\';
        } else if (codePoint >= 0x20 && codePoint <= 0x7e) {
            output += char;
        } else if (codePoint <= 0xffff) {
            output += '\\u' + codePoint.toString(16).padStart(4, '0');
        } else {
            output += '\\u{' + codePoint.toString(16) + '}';
        }
    }
    return utf8Encode(output);
}

function unicodeDecode(bytes) {
    const text = utf8Decode(bytes);
    let output = '';
    let index = 0;
    while (index < text.length) {
        if (text[index] === '\\' && text[index + 1] === '\\') {
            output += '\\';
            index += 2;
            continue;
        }
        if (text[index] === '\\' && text[index + 1] === 'u') {
            if (text[index + 2] === '{') {
                const end = text.indexOf('}', index + 3);
                if (end === -1) throw new Error('errors.invalidUnicode');
                const codePoint = parseInt(text.slice(index + 3, end), 16);
                const char = codePointToString(codePoint);
                if (char === null) throw new Error('errors.invalidUnicode');
                output += char;
                index = end + 1;
                continue;
            }
            const hex = text.slice(index + 2, index + 6);
            if (!/^[0-9a-fA-F]{4}$/.test(hex)) throw new Error('errors.invalidUnicode');
            output += String.fromCharCode(parseInt(hex, 16));
            index += 6;
            continue;
        }
        output += text[index];
        index += 1;
    }
    return utf8Encode(output);
}

function htmlEncode(bytes) {
    let output = '';
    for (const char of utf8Decode(bytes)) {
        if (HTML_NAMED_ENCODE[char]) {
            output += HTML_NAMED_ENCODE[char];
            continue;
        }
        const codePoint = char.codePointAt(0);
        if (codePoint < 0x80) {
            output += char;
        } else {
            output += '&#x' + codePoint.toString(16).toUpperCase() + ';';
        }
    }
    return utf8Encode(output);
}

function htmlDecode(bytes) {
    const text = utf8Decode(bytes);
    return utf8Encode(text.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (match, body) => {
        if (body[0] === '#') {
            const codePoint = body[1] === 'x' || body[1] === 'X'
                ? parseInt(body.slice(2), 16)
                : parseInt(body.slice(1), 10);
            const char = codePointToString(codePoint);
            return char === null ? match : char;
        }
        return HTML_NAMED_DECODE[body] || match;
    }));
}

export default [
    {
        id: 'base64',
        category: 'encoding',
        reversible: true,
        names: {
            forward: { zh: 'Base64 编码', en: 'Base64 Encode' },
            inverse: { zh: 'Base64 解码', en: 'Base64 Decode' }
        },
        description: { zh: '把字节编码为 Base64 文本', en: 'Encode bytes to Base64 text' },
        params: [],
        canInvert: () => true,
        forward: (bytes) => utf8Encode(bytesToBase64(bytes)),
        inverse: (bytes) => base64ToBytes(utf8Decode(bytes))
    },
    {
        id: 'base64url',
        category: 'encoding',
        reversible: true,
        names: {
            forward: { zh: 'Base64URL 编码', en: 'Base64URL Encode' },
            inverse: { zh: 'Base64URL 解码', en: 'Base64URL Decode' }
        },
        description: { zh: 'URL 安全字符集且不带填充的 Base64', en: 'Base64 with URL-safe alphabet and no padding' },
        params: [],
        canInvert: () => true,
        forward: (bytes) => utf8Encode(
            bytesToBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
        ),
        inverse: (bytes) => base64ToBytes(utf8Decode(bytes))
    },
    {
        id: 'hex',
        category: 'encoding',
        reversible: true,
        names: {
            forward: { zh: 'Hex 编码', en: 'Hex Encode' },
            inverse: { zh: 'Hex 解码', en: 'Hex Decode' }
        },
        description: { zh: '把字节编码为十六进制文本', en: 'Encode bytes to hexadecimal text' },
        params: [],
        canInvert: () => true,
        forward: (bytes) => utf8Encode(bytesToHex(bytes)),
        inverse: (bytes) => hexToBytes(utf8Decode(bytes))
    },
    {
        id: 'url',
        category: 'encoding',
        reversible: true,
        names: {
            forward: { zh: 'URL 编码', en: 'URL Encode' },
            inverse: { zh: 'URL 解码', en: 'URL Decode' }
        },
        description: { zh: '使用 encodeURIComponent 编码文本', en: 'Encode text with encodeURIComponent' },
        params: [],
        canInvert: () => true,
        forward: (bytes) => utf8Encode(encodeURIComponent(utf8Decode(bytes))),
        inverse: (bytes) => {
            try {
                return utf8Encode(decodeURIComponent(utf8Decode(bytes)));
            } catch (error) {
                throw new Error('errors.invalidUrl');
            }
        }
    },
    {
        id: 'unicode',
        category: 'encoding',
        reversible: true,
        names: {
            forward: { zh: 'Unicode 转义', en: 'Unicode Escape' },
            inverse: { zh: 'Unicode 还原', en: 'Unicode Unescape' }
        },
        description: { zh: '把非 ASCII 字符写为 \\uXXXX 或 \\u{XXXXX}', en: 'Write non-ASCII characters as \\uXXXX or \\u{XXXXX}' },
        params: [],
        canInvert: () => true,
        forward: unicodeEncode,
        inverse: unicodeDecode
    },
    {
        id: 'html',
        category: 'encoding',
        reversible: true,
        names: {
            forward: { zh: 'HTML 实体编码', en: 'HTML Entity Encode' },
            inverse: { zh: 'HTML 实体解码', en: 'HTML Entity Decode' }
        },
        description: { zh: '把特殊字符与非 ASCII 字符转为 HTML 实体', en: 'Convert special and non-ASCII characters to HTML entities' },
        params: [],
        canInvert: () => true,
        forward: htmlEncode,
        inverse: htmlDecode
    }
];
