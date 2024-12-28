import axios, { type AxiosRequestConfig, type Method } from "axios";
import { type ISchema } from "@yacs/dto";

export async function request<T extends ISchema>(
  method: Method,
  url: string,
  Transform: (new () => T) & { decode: any },
  options: AxiosRequestConfig = {},
) {
  const { data, ...other } = await axios<T>({
    ...options,
    method,
    url,
    responseType: "arraybuffer",
  });
  return [Transform.decode(data) as T, other] as const;
}
