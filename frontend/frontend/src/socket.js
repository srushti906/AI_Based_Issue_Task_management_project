// import { io } from "socket.io-client";

// // const socket = io("http://localhost:5000");
// const socket = io("http://localhost:5000", {
//   auth: {
//     userId: localStorage.getItem("user") // 🔥 CRITICAL
//   }
// });

// export default socket;
import { io } from "socket.io-client";

const socket = io("http://localhost:5000", {
  autoConnect: false,
    transports: ["websocket"] // 🔥 force websocket // 🔥 important
});

export default socket;