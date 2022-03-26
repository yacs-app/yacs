/* eslint-disable */
import type User, { IDevice } from "./models/User";
declare global {
    interface Socket {
        user: User;
        device: IDevice;
    }
}
