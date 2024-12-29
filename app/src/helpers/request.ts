import axios, { AxiosError, type AxiosRequestConfig, type AxiosResponse, type Method } from "axios";

function bufferToString(buff: ArrayBuffer) {
  const decoder = new TextDecoder();
  return decoder.decode(buff);
}

class RequestError extends AxiosError {
  static fromAxios(error: AxiosError) {
    const response = error.response;
    let message = error.message;
    if (response?.data && response.data instanceof ArrayBuffer) {
      message = bufferToString(response.data);
      response.data = message;
    }
    return new RequestError(message, error.code, error.config, response);
  }
}

export type MessageSchema<T> = {
  new (): T;
  decode: (data: Buffer) => T;
};

export async function request<T>(
  method: Method,
  url: string,
  Transform: MessageSchema<T>,
  options: AxiosRequestConfig = {},
): Promise<[T, Omit<AxiosResponse, "data">]> {
  try {
    const { data, ...other } = await axios<Uint8Array>({
      ...options,
      method,
      url,
      responseType: "arraybuffer",
    });
    return [Transform.decode(Buffer.from(data)), other];
  } catch (err) {
    if (err instanceof AxiosError) {
      throw RequestError.fromAxios(err);
    }
    throw err;
  }
}

request.get = function getRequest<T>(url: string, Transform: MessageSchema<T>, options: AxiosRequestConfig = {}) {
  return request("GET", url, Transform, options);
};
