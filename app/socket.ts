import io from "socket.io-client";
export let socket: any;

export const connect = (token: string) => {
    console.log('connecting');
    socket = io(`?token=${token}`);
    socket.on("connect", handleConnect);
};

const handleConnect = () => {
    console.log("connected");
}
