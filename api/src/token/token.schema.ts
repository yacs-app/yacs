import mongoose, { Schema } from "mongoose";
import type { Document } from "mongoose";

import { v1 as uuid } from "uuid";
import { daily } from "../libs/scheduler";

export type Payload = Record<string, string>;

function randomID() {
    const token = uuid();
    return token.substring(0, token.indexOf("-"));
}

interface ITokenProps {
    _id: string;
    expiresAt: Date;
    payload: Payload;
}
const schema = new Schema<ITokenProps>(
    {
        _id: {
            type: String,
            default: randomID,
        },
        expiresAt: Date,
        payload: Schema.Types.Mixed,
    },
    {
        _id: false,
        timestamps: false,
    }
);
export class Token {
    static model = mongoose.model("token", schema);

    static async create(payload: Payload, expiresAt?: Date) {
        return new Token(
            await this.model.create({
                payload,
                expiresAt,
            })
        );
    }

    static async cleanup() {
        for await (const token of this.model.find({ expiresAt: { $lt: new Date() } })) {
            await token.remove();
        }
    }

    static async find(id: string) {
        const data = await this.model.findOne({
            _id: id,
        });
        if (!data) {
            return null;
        }
        if (data.expiresAt.getTime() < new Date().getTime()) {
            await data.remove();
            return null;
        }
        return new Token(data);
    }

    static async use(id: string): Promise<any> {
        const data = await this.find(id);
        if (!data) {
            return null;
        }
        const payload = data.payload;
        await data.remove();
        return payload;
    }

    constructor(public attributes: ITokenProps & Document) {}

    get id() {
        return this.attributes.id;
    }

    remove() {
        return this.attributes.remove();
    }

    get payload() {
        return this.attributes.payload;
    }
}

daily(() => {
    Token.cleanup();
});
