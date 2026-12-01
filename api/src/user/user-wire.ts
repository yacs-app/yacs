import type { MessageInitShape } from "@bufbuild/protobuf";
import type { DeviceSchema, ProfileSchema, SessionSchema } from "@yacs/dto/proto/profile";
import type { PhotoSchema, UserSchema } from "@yacs/dto/proto/user";

type Nullable<T> = T | null | undefined;
type DateLike = Nullable<Date | string>;

export interface PlainPhoto {
  thumb?: string;
  large?: string;
}

export interface PlainUser {
  _id: unknown;
  name?: Nullable<string>;
  tmpName?: Nullable<string>;
  isOnline?: Nullable<boolean>;
  isGuest?: Nullable<boolean>;
  lastSeen?: DateLike;
  isPublic?: Nullable<boolean>;
  photo?: Nullable<PlainPhoto>;
  about?: Nullable<string>;
  label?: Nullable<string[]>;
}

export interface PlainProfile extends PlainUser {
  email?: Nullable<string>;
  username?: Nullable<string>;
  discover?: Nullable<{ enabled?: Nullable<boolean>; updatedAt?: DateLike }>;
  notificationSetting?: Nullable<{ message?: boolean; online?: boolean; accept?: boolean }>;
}

export interface PlainDevice {
  _id: unknown;
  notification?: unknown;
}

export interface PlainSession {
  user: PlainProfile;
  token?: Nullable<string>;
  device?: Nullable<PlainDevice>;
}

export function isoDate(value: DateLike) {
  if (value instanceof Date) {
    return value.toISOString();
  }
  return value ?? "";
}

function displayName(user: PlainUser) {
  return user.name || user.tmpName || "";
}

export function photoInit(photo: PlainPhoto): MessageInitShape<typeof PhotoSchema> {
  return { thumb: photo.thumb ?? "", large: photo.large ?? "" };
}

export function userInit(user: PlainUser, distance?: number): MessageInitShape<typeof UserSchema> {
  return {
    id: String(user._id),
    name: displayName(user),
    isOnline: user.isOnline ?? false,
    isGuest: user.isGuest ?? false,
    lastSeen: isoDate(user.lastSeen),
    isPublic: user.isPublic ?? false,
    photo: user.photo ? photoInit(user.photo) : undefined,
    about: user.about ?? undefined,
    label: user.label ?? [],
    distance,
  };
}

export function profileInit(user: PlainProfile): MessageInitShape<typeof ProfileSchema> {
  const { discover, notificationSetting } = user;
  return {
    id: String(user._id),
    name: displayName(user),
    isGuest: user.isGuest ?? false,
    isOnline: user.isOnline ?? false,
    lastSeen: isoDate(user.lastSeen),
    email: user.email ?? undefined,
    username: user.username ?? undefined,
    about: user.about ?? undefined,
    photo: user.photo ? photoInit(user.photo) : undefined,
    label: user.label ?? [],
    isPublic: user.isPublic ?? false,
    discover: discover ? { enabled: discover.enabled ?? false, updatedAt: isoDate(discover.updatedAt) } : undefined,
    notificationSetting: notificationSetting
      ? {
          message: notificationSetting.message ?? false,
          online: notificationSetting.online ?? false,
          accept: notificationSetting.accept ?? false,
        }
      : undefined,
  };
}

export function deviceInit(device: PlainDevice): MessageInitShape<typeof DeviceSchema> {
  return { id: String(device._id), notification: Boolean(device.notification) };
}

export function sessionInit({ user, token, device }: PlainSession): MessageInitShape<typeof SessionSchema> {
  return {
    user: profileInit(user),
    token: token ?? undefined,
    device: device ? deviceInit(device) : undefined,
  };
}
