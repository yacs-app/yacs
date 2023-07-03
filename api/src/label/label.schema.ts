import { Schema, Document } from "mongoose";

export interface ILabel {
    name: string;
}

export type ILabelDocument = ILabel & Document;

export const labelSchema = new Schema<ILabel>(
    {
        name: String,
    },
    { timestamps: false }
);
