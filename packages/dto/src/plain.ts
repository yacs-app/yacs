/**
 * A generated protobuf message type without protobuf-es bookkeeping fields, so
 * plain object literals satisfy it. Decoded messages still assign to it.
 */
export type Plain<T> = T extends Uint8Array
  ? T
  : T extends readonly (infer U)[]
    ? Plain<U>[]
    : T extends object
      ? { [K in keyof T as K extends "$typeName" | "$unknown" ? never : K]: Plain<T[K]> }
      : T;
