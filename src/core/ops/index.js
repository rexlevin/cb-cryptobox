import encodingOps from './encoding.js';
import cryptoOps from './crypto.js';
import hashOps from './hash.js';
import textOps from './text.js';
import toolOps from './tool.js';

const ALL_OPS = [
    ...encodingOps,
    ...cryptoOps,
    ...hashOps,
    ...textOps,
    ...toolOps
];

const OP_MAP = new Map();
for (const op of ALL_OPS) {
    if (OP_MAP.has(op.id)) throw new Error('errors.duplicateOp');
    OP_MAP.set(op.id, op);
}

export const CATEGORIES = [
    { id: 'encoding', name: { zh: '编码转换', en: 'Encoding' } },
    { id: 'crypto', name: { zh: '对称加密', en: 'Symmetric' } },
    { id: 'hash', name: { zh: '哈希', en: 'Hash' } },
    { id: 'text', name: { zh: '文本处理', en: 'Text' } },
    { id: 'tool', name: { zh: '实用工具', en: 'Utilities' } }
];

export function getOp(opId) {
    const op = OP_MAP.get(opId);
    if (!op) throw new Error('errors.unknownOp');
    return op;
}

export function listOps() {
    return ALL_OPS;
}

export function localized(value, locale) {
    if (!value) return '';
    const lang = String(locale || '').toLowerCase().startsWith('zh') ? 'zh' : 'en';
    return value[lang] || value.en || '';
}

export function listVariants(locale) {
    const result = [];
    for (const op of ALL_OPS) {
        result.push({
            key: op.id + ':forward',
            opId: op.id,
            direction: 'forward',
            category: op.category,
            name: localized(op.names.forward, locale),
            description: localized(op.description, locale)
        });
        if (op.reversible) {
            result.push({
                key: op.id + ':inverse',
                opId: op.id,
                direction: 'inverse',
                category: op.category,
                name: localized(op.names.inverse, locale),
                description: localized(op.description, locale)
            });
        }
    }
    return result;
}

export function defaultParams(op) {
    const result = {};
    for (const param of op.params) {
        result[param.key] = param.default;
    }
    return result;
}

export function secretParamKeys(op) {
    return op.params.filter((param) => param.secret).map((param) => param.key);
}
