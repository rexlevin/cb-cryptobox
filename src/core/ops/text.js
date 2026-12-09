import { parseByEncoding, utf8Encode, utf8Decode } from '../bytes.js';

function xorBytes(bytes, keyBytes) {
    if (keyBytes.length === 0) throw new Error('errors.noKey');
    const output = new Uint8Array(bytes.length);
    for (let i = 0; i < bytes.length; i++) {
        output[i] = bytes[i] ^ keyBytes[i % keyBytes.length];
    }
    return output;
}

function toTitleCase(text) {
    return text.replace(/(^|[\s\p{P}])(\p{L})/gu, (_match, prefix, letter) => prefix + letter.toUpperCase());
}

const KEY_ENCODING_OPTIONS = [
    { value: 'utf8', label: { zh: 'UTF-8', en: 'UTF-8' } },
    { value: 'hex', label: { zh: 'Hex', en: 'Hex' } },
    { value: 'base64', label: { zh: 'Base64', en: 'Base64' } }
];

export default [
    {
        id: 'xor',
        category: 'text',
        reversible: true,
        names: {
            forward: { zh: 'XOR 加密', en: 'XOR Encrypt' },
            inverse: { zh: 'XOR 解密', en: 'XOR Decrypt' }
        },
        description: { zh: '使用重复密钥对字节做异或', en: 'XOR bytes with a repeating key' },
        params: [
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
                options: KEY_ENCODING_OPTIONS,
                default: 'utf8'
            }
        ],
        canInvert: (params) => Boolean(params.key && String(params.key).trim()),
        forward: (bytes, params) => xorBytes(bytes, parseByEncoding(String(params.key || ''), params.keyEncoding || 'utf8')),
        inverse: (bytes, params) => xorBytes(bytes, parseByEncoding(String(params.key || ''), params.keyEncoding || 'utf8'))
    },
    {
        id: 'case',
        category: 'text',
        reversible: false,
        names: {
            forward: { zh: '大小写转换', en: 'Change Case' },
            inverse: { zh: '大小写转换', en: 'Change Case' }
        },
        description: { zh: '把文本转为大写、小写或首字母大写', en: 'Convert text to upper case, lower case, or title case' },
        params: [
            {
                key: 'mode',
                type: 'select',
                label: { zh: '模式', en: 'Mode' },
                options: [
                    { value: 'upper', label: { zh: '全部大写', en: 'Upper Case' } },
                    { value: 'lower', label: { zh: '全部小写', en: 'Lower Case' } },
                    { value: 'title', label: { zh: '首字母大写', en: 'Title Case' } }
                ],
                default: 'upper'
            }
        ],
        canInvert: () => false,
        forward: (bytes, params) => {
            const text = utf8Decode(bytes);
            if (params.mode === 'lower') return utf8Encode(text.toLowerCase());
            if (params.mode === 'title') return utf8Encode(toTitleCase(text));
            return utf8Encode(text.toUpperCase());
        },
        inverse: () => {
            throw new Error('errors.notReversible');
        }
    },
    {
        id: 'trim',
        category: 'text',
        reversible: false,
        names: {
            forward: { zh: '去除空白', en: 'Trim Whitespace' },
            inverse: { zh: '去除空白', en: 'Trim Whitespace' }
        },
        description: { zh: '去除两端、左侧、右侧或全部空白', en: 'Remove whitespace from both ends, start, end, or everywhere' },
        params: [
            {
                key: 'mode',
                type: 'select',
                label: { zh: '模式', en: 'Mode' },
                options: [
                    { value: 'both', label: { zh: '两端', en: 'Both Ends' } },
                    { value: 'start', label: { zh: '左侧', en: 'Start' } },
                    { value: 'end', label: { zh: '右侧', en: 'End' } },
                    { value: 'all', label: { zh: '全部', en: 'All' } }
                ],
                default: 'both'
            }
        ],
        canInvert: () => false,
        forward: (bytes, params) => {
            const text = utf8Decode(bytes);
            if (params.mode === 'start') return utf8Encode(text.replace(/^\s+/, ''));
            if (params.mode === 'end') return utf8Encode(text.replace(/\s+$/, ''));
            if (params.mode === 'all') return utf8Encode(text.replace(/\s+/g, ''));
            return utf8Encode(text.trim());
        },
        inverse: () => {
            throw new Error('errors.notReversible');
        }
    },
    {
        id: 'lines',
        category: 'text',
        reversible: false,
        names: {
            forward: { zh: '按行处理', en: 'Line Processing' },
            inverse: { zh: '按行处理', en: 'Line Processing' }
        },
        description: { zh: '按行去重、排序、去除行首行尾空白', en: 'Deduplicate, sort, and trim lines' },
        params: [
            {
                key: 'dedupe',
                type: 'switch',
                label: { zh: '去重', en: 'Deduplicate' },
                default: true
            },
            {
                key: 'sort',
                type: 'select',
                label: { zh: '排序', en: 'Sort' },
                options: [
                    { value: 'none', label: { zh: '不排序', en: 'None' } },
                    { value: 'asc', label: { zh: '升序', en: 'Ascending' } },
                    { value: 'desc', label: { zh: '降序', en: 'Descending' } }
                ],
                default: 'none'
            },
            {
                key: 'trimLines',
                type: 'switch',
                label: { zh: '去除行首尾空白', en: 'Trim Lines' },
                default: true
            }
        ],
        canInvert: () => false,
        forward: (bytes, params) => {
            let lines = utf8Decode(bytes).split('\n');
            if (params.trimLines) lines = lines.map((line) => line.trim());
            if (params.dedupe) lines = Array.from(new Set(lines));
            if (params.sort === 'asc') lines.sort((a, b) => a.localeCompare(b));
            if (params.sort === 'desc') lines.sort((a, b) => b.localeCompare(a));
            return utf8Encode(lines.join('\n'));
        },
        inverse: () => {
            throw new Error('errors.notReversible');
        }
    },
    {
        id: 'regex',
        category: 'text',
        reversible: false,
        names: {
            forward: { zh: '正则替换', en: 'Regex Replace' },
            inverse: { zh: '正则替换', en: 'Regex Replace' }
        },
        description: { zh: '使用正则表达式替换文本', en: 'Replace text with a regular expression' },
        params: [
            {
                key: 'pattern',
                type: 'text',
                label: { zh: '表达式', en: 'Pattern' },
                placeholder: { zh: '输入正则表达式', en: 'Enter regular expression' },
                default: ''
            },
            {
                key: 'flags',
                type: 'text',
                label: { zh: '标志', en: 'Flags' },
                placeholder: { zh: 'g', en: 'g' },
                default: 'g'
            },
            {
                key: 'replacement',
                type: 'text',
                label: { zh: '替换为', en: 'Replacement' },
                placeholder: { zh: '输入替换内容', en: 'Enter replacement' },
                default: ''
            }
        ],
        canInvert: () => false,
        forward: (bytes, params) => {
            try {
                const regex = new RegExp(String(params.pattern || ''), String(params.flags || ''));
                return utf8Encode(utf8Decode(bytes).replace(regex, String(params.replacement || '')));
            } catch (error) {
                throw new Error('errors.invalidRegex');
            }
        },
        inverse: () => {
            throw new Error('errors.notReversible');
        }
    }
];
