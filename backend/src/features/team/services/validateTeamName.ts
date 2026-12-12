import { AppError } from '../../../types/errors.js';

export default function validateTeamName(name: string): string {
    const value = name.trim();

    if (!value) {
        throw new AppError(400, 'name darf nicht leer sein');
    }

    return value;
}
