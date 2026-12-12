import type { UserDocument } from '../../../types/user.js';
import type { PublicUser } from '../../../types/user.js';

export default (user: UserDocument): PublicUser => ({
    id: String(user._id),
    userNumber: user.userNumber,
    name: user.name,
    email: user.email,
});
