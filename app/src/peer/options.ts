import axios from "axios";
import { ONE_HOUR } from "@yacs/utils/time";
import type { PeerJSOption } from "peerjs";
import type { IIceServersResponse } from "@yacs/dto/events";
import { peerConfig } from "src/config";
import { once } from "src/helpers/once";

const ICE_CACHE_TTL = ONE_HOUR;

interface CachedIceServers {
  expiresAt: number;
  iceServers: RTCIceServer[];
}

let cached: CachedIceServers | undefined;

const fetchIceServers = once(async () => {
  const { data } = await axios.get<IIceServersResponse>("/api/calls/ice-servers");
  cached = { expiresAt: Date.now() + ICE_CACHE_TTL, iceServers: data.iceServers };
  return cached.iceServers;
});

async function getIceServers() {
  if (cached && cached.expiresAt > Date.now()) {
    return cached.iceServers;
  }
  try {
    return await fetchIceServers();
  } catch {
    return cached?.iceServers;
  }
}

export async function getPeerOptions(): Promise<PeerJSOption> {
  const iceServers = await getIceServers();
  return iceServers ? { ...peerConfig, config: { iceServers } } : peerConfig;
}
