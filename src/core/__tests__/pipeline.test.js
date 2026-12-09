import { describe, expect, it } from 'vitest';
import { computeSegments, recomputeAll, recomputeTab } from '../pipeline.js';
import { getOp, defaultParams } from '../ops/index.js';
import { utf8Decode, utf8Encode } from '../bytes.js';

function cell(text) {
    return {
        data: utf8Encode(text),
        display: 'utf8',
        error: null,
        stale: false,
        truncated: false
    };
}

function step(opId, direction) {
    return {
        id: opId + ':' + direction,
        opId,
        direction,
        enabled: true,
        params: defaultParams(getOp(opId))
    };
}

async function runOp(opId, direction, params, input) {
    const op = getOp(opId);
    const handler = direction === 'inverse' ? op.inverse : op.forward;
    return handler(input, params);
}

function makeTab(text, steps) {
    const cells = [cell(text)];
    for (let i = 0; i < steps.length; i++) cells.push(cell(''));
    return { id: 'tab', title: '', cells, steps, anchors: {} };
}

describe('computeSegments', () => {
    it('不可逆步骤切段', () => {
        const tab = makeTab('hello', [step('base64', 'forward'), step('base64', 'forward'), step('md5', 'forward'), step('base64', 'forward')]);
        expect(computeSegments(tab.steps)).toEqual([
            { start: 0, end: 2 },
            { start: 3, end: 4 }
        ]);
    });

    it('禁用步骤不切段', () => {
        const tab = makeTab('hello', [step('base64', 'forward'), step('md5', 'forward')]);
        tab.steps[1].enabled = false;
        expect(computeSegments(tab.steps)).toEqual([{ start: 0, end: 2 }]);
    });

    it('缺密钥的 AES 切段', () => {
        const tab = makeTab('hello', [step('aes', 'forward')]);
        expect(computeSegments(tab.steps)).toEqual([
            { start: 0, end: 0 },
            { start: 1, end: 1 }
        ]);
    });
});

describe('recomputeTab', () => {
    it('从输入向右回算', async () => {
        const tab = makeTab('hello', [step('base64', 'forward'), step('base64', 'inverse')]);
        const result = await recomputeTab(tab, 0, runOp);
        expect(utf8Decode(result.cells[1].data)).toBe('aGVsbG8=');
        expect(utf8Decode(result.cells[2].data)).toBe('hello');
    });

    it('编辑中间格向左向右回算', async () => {
        const tab = makeTab('hello', [step('base64', 'forward'), step('base64', 'inverse')]);
        tab.cells[1] = cell('d29ybGQ=');
        const result = await recomputeTab(tab, 1, runOp);
        expect(utf8Decode(result.cells[0].data)).toBe('world');
        expect(utf8Decode(result.cells[2].data)).toBe('world');
    });

    it('不可逆段之外标记 stale', async () => {
        const tab = makeTab('hello', [step('base64', 'forward'), step('md5', 'forward'), step('base64', 'forward')]);
        tab.cells[2] = cell('5d41402abc4b2a76b9719d911017c592');
        const result = await recomputeTab(tab, 2, runOp);
        expect(result.cells[0].stale).toBe(true);
        expect(result.cells[1].stale).toBe(true);
        expect(result.cells[2].stale).toBe(false);
        expect(result.cells[3].stale).toBe(false);
    });
});

describe('recomputeAll', () => {
    it('从头执行所有步骤', async () => {
        const tab = makeTab('hello', [step('base64', 'forward'), step('md5', 'forward')]);
        const result = await recomputeAll(tab, runOp);
        expect(utf8Decode(result.cells[1].data)).toBe('aGVsbG8=');
        expect(utf8Decode(result.cells[2].data)).toBe('0733351879b2fa9bd05c7ca3061529c0');
    });
});
