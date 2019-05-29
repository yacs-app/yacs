"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
var jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
var key = "lfsafsdafsda fjsdah fjiasilhf asjid";
exports.sign = function (data) {
    return jsonwebtoken_1.default.sign(data, key);
};
exports.verify = function (token) {
    return jsonwebtoken_1.default.verify(token, key);
};
