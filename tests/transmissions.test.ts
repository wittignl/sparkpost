import { expect, test, vi } from 'vitest';

import { SparkPost, addressToString, type CreateTransmission } from '../src';
import { mockRequest } from './mock-request';

const origin = 'https://example.test';

test('formats named, plain and missing addresses', () => {

    expect(addressToString({ name: 'Alex', email: 'alex@example.test' })).toBe('"Alex" <alex@example.test>');
    expect(addressToString({ email: 'alex@example.test' })).toBe('alex@example.test');
    expect(addressToString('alex@example.test')).toBe('alex@example.test');
    expect(addressToString(undefined)).toBeUndefined();
});

test('keeps the CC header readable for an address with a custom string tag', () => {

    const address = { email: 'cc@example.test', [Symbol.toStringTag]: 'Address' };
    expect(addressToString(address)).toBe('cc@example.test');
});

test('formats CC and BCC without changing the message and preserves partial acceptance', async () => {

    const client = new SparkPost('test-key', { origin });
    const message: CreateTransmission = {
        content: { from: 'sender@example.test', subject: 'Test', text: 'Hello' },
        recipients: [{ address: 'to@example.test' }],
        cc: [{ address: 'cc@example.test' }],
        bcc: [{ address: 'hidden@example.test' }]
    };
    const original = structuredClone(message);
    const response = { results: { total_accepted_recipients: 2, total_rejected_recipients: 1, id: 'batch' } };
    const requests = mockRequest(response);
    const callback = vi.fn();

    const result = await client.transmissions.send(message, { num_rcpt_errors: 1 }, callback);

    expect(result).toEqual(response);
    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith(null, result);
    expect(message).toEqual(original);
    expect(requests).toHaveLength(1);
    expect(requests[0]).toMatchObject({
        method: 'post', url: origin + '/api/v1/transmissions', params: { num_rcpt_errors: 1 }
    });
    expect(JSON.parse(requests[0]?.data)).toEqual({
        content: { ...message.content, headers: { CC: 'cc@example.test' } },
        recipients: [
            { address: { email: 'to@example.test' } },
            { address: { email: 'cc@example.test', header_to: 'to@example.test' } },
            { address: { email: 'hidden@example.test', header_to: 'to@example.test' } }
        ]
    });
});

test('accepts a callback as the second argument and leaves a stored list intact', async () => {

    const client = new SparkPost('test-key', { origin });
    const message = { content: { template_id: 'template' }, recipients: { list_id: 'list' } };
    const response = { results: { total_accepted_recipients: 1, total_rejected_recipients: 0, id: 'batch' } };
    const requests = mockRequest(response);
    const callback = vi.fn();

    await expect(client.transmissions.send(message, callback)).resolves.toEqual(response);
    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith(null, response);
    expect(requests[0]?.params).toEqual({});
    expect(JSON.parse(requests[0]?.data)).toEqual(message);
});
