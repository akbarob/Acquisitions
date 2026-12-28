import 'dotenv/config';
import arcjet, { shield, slidingWindow } from '@arcjet/node';

const key = process.env.ARCJET_KEY?.trim();

if (!key?.startsWith('ajkey_')) {
    throw new Error('ARCJET_KEY must contain an Arcjet actor key');
}

const aj = arcjet({
    key,
    rules: [
        shield({ mode: 'LIVE' }),
        slidingWindow({
            mode: 'LIVE',
            interval: 60,
            max: 100,
        }),
    ],
});

export default aj;
