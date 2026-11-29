import { create, toBinary, toJson, type DescMessage, type MessageInitShape } from "@bufbuild/protobuf";
import { PROTOBUF_CONTENT_TYPE } from "@yacs/dto/http";
import type { Context } from "../koa";

export function respond<Schema extends DescMessage>(ctx: Context, schema: Schema, init: MessageInitShape<Schema>) {
  const message = create(schema, init);
  ctx.vary("Accept");
  if (ctx.accepts("json", PROTOBUF_CONTENT_TYPE) === PROTOBUF_CONTENT_TYPE) {
    ctx.type = PROTOBUF_CONTENT_TYPE;
    ctx.body = Buffer.from(toBinary(schema, message));
    return;
  }
  // Enums as numbers keep JSON identical to before enum fields existed (e.g. message status).
  ctx.body = toJson(schema, message, { enumAsInteger: true });
}
