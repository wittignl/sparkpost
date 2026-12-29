import { SparkPost, type CreateTransmission, type TransmissionSendResults } from '@wittignl/sparkpost';

const client = new SparkPost('fixture');

export function send(message: CreateTransmission): Promise<{ results: TransmissionSendResults }> {
    return client.transmissions.send(message, (error, data) => {
        if (error) {
            throw error;
        }
        return data;
    });
}
