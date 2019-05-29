"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
var mongoose_1 = require("mongoose");
var schema = new mongoose_1.Schema({
    usersId: [mongoose_1.Schema.Types.ObjectId],
}, {
    timestamps: true
});
exports.default = mongoose_1.model("Conversation", schema);
