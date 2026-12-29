import axios, { type InternalAxiosRequestConfig } from 'axios';
import { onTestFinished } from 'vitest';

export function mockRequest(data: unknown, status = 200) {

    const previous = axios.defaults.adapter;
    const requests: InternalAxiosRequestConfig[] = [];

    onTestFinished(() => {
        axios.defaults.adapter = previous;
    });

    axios.defaults.adapter = async config => {
        requests.push(config);
        if (data instanceof Error) {
            throw data;
        }
        return { config, data, status, statusText: 'Test response', headers: {} };
    };

    return requests;
}
