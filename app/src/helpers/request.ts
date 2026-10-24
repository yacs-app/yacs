import axios, { AxiosError, type AxiosRequestConfig, type AxiosResponse } from "axios";

function bufferToString(buff: ArrayBuffer) {
  const decoder = new TextDecoder();
  return decoder.decode(buff);
}
function isJSON(response: AxiosResponse<unknown, any>) {
  return String(response.headers["content-type"]).includes("applications/json");
}
function formatAxiosError(error: AxiosError) {
  const response = error.response;
  let message = error.message;
  if (response?.data && response.data instanceof ArrayBuffer) {
    message = bufferToString(response.data);
    if (isJSON(response)) {
      message = JSON.parse(message);
    }
    response.data = message;
  }

  return error;
}

export type MessageSchema<T> = {
  new (): T;
  decode: (data: Uint8Array) => T;
};

export async function request<T>(
  Transform: MessageSchema<T>,
  options: AxiosRequestConfig = {},
): Promise<[T, Omit<AxiosResponse, "data">]> {
  try {
    const { data, ...other } = await axios<Uint8Array>({
      ...options,
      responseType: "arraybuffer",
    });
    return [Transform.decode(new Uint8Array(data)), other];
  } catch (err) {
    if (err instanceof AxiosError) {
      throw formatAxiosError(err);
    }
    throw err;
  }
}

request.get = function getRequest<T>(url: string, Transform: MessageSchema<T>, options: AxiosRequestConfig = {}) {
  return request(Transform, { url, method: "GET", ...options });
};
