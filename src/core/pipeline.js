import { getOp } from './ops/index.js';
import { isValidUtf8 } from './bytes.js';

function stepIsReversible(step) {
    if (!step.enabled) return true;
    try {
        const op = getOp(step.opId);
        return Boolean(op.reversible && op.canInvert(step.params));
    } catch (error) {
        return false;
    }
}

export function computeSegments(steps) {
    const segments = [];
    let start = 0;
    for (let i = 0; i < steps.length; i++) {
        if (!stepIsReversible(steps[i])) {
            segments.push({ start, end: i });
            start = i + 1;
        }
    }
    segments.push({ start, end: steps.length });
    return segments;
}

function findSegment(segments, index) {
    return segments.find((segment) => index >= segment.start && index <= segment.end) || segments[0];
}

function directionFor(step, backwards) {
    if (!backwards) return step.direction;
    return step.direction === 'forward' ? 'inverse' : 'forward';
}

function cloneCells(cells) {
    return cells.map((cell) => ({
        data: cell.data,
        display: cell.display,
        error: null,
        stale: false,
        truncated: cell.truncated
    }));
}

function updateDisplay(cell) {
    if (cell.display === 'utf8' && cell.data.length > 0 && !isValidUtf8(cell.data)) {
        cell.display = 'base64';
    }
}

async function runStep(step, bytes, backwards, runOp) {
    if (!step.enabled) return bytes.slice();
    return runOp(step.opId, directionFor(step, backwards), step.params, bytes);
}

export async function recomputeTab(tab, anchorIndex, runOp) {
    const steps = tab.steps.slice();
    const segments = computeSegments(steps);
    const segment = findSegment(segments, anchorIndex);
    const anchor = Math.min(segment.end, Math.max(segment.start, anchorIndex));
    const cells = cloneCells(tab.cells);

    cells[anchor].error = null;
    cells[anchor].stale = false;

    for (let i = anchor; i < segment.end; i++) {
        if (!cells[i + 1]) break;
        const step = steps[i];
        try {
            const output = await runStep(step, cells[i].data, false, runOp);
            cells[i + 1].data = output;
            cells[i + 1].error = null;
            cells[i + 1].stale = false;
            updateDisplay(cells[i + 1]);
        } catch (error) {
            cells[i + 1].error = error.message;
            for (let j = i + 1; j <= segment.end; j++) {
                if (cells[j]) cells[j].stale = true;
            }
            break;
        }
    }

    for (let i = anchor - 1; i >= segment.start; i--) {
        if (!cells[i]) break;
        const step = steps[i];
        try {
            const output = await runStep(step, cells[i + 1].data, true, runOp);
            cells[i].data = output;
            cells[i].error = null;
            cells[i].stale = false;
            updateDisplay(cells[i]);
        } catch (error) {
            cells[i].error = error.message;
            for (let j = segment.start; j <= i; j++) {
                if (cells[j]) cells[j].stale = true;
            }
            break;
        }
    }

    for (const other of segments) {
        if (other.start === segment.start && other.end === segment.end) continue;
        for (let i = other.start; i <= other.end; i++) {
            if (cells[i]) cells[i].stale = true;
        }
    }

    const anchors = { ...(tab.anchors || {}), [segment.start]: anchor };
    return { cells, anchors };
}

export async function recomputeAll(tab, runOp) {
    const steps = tab.steps.slice();
    const cells = cloneCells(tab.cells);
    for (let i = 0; i < steps.length; i++) {
        if (!cells[i + 1]) break;
        const step = steps[i];
        try {
            const output = await runStep(step, cells[i].data, false, runOp);
            cells[i + 1].data = output;
            cells[i + 1].error = null;
            cells[i + 1].stale = false;
            updateDisplay(cells[i + 1]);
        } catch (error) {
            cells[i + 1].error = error.message;
            for (let j = i + 1; j < cells.length; j++) cells[j].stale = true;
            break;
        }
    }
    return { cells, anchors: {} };
}
