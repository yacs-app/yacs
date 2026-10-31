import axios, { AxiosError, type AxiosRequestConfig, type AxiosResponse } from "axios";
import { fromBinary, type DescMessage, type MessageShape } from "@bufbuild/protobuf";
import { PROTOBUF_CONTENT_TYPE } from "@yacs/dto/content-type";

export type ResponseMeta = Omit<AxiosResponse, "data">;

interface ErrorBody {
  message?: string;
}

function readErrorBody(data: unknown) {
  if (!(data instanceof ArrayBuffer)) {
    return data;
  }
  const text = new TextDecoder().decode(data);
  try {
    return JSON.parse(text) as ErrorBody;
  } catch {
    return text;
  }
}

export async function request<Schema extends DescMessage>(
  schema: Schema,
  options: AxiosRequestConfig = {},
): Promise<[MessageShape<Schema>, ResponseMeta]> {
  try {
    const { data, ...meta } = await axios<ArrayBuffer>({
      ...options,
      responseType: "arraybuffer",
      headers: { ...options.headers, Accept: PROTOBUF_CONTENT_TYPE },
    });
    return [fromBinary(schema, new Uint8Array(data)), meta];
  } catch (err) {
    if (err instanceof AxiosError && err.response) {
      err.response.data = readErrorBody(err.response.data);
    }
    throw err;
  }
}

request.get = function getRequest<Schema extends DescMessage>(url: string, schema: Schema, options: AxiosRequestConfig = {}) {
  return request(schema, { url, method: "GET", ...options });
};

export function errorMessage(err: unknown): string {
  if (err instanceof AxiosError) {
    const data: unknown = err.response?.data;
    if (typeof data === "string" && data) {
      return data;
    }
    if (data && typeof data === "object" && "message" in data && typeof data.message === "string") {
      return data.message;
    }
  }
  if (err && typeof err === "object" && "message" in err && typeof err.message === "string") {
    return err.message;
  }
  return String(err);
}
