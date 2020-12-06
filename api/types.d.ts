/* eslint-disable */
import User, { IDevice } from "./models/User";
declare global {
	export namespace SocketIO {
		interface Socket {
			user: User,
			device: IDevice
		}
	}
}
