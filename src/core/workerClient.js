let worker = null;
let sequence = 0;
const pending = new Map();

function ensureWorker() {
    if (worker) return worker;
    worker = new Worker(new URL('./pipeline.worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = (event) => {
        const message = event.data;
        const task = pending.get(message.id);
        if (!task) return;
        pending.delete(message.id);
        if (message.ok) {
            task.resolve(new Uint8Array(message.output));
        } else {
            task.reject(new Error(message.error));
        }
    };
    worker.onerror = () => {
        for (const task of pending.values()) task.reject(new Error('errors.workerFailed'));
        pending.clear();
        worker.terminate();
        worker = null;
    };
    return worker;
}

export function runOp(opId, direction, params, input) {
    return new Promise((resolve, reject) => {
        let current;
        try {
            current = ensureWorker();
        } catch (error) {
            reject(new Error('errors.workerFailed'));
            return;
        }
        const id = ++sequence;
        const copy = input.slice();
        let plainParams;
        try {
            plainParams = JSON.parse(JSON.stringify(params || {}));
        } catch (error) {
            plainParams = {};
        }
        pending.set(id, { resolve, reject });
        current.postMessage({
            id,
            opId,
            direction,
            params: plainParams,
            input: copy.buffer
        }, [copy.buffer]);
    });
}
