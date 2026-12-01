import { create, toBinary, toJson, type DescMessage, type MessageInitShape } from "@bufbuild/protobuf";
import { PROTOBUF_CONTENT_TYPE } from "@yacs/dto/http";
import type { Context } from "../koa";

/** Responds with protobuf when the client asks for it, protobuf JSON otherwise (handy with curl). */
export function respond<Schema extends DescMessage>(ctx: Context, schema: Schema, init: MessageInitShape<Schema>) {
  const message = create(schema, init);
  ctx.vary("Accept");
  if (ctx.accepts("json", PROTOBUF_CONTENT_TYPE) === PROTOBUF_CONTENT_TYPE) {
    ctx.type = PROTOBUF_CONTENT_TYPE;
    ctx.body = Buffer.from(toBinary(schema, message));
    return;
  }
  ctx.body = toJson(schema, message, { enumAsInteger: true });
}
