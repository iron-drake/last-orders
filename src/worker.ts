import { openModelCache } from 'bitgpu/cache';
import { serveWorker } from 'bitgpu/worker/host';
serveWorker({ cache: openModelCache });
