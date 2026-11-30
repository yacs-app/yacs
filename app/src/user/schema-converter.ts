import type { Photo, User } from "@yacs/dto/proto/user";
import type { Profile, Session } from "@yacs/dto/proto/profile";
import { subMonths } from "date-fns";
import type { IAuthResponse } from "src/auth/service";
import type { IProfile } from "src/profile/types";
import type { IPhoto, IUser } from "./types";

/** Proto strings default to "", and `new Date("")` is an Invalid Date that still reads as truthy. */
function optionalDate(value: string) {
  return value ? new Date(value) : undefined;
}

export function photoSchemaToPhoto(photo: Photo): IPhoto {
  return { thumb: photo.thumb, large: photo.large };
}

export function userSchemaToUser(user: User): IUser {
  return {
    _id: user.id,
    name: user.name,
    isOnline: user.isOnline,
    lastSeen: optionalDate(user.lastSeen),
    avatar: user.photo?.thumb,
    about: user.about,
    photo: user.photo ? photoSchemaToPhoto(user.photo) : undefined,
    label: user.label,
    distance: user.distance,
  };
}

export function profileSchemaToProfile(profile: Profile): IProfile {
  return {
    _id: profile.id,
    name: profile.name,
    isGuest: profile.isGuest,
    isOnline: profile.isOnline,
    lastSeen: optionalDate(profile.lastSeen),
    email: profile.email,
    username: profile.username,
    about: profile.about,
    avatar: profile.photo?.thumb,
    photo: profile.photo ? photoSchemaToPhoto(profile.photo) : undefined,
    label: profile.label,
    isPublic: profile.isPublic,
    // Accounts that never enabled discovery have no setting; treat them as stale so it reads as off.
    discover: profile.discover
      ? { enabled: profile.discover.enabled, updatedAt: new Date(profile.discover.updatedAt) }
      : { enabled: false, updatedAt: subMonths(new Date(), 1) },
    notificationSetting: profile.notificationSetting
      ? {
          message: profile.notificationSetting.message,
          online: profile.notificationSetting.online,
          accept: profile.notificationSetting.accept,
        }
      : undefined,
  };
}

export function sessionSchemaToAuth(session: Session): IAuthResponse {
  if (!session.user || !session.device) {
    throw new Error("Incomplete session from server");
  }
  return {
    token: session.token ?? "",
    user: profileSchemaToProfile(session.user),
    device: { _id: session.device.id, notification: session.device.notification },
  };
}
