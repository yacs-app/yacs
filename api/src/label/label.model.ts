import mongoose from "mongoose";
import { type ILabelDocument, labelSchema } from "./label.schema";

export class Label {
    static model = mongoose.model("Label", labelSchema);

    constructor(public readonly attributes: ILabelDocument) {}

    static async *findAll() {
        for await (const label of this.model.find({})) {
            yield new this(label);
        }
    }
}
