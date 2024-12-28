import pkg, { Message } from "protobufjs/light.js";
export type ISchema = Message;
export const { Message: Schema, Type, Field } = pkg;
