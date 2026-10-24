type RouteParams = Record<string, string | undefined>;

export interface ConversationParams extends RouteParams {
  conversation: string;
}

export interface PhotoParams extends ConversationParams {
  photo: string;
}

export interface TokenParams extends RouteParams {
  token: string;
}

export interface UserParams extends RouteParams {
  user: string;
}
