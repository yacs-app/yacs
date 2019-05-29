"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
var mongoose_1 = __importDefault(require("mongoose"));
var connection = process.env.MONGO_DB || "mongodb://localhost/yacs";
console.log("Connecting to db: ", connection);
mongoose_1.default.connect(connection, { useNewUrlParser: true });
