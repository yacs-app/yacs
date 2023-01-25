export interface IUser {
    _id: string;
    name: string;
    isOnline: boolean;
    lastSeen: Date;
    avatar?: string;
    about?: string;
    photo?: { thumb: string; large: string };
    label?: string[];
    distance?: number;
}
