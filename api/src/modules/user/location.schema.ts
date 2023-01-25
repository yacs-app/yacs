import { Schema } from "mongoose";

export interface IGeoLocation {
    type: "Point";
    coordinates: [number, number];
}
export const locationSchema = new Schema(
    {
        type: { type: String, enum: ["Point"], default: "Point" },
        coordinates: {
            type: [Number],
            required: true,
        },
    },
    { id: false, _id: false }
);
