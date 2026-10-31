export enum CallEvent {
  MAKE = "cm",
  DISCONNECT = "cd",
  CONNECT = "cc",
  ANSWER = "ca",
}

export interface IIceServer {
  urls: string | string[];
  username?: string;
  credential?: string;
}

export interface IIceServersResponse {
  iceServers: IIceServer[];
}
