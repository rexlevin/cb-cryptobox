import { utf8Encode, utf8Decode } from '../bytes.js';

function sortValue(value) {
    if (Array.isArray(value)) return value.map(sortValue);
    if (value && typeof value === 'object') {
        return Object.keys(value).sort().reduce((result, key) => {
            result[key] = sortValue(value[key]);
            return result;
        }, {});
    }
    return value;
}

function parseUrlParams(text) {
    const raw = text.trim();
    if (!raw) return {};
    let url;
    try {
        if (raw.includes('://')) {
            url = new URL(raw);
        } else if (raw.includes('?')) {
            url = new URL('http://local' + (raw.startsWith('/') ? raw : '/' + raw));
        } else if (raw.includes('=')) {
            url = new URL('http://local/?' + raw);
        } else {
            url = new URL(raw, 'http://local/');
        }
    } catch (error) {
        throw new Error('errors.invalidUrl');
    }
    const result = {};
    for (const [key, value] of url.searchParams) {
        if (result[key] === undefined) {
            result[key] = value;
        } else if (Array.isArray(result[key])) {
            result[key].push(value);
        } else {
            result[key] = [result[key], value];
        }
    }
    return result;
}

function pad(value) {
    return String(value).padStart(2, '0');
}

function formatLocalDate(date) {
    return [
        date.getFullYear(),
        pad(date.getMonth() + 1),
        pad(date.getDate())
    ].join('-') + ' ' + [
        pad(date.getHours()),
        pad(date.getMinutes()),
        pad(date.getSeconds())
    ].join(':');
}

export default [
    {
        id: 'json',
        category: 'tool',
        reversible: false,
        names: {
            forward: { zh: 'JSON 格式化/压缩', en: 'JSON Format/Compact' },
            inverse: { zh: 'JSON 格式化/压缩', en: 'JSON Format/Compact' }
        },
        description: { zh: '格式化或压缩 JSON 文本', en: 'Format or compact JSON text' },
        params: [
            {
                key: 'mode',
                type: 'select',
                label: { zh: '模式', en: 'Mode' },
                options: [
                    { value: 'format', label: { zh: '格式化', en: 'Format' } },
                    { value: 'compact', label: { zh: '压缩', en: 'Compact' } }
                ],
                default: 'format'
            },
            {
                key: 'indent',
                type: 'select',
                label: { zh: '缩进', en: 'Indent' },
                options: [
                    { value: 2, label: { zh: '2 空格', en: '2 Spaces' } },
                    { value: 4, label: { zh: '4 空格', en: '4 Spaces' } }
                ],
                default: 2
            },
            {
                key: 'sortKeys',
                type: 'switch',
                label: { zh: '键名排序', en: 'Sort Keys' },
                default: false
            }
        ],
        canInvert: () => false,
        forward: (bytes, params) => {
            let value;
            try {
                value = JSON.parse(utf8Decode(bytes));
            } catch (error) {
                throw new Error('errors.invalidJson');
            }
            if (params.sortKeys) value = sortValue(value);
            const output = params.mode === 'compact'
                ? JSON.stringify(value)
                : JSON.stringify(value, null, Number(params.indent) || 2);
            return utf8Encode(output);
        },
        inverse: () => {
            throw new Error('errors.notReversible');
        }
    },
    {
        id: 'urlparams',
        category: 'tool',
        reversible: false,
        names: {
            forward: { zh: 'URL 参数解析', en: 'URL Params Parse' },
            inverse: { zh: 'URL 参数解析', en: 'URL Params Parse' }
        },
        description: { zh: '解析 URL 或查询字符串并输出 JSON', en: 'Parse a URL or query string and output JSON' },
        params: [],
        canInvert: () => false,
        forward: (bytes) => utf8Encode(JSON.stringify(parseUrlParams(utf8Decode(bytes)), null, 2)),
        inverse: () => {
            throw new Error('errors.notReversible');
        }
    },
    {
        id: 'timestamp',
        category: 'tool',
        reversible: false,
        names: {
            forward: { zh: '时间戳转换', en: 'Timestamp Convert' },
            inverse: { zh: '时间戳转换', en: 'Timestamp Convert' }
        },
        description: { zh: '时间戳与日期时间互转', en: 'Convert between timestamp and date time' },
        params: [
            {
                key: 'mode',
                type: 'select',
                label: { zh: '方向', en: 'Direction' },
                options: [
                    { value: 'toDate', label: { zh: '时间戳转日期', en: 'Timestamp to Date' } },
                    { value: 'toTimestamp', label: { zh: '日期转时间戳', en: 'Date to Timestamp' } }
                ],
                default: 'toDate'
            },
            {
                key: 'unit',
                type: 'select',
                label: { zh: '单位', en: 'Unit' },
                options: [
                    { value: 'auto', label: { zh: '自动', en: 'Auto' } },
                    { value: 's', label: { zh: '秒', en: 'Seconds' } },
                    { value: 'ms', label: { zh: '毫秒', en: 'Milliseconds' } }
                ],
                default: 'auto'
            },
            {
                key: 'timezone',
                type: 'select',
                label: { zh: '时区', en: 'Timezone' },
                options: [
                    { value: 'local', label: { zh: '本地', en: 'Local' } },
                    { value: 'utc', label: { zh: 'UTC', en: 'UTC' } }
                ],
                default: 'local'
            }
        ],
        canInvert: () => false,
        forward: (bytes, params) => {
            const text = utf8Decode(bytes).trim();
            if (params.mode === 'toTimestamp') {
                const parsed = Date.parse(text);
                if (Number.isNaN(parsed)) throw new Error('errors.invalidDate');
                const value = params.unit === 's' ? Math.floor(parsed / 1000) : parsed;
                return utf8Encode(String(value));
            }
            if (!/^-?\d+$/.test(text)) throw new Error('errors.invalidTimestamp');
            let milliseconds;
            if (params.unit === 's') {
                milliseconds = Number(text) * 1000;
            } else if (params.unit === 'ms') {
                milliseconds = Number(text);
            } else {
                milliseconds = text.replace('-', '').length === 13 ? Number(text) : Number(text) * 1000;
            }
            const date = new Date(milliseconds);
            if (Number.isNaN(date.getTime())) throw new Error('errors.invalidTimestamp');
            const output = params.timezone === 'utc' ? date.toISOString() : formatLocalDate(date);
            return utf8Encode(output);
        },
        inverse: () => {
            throw new Error('errors.notReversible');
        }
    }
];
