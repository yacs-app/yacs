/* eslint-disable */
import User from "./models/User";
declare global {
	export namespace SocketIO {
		interface Socket {
			user: User
		}
	}
}
