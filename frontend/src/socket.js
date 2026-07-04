import { io } from "socket.io-client";

// One shared connection reused by any page that imports this file.
export const socket = io("http://localhost:5000", { autoConnect: true });
