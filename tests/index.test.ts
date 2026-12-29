import { expect, test } from 'vitest';

import { version } from '../package.json';
import { SparkPost, Transmissions } from '../src';

test('exports a client with the package version and transmissions API', () => {

    const client = new SparkPost('test-key');
    expect(client.version).toBe(version);
    expect(client.transmissions).toBeInstanceOf(Transmissions);
});
