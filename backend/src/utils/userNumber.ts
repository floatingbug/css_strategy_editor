import { randomInt } from 'node:crypto';

export default function generateUserNumber(): number {
    return randomInt(100_000, 1_000_000);
}
