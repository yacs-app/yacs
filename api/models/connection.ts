import mongoose from "mongoose";
import { database } from "../config";

mongoose.connect(database.mongo, { useNewUrlParser: true, useUnifiedTopology: true });
