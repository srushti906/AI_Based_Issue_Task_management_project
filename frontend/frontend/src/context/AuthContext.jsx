
import { createContext, useState, useEffect } from "react";
import socket from "../socket";
export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {

  // const [user, setUser] = useState(null);
  const [user, setUser] = useState(() => {
  const storedUser = localStorage.getItem("user");
  return storedUser ? JSON.parse(storedUser) : null;
});

  // useEffect(() => {

  //   const storedUser = localStorage.getItem("user");

  //   if (storedUser) {
  //     setUser(JSON.parse(storedUser));
  //   }

  // }, []);
//   useEffect(() => {

//   const userId = user?._id;

//   if (userId) {
//     socket.emit("join", userId);
//     console.log("Joined socket room:", user._id);
//   }

// }, [user]);

// useEffect(() => {

//   if (!user?._id) return;

//   socket.on("connect", () => {

//     socket.emit("join", user._id);

//     console.log("Joined socket room:", user._id);

//   });

//   return () => {
//     socket.off("connect");
//   };

// }, [user]);
useEffect(() => {

  if (!user?.id) return;


  socket.auth = {
    userId: user.id.toString()
  };

  socket.connect();

  // socket.on("connect", () => {
  //   console.log("✅ SOCKET CONNECTED:", socket.id);
  // });

  // socket.on("connect_error", (err) => {
  //   console.log("❌ SOCKET ERROR:", err.message);
  // });

}, [user]);


  const login = (data) => {


    localStorage.setItem("token", data.token);
    localStorage.setItem("role", data.user.role);
      localStorage.setItem("user", JSON.stringify(data.user));
  
    setUser(data.user);
  };

  const logout = () => {

    localStorage.clear();

    setUser(null);
  };

  return (

    <AuthContext.Provider value={{ user, login, logout,setUser }}>

      {children}

    </AuthContext.Provider>

  );
};