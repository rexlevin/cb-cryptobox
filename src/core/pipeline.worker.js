import { getOp } from './ops/index.js';

self.onmessage = async (event) => {
    const { id, opId, direction, params, input } = event.data;
    try {
        const op = getOp(opId);
        const handler = direction === 'inverse' ? op.inverse : op.forward;
        const output = await handler(new Uint8Array(input), params);
        const bytes = output instanceof Uint8Array ? output.slice() : new Uint8Array(output);
        self.postMessage({ id, ok: true, output: bytes.buffer }, [bytes.buffer]);
    } catch (error) {
        self.postMessage({
            id,
            ok: false,
            error: error && error.message ? error.message : 'errors.unknown'
        });
    }
};
