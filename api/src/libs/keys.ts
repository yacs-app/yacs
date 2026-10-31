import { createECDH, hkdfSync } from "crypto";
import { app } from "../config";

interface VapidKeys {
  publicKey: string;
  privateKey: string;
}

function derive(purpose: string, length = 32) {
  return Buffer.from(hkdfSync("sha256", app.key, "yacs", purpose, length));
}

function deriveVapidKeys(): VapidKeys {
  const privateKey = derive("web-push-vapid");
  const ecdh = createECDH("prime256v1");
  ecdh.setPrivateKey(privateKey);
  return {
    publicKey: ecdh.getPublicKey().toString("base64url"),
    privateKey: privateKey.toString("base64url"),
  };
}

export const vapidKeys = deriveVapidKeys();
