const TOKEN_BYTES = 32;
const UNIQUE_ID_BYTES = 4;

export type IdTaken = (id: string) => Promise<boolean>;

function toBase64Url(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function random(length: number): Uint8Array {
  return globalThis.crypto.getRandomValues(new Uint8Array(length));
}

export namespace random {
  export function hex(byteLength: number): string {
    return Array.from(random(byteLength), (byte) => byte.toString(16).padStart(2, "0")).join("");
  }

  export function token(byteLength = TOKEN_BYTES): string {
    return toBase64Url(random(byteLength));
  }

  export async function uniqId(isTaken: IdTaken): Promise<string> {
    const id = hex(UNIQUE_ID_BYTES);
    return (await isTaken(id)) ? uniqId(isTaken) : id;
  }
}
