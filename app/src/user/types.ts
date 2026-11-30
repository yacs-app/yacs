export interface IPhoto {
  thumb: string;
  large: string;
}
export interface IUser {
  _id: string;
  name: string;
  isOnline: boolean;
  lastSeen?: Date;
  avatar?: string;
  about?: string;
  photo?: IPhoto;
  label?: string[];
  distance?: number;
}
