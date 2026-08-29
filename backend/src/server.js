// require("dotenv").config();
// const express = require("express");
// const cors = require("cors");
// const http = require("http");
// const { Server } = require("socket.io");
// require("dotenv").config();

// const connectDB = require("./config/db");

// const authRoutes = require("./routes/auth.routes");
// const userRoutes = require("./routes/user.routes");
// const projectRoutes = require("./routes/project.routes");
// const taskRoutes = require("./routes/task.routes");
// const issueRoutes = require("./routes/issue.routes");
// const commentRoutes=require("./routes/commentroutes");
// const notificationRoutes=require("./routes/notification.routes");
// const app = express();
// const server = http.createServer(app);

// const io = new Server(server, {
//   cors: {
//     origin: "http://localhost:5173",
//     methods: ["GET","POST"]
//   }
// });

// app.set("io", io);

// io.on("connection", (socket) => {

//   console.log("User connected:", socket.id);

//   socket.on("join", (userId) => {
//     socket.join(userId);
//   });

//   socket.on("disconnect", () => {
//     console.log("User disconnected");
//   });

// });
// connectDB();

// app.use(cors());
// app.use(express.json());
// app.use("/api/notifications", notificationRoutes);
// app.use("/api/auth", authRoutes);
// app.use("/api/users", userRoutes);
// app.use("/api/projects", projectRoutes);
// app.use("/api/tasks", taskRoutes);
// app.use("/api/issues", issueRoutes);
// app.use("/api/comments", commentRoutes);
// app.use("/api/ai", require("./routes/ai.routes"));
// app.use("/api/analytics", require("./routes/analytics.routes"));
// app.listen(process.env.PORT, () =>
//   console.log(`Server running on ${process.env.PORT}`)
// );


require("dotenv").config();
const express = require("express");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");

const connectDB = require("./config/db");

const authRoutes = require("./routes/auth.routes");
const userRoutes = require("./routes/user.routes");
const projectRoutes = require("./routes/project.routes");
const taskRoutes = require("./routes/task.routes");
const issueRoutes = require("./routes/issue.routes");
const commentRoutes = require("./routes/commentroutes");
const notificationRoutes = require("./routes/notification.routes");

const app = express();
const server = http.createServer(app);

// Socket setup
const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"]
  }
});

app.set("io", io);

// io.on("connection", (socket) => {

//    console.log("User connected:", socket.id);

//   socket.on("join", (userId) => {
//     socket.join(userId.toString());
//        console.log("User joined room:", userId);
//   });

//   socket.on("disconnect", () => {
//     // console.log("User disconnected");
//   });

// });

io.on("connection", (socket) => {

  let userId = socket.handshake.auth?.userId;

  // 🛡️ handle wrong format (just in case)
  if (typeof userId === "object" && userId?.id) {
    userId = userId.id;
  }


  if (userId) {
    socket.join(userId.toString());
  } 

});
connectDB();

app.use(cors());
app.use(express.json());

// routes
app.use("/api/notifications", notificationRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/issues", issueRoutes);
app.use("/api/comments", commentRoutes);
app.use("/api/ai", require("./routes/ai.routes"));
app.use("/api/analytics", require("./routes/analytics.routes"));
app.use("/uploads", express.static("uploads"));
// start server
server.listen(process.env.PORT, () =>
  console.log(`Server running on ${process.env.PORT}`)
);