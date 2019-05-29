"use strict";
var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : new P(function (resolve) { resolve(result.value); }).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g;
    return g = { next: verb(0), "throw": verb(1), "return": verb(2) }, typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (_) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var _this = this;
Object.defineProperty(exports, "__esModule", { value: true });
var User_1 = __importDefault(require("../models/User"));
var Conversation_1 = __importDefault(require("../models/Conversation"));
var Message_1 = __importDefault(require("../models/Message"));
var server_1 = require("../server");
exports.index = function (ctx) { return __awaiter(_this, void 0, void 0, function () {
    var user, rawConversation, conversations, _a, _b;
    var _this = this;
    return __generator(this, function (_c) {
        switch (_c.label) {
            case 0:
                user = ctx.state.user;
                return [4 /*yield*/, Conversation_1.default.find({
                        usersId: ctx.state.user._id
                    }).sort("-updatedAt")];
            case 1:
                rawConversation = _c.sent();
                conversations = rawConversation.map(function (conversation) { return __awaiter(_this, void 0, void 0, function () {
                    var out, recipientId, _a, _b;
                    return __generator(this, function (_c) {
                        switch (_c.label) {
                            case 0:
                                out = conversation.toObject();
                                recipientId = conversation.usersId.find(function (a) { return a.toString() !== user._id.toString(); });
                                if (!recipientId) return [3 /*break*/, 2];
                                _a = out;
                                return [4 /*yield*/, User_1.default.findById(recipientId)];
                            case 1:
                                _a.user = _c.sent();
                                _c.label = 2;
                            case 2:
                                _b = out;
                                return [4 /*yield*/, Message_1.default.find({ conversationId: conversation._id }).sort("-createdAt").limit(1)];
                            case 3:
                                _b.messages = _c.sent();
                                delete out.users_id;
                                return [2 /*return*/, out];
                        }
                    });
                }); });
                _a = ctx;
                _b = { count: rawConversation.length };
                return [4 /*yield*/, Promise.all(conversations)];
            case 2:
                _a.body = (_b.rows = _c.sent(), _b);
                return [2 /*return*/];
        }
    });
}); };
exports.create = function (ctx) { return __awaiter(_this, void 0, void 0, function () {
    var conversation;
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0: return [4 /*yield*/, Conversation_1.default.create({
                    usersId: [ctx.state.user._id],
                })];
            case 1:
                conversation = _a.sent();
                ctx.body = __assign({}, conversation.toObject(), { messages: [] });
                return [2 /*return*/];
        }
    });
}); };
exports.join = function (ctx) { return __awaiter(_this, void 0, void 0, function () {
    return __generator(this, function (_a) {
        ctx.body = "Join";
        return [2 /*return*/];
    });
}); };
exports.find = function (ctx) { return __awaiter(_this, void 0, void 0, function () {
    var conversation, userId, rawMessages, messages, recipientId, authorId, _a, _b, _c, _d, _e, _f;
    return __generator(this, function (_g) {
        switch (_g.label) {
            case 0: return [4 /*yield*/, Conversation_1.default.findById(ctx.params.conversation)];
            case 1:
                conversation = _g.sent();
                userId = ctx.state.user._id.toString();
                if (!conversation) {
                    return [2 /*return*/, ctx.throw(422, { message: "Invalid conversation" })];
                }
                return [4 /*yield*/, Message_1.default.find({ conversationId: conversation._id }).sort("-createdAt")];
            case 2:
                rawMessages = _g.sent();
                messages = rawMessages.map(function (message) {
                    if (message.userId.toString() === userId) {
                        return __assign({}, message.toObject(), { isAuthor: true });
                    }
                    return message;
                });
                conversation.usersId.forEach(function (uId) {
                    if (uId.toString() === userId) {
                        authorId = uId.toString();
                    }
                    else {
                        recipientId = uId.toString();
                    }
                });
                if (!recipientId) {
                    return [2 /*return*/, ctx.body = __assign({}, conversation.toObject(), { messages: messages })];
                }
                if (!!authorId) return [3 /*break*/, 5];
                if (conversation.usersId.length > 1) {
                    return [2 /*return*/, ctx.throw(422)];
                }
                conversation.usersId.push(ctx.state.user._id);
                return [4 /*yield*/, conversation.save()];
            case 3:
                _g.sent();
                server_1.io.to(recipientId).emit("join", conversation._id, ctx.state.user);
                _a = ctx;
                _b = [{}, conversation.toObject()];
                _c = {};
                return [4 /*yield*/, User_1.default.findById(recipientId)];
            case 4: return [2 /*return*/, _a.body = __assign.apply(void 0, _b.concat([(_c.user = _g.sent(), _c.messages = messages, _c)]))];
            case 5:
                _d = ctx;
                _e = [{}, conversation.toObject()];
                _f = {};
                return [4 /*yield*/, User_1.default.findById(recipientId)];
            case 6: return [2 /*return*/, _d.body = __assign.apply(void 0, _e.concat([(_f.user = _g.sent(), _f.messages = messages, _f)]))];
        }
    });
}); };
