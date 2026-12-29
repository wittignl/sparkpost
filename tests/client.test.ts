import { expect, test, vi } from 'vitest';

import { SparkPost } from '../src/client';
import { mockRequest } from './mock-request';

const origin = 'https://example.test';

test.each([
    ['reports', origin + '/api/v1/reports'],
    [origin + '/custom', origin + '/custom']
])('resolves %s without changing the caller’s URI', async (uri, url) => {

    const client = new SparkPost('test-key', { origin, headers: { 'X-Client': 'test' } });
    const requests = mockRequest({ results: [] });
    const options = { uri, qs: { limit: 3 } };

    await expect(client.get(options)).resolves.toEqual({ results: [] });
    expect(options.uri).toBe(uri);
    expect(requests).toHaveLength(1);
    const [request] = requests;
    expect(request).toMatchObject({ method: 'get', url, params: options.qs });
    expect(request?.data).toBeUndefined();
    expect(request?.headers.get('Authorization')).toBe('test-key');
    expect(request?.headers.get('X-Client')).toBe('test');
});

test.each([422, 503])('reports HTTP %i once to the callback and rejects with the same error', async status => {

    const client = new SparkPost('test-key', { origin });
    const errors = [{ message: 'Test failure' }];
    const requests = mockRequest({ errors }, status);
    const callback = vi.fn();

    const result = client.get({ uri: 'reports' }, callback);
    await expect(result).rejects.toMatchObject({ name: 'SparkPostError', statusCode: status, errors });
    expect(requests[0]?.validateStatus?.(status)).toBe(true);
    expect(callback).toHaveBeenCalledTimes(1);
    await expect(result).rejects.toBe(callback.mock.calls[0]?.[0]);
});

test('forwards a transport failure once without wrapping the error', async () => {

    const client = new SparkPost('test-key', { origin });
    const error = new Error('Connection interrupted');
    mockRequest(error);
    const callback = vi.fn();

    await expect(client.get({ uri: 'reports' }, callback)).rejects.toBe(error);
    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith(error);
});
