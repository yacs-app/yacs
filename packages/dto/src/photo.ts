import proto from "protobufjs/light.js";
const { Field, Message: Schema, Type } = proto;

@Type.d("Phone")
export class Photo extends Schema<Photo> {
    @Field.d(1, "string")
    thumb: string;

    @Field.d(2, "string")
    large: string;

    constructor(thumb: string, large: string) {
        super();
        this.thumb = thumb;
        this.large = large;
    }
}
