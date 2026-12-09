import { describe, expect, it } from 'vitest';
import {
  achatarRespostaBatch,
  idsDoChunk,
  type ReplayBatchResponse,
} from './replayBatch';

const ids = ['a', 'b', 'c', 'd', 'e'];

describe('idsDoChunk', () => {
  it('fatia na mesma ordem e deduplica como o servidor', () => {
    expect(idsDoChunk(['a', 'b', 'a', 'c'], 2, 0)).toEqual(['a', 'b']);
    expect(idsDoChunk(['a', 'b', 'a', 'c'], 2, 1)).toEqual(['c']);
  });
});

describe('achatarRespostaBatch', () => {
  it('junta os resultados por item de todos os lotes', () => {
    const resp: ReplayBatchResponse = {
      requestId: 'req-1',
      chunk_size: 3,
      aborted: false,
      abort_reason: null,
      batches: [
        {
          index: 0,
          size: 3,
          invoked: true,
          error: null,
          results: [
            { id: 'a', succeeded: true, status: 200, error: null },
            { id: 'b', succeeded: false, status: 500, error: 'boom' },
            { id: 'c', succeeded: true, status: 200, error: null },
          ],
        },
        {
          index: 1,
          size: 2,
          invoked: true,
          error: null,
          results: [
            { id: 'd', succeeded: true, status: 200, error: null },
            { id: 'e', succeeded: true, status: 200, error: null },
          ],
        },
      ],
    };
    const r = achatarRespostaBatch(resp, ids);
    expect(r.requestId).toBe('req-1');
    expect(r.results.map(x => x.id)).toEqual(ids);
    expect(r.results.filter(x => x.succeeded)).toHaveLength(4);
  });

  it('lote que falhou em bloco vira uma falha por ID do lote', () => {
    const resp: ReplayBatchResponse = {
      requestId: 'req-2',
      chunk_size: 3,
      aborted: false,
      abort_reason: null,
      batches: [
        {
          index: 0,
          size: 3,
          invoked: true,
          error: null,
          results: [
            { id: 'a', succeeded: true, status: 200, error: null },
            { id: 'b', succeeded: true, status: 200, error: null },
            { id: 'c', succeeded: true, status: 200, error: null },
          ],
        },
        { index: 1, size: 2, invoked: false, error: 'function unreachable', results: [] },
      ],
    };
    const r = achatarRespostaBatch(resp, ids);
    expect(r.results.filter(x => !x.succeeded)).toEqual([
      { id: 'd', succeeded: false, status: 0, error: 'function unreachable' },
      { id: 'e', succeeded: false, status: 0, error: 'function unreachable' },
    ]);
  });
});
