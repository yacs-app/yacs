export interface IUser {
    _id: string;
    name: string;
    isOnline: boolean;
    lastSeen: Date;
    avatar?: string;
    photo?: { thumb: string; large: string };
}
