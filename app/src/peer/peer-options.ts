import Axios from "axios";
import type { PeerJSOption } from "peerjs";
import type { IIceServersResponse } from "@yacs/dto/events";
import { peerConfig } from "src/config";

const ICE_CACHE_TTL = 60 * 60 * 1000;

interface CachedIceServers {
  expiresAt: number;
  iceServers: RTCIceServer[];
}

let cached: CachedIceServers | undefined;

async function getIceServers() {
  if (cached && cached.expiresAt > Date.now()) {
    return cached.iceServers;
  }
  try {
    const { data } = await Axios.get<IIceServersResponse>("/api/calls/ice-servers");
    cached = { expiresAt: Date.now() + ICE_CACHE_TTL, iceServers: data.iceServers };
    return cached.iceServers;
  } catch {
    return cached?.iceServers;
  }
}

export async function getPeerOptions(): Promise<PeerJSOption> {
  const iceServers = await getIceServers();
  return iceServers ? { ...peerConfig, config: { iceServers } } : peerConfig;
}
