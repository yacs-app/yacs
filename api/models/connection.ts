import mongoose from "mongoose";
const connection = process.env.MONGO_DB || "mongodb://localhost/yacs";
console.log("Connecting to db: ", connection);
mongoose.connect(connection, { useNewUrlParser: true });
