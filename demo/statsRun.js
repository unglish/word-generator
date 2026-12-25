const WORDS_PER_BATCH = 5000; // a smaller sample is not worth loading a second worker for
const MOST_WORKERS = 4;
const READY_FILE_TIMEOUT_MS = 15_000;

/** What the Stats tab runs when it first opens. */
export const defaultSettings = {
    count: 200000,
    seedStart: 42,
    morphology: true,
    diagnostics: { enabled: false, traceSamplePercent: 10 },
};

/** The build counts these words ahead of time: one file for each position of the affix switch. */
export const readyFiles = {
    'statsReady.json': defaultSettings,
    'statsReadyNoAffixes.json': { ...defaultSettings, morphology: false },
};

const isObject = value => value !== null && typeof value === 'object';
const same = (a, b) => isObject(a) && isObject(b)
    ? Object.keys({ ...a, ...b }).every(key => same(a[key], b[key]))
    : a === b;

/**
 * How many workers a device gets: half its cores, and one for every 2 GB of memory, because each
 * worker holds its own copy of the generator. Only Chromium says how much memory there is.
 */
export const workersFor = ({ hardwareConcurrency: cores = 1, deviceMemory: gigabytes = 8 }) =>
    Math.max(1, Math.floor(Math.min(MOST_WORKERS, cores / 2, gigabytes / 2)));

/** The totals in a ready-made file, if `build` made it and it used exactly these settings. */
export const readyTotals = (file, build, settings) =>
    isObject(file) && file.build === build && same(file.settings, settings) ? file.totals : undefined;

/** Loads the file `scripts/build-demo-stats.mjs` made for `settings`. Resolves to undefined after any fault, or if it made none. */
export async function loadReadyFile(build, settings) {
    const name = Object.keys(readyFiles).find(key => same(readyFiles[key], settings));
    if (!name) return undefined;
    try {
        const response = await fetch(name + '?v=' + encodeURIComponent(build), { signal: AbortSignal.timeout(READY_FILE_TIMEOUT_MS) });
        return await response.json();
    } catch {
        return undefined;
    }
}

/**
 * Generates and counts the words in up to `workerCount` workers. Batches are added in
 * seed order, so every count and the order of its keys match a single pass over the words.
 *
 * @param {object} run
 * @param {typeof defaultSettings} run.settings sent to `statsWorker.js` with every batch
 * @param {number} run.workerCount
 * @param {(done: number) => void} run.onProgress
 * @param {(totals: Record<string, Record<string, number>>) => void} run.onDone
 * @param {() => void} run.onFail called once if a worker cannot load or throws
 * @returns {() => void} stops the run; nothing is called after that
 */
export function countInWorkers({ settings, workerCount, onProgress, onDone, onFail }) {
    const { count } = settings;
    const url = 'statsWorker.js?v=' + Date.now();
    const workers = [];
    const finished = new Map(); // batches that wait for an earlier one, by first word
    const totals = {};
    let running = true;
    let sent = 0;
    let added = 0;

    const stop = () => {
        running = false;
        workers.forEach(worker => worker.terminate());
    };

    const sendNext = worker => {
        if (sent >= count) return;
        const start = sent;
        sent = Math.min(start + WORDS_PER_BATCH, count);
        worker.postMessage({ ...settings, start, end: sent });
    };

    const addFinished = () => {
        while (finished.has(added)) {
            const { end, counts } = finished.get(added);
            finished.delete(added);
            for (const [name, batch] of Object.entries(counts)) {
                const total = totals[name] ??= {};
                for (const key in batch) total[key] = (total[key] || 0) + batch[key];
            }
            added = end;
        }
    };

    for (let i = 0; i < workerCount && sent < count; i++) {
        const worker = new Worker(url);
        workers.push(worker);
        worker.onmessage = ({ data }) => {
            if (!running) return;
            sendNext(worker);
            finished.set(data.start, data);
            addFinished();
            if (added < count) return onProgress(added);
            stop();
            onDone(totals);
        };
        worker.onerror = () => {
            if (!running) return;
            stop();
            onFail();
        };
        sendNext(worker);
    }
    return stop;
}
