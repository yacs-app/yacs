import mongoose from "mongoose";

const connection = process.env.MONGO_DB || "mongodb://localhost/yacs";
mongoose.connect(connection, { useNewUrlParser: true, useUnifiedTopology: true });
