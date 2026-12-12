import type { ObjectId } from 'mongodb';

export type TeamRole = 'owner' | 'member';

export interface TeamMemberDocument {
    userId: ObjectId;
    role: TeamRole;
    joinedAt: Date;
}

export interface TeamDocument {
    _id: string;
    name: string;
    ownerId: ObjectId;
    members: TeamMemberDocument[];
    createdAt: Date;
    updatedAt: Date;
    version: number;
}

export interface TeamMemberResponse {
    userId: string;
    userNumber: number;
    name: string;
    email: string;
    role: TeamRole;
    joinedAt: string;
}

export interface TeamResponse {
    id: string;
    name: string;
    ownerId: string;
    members: TeamMemberResponse[];
    createdAt: string;
    updatedAt: string;
    version: number;
}

export interface TeamInput {
    name: string;
}

export interface TeamUpdateInput {
    name: string;
    version: number;
}
