export interface User {
  username: string;
  email: string;
}

/** Shape of the JSON the auth API sends back from /signup and /login. */
export interface AuthResponse {
  success: boolean;
  message: string;
  user?: User;
}

/** Shape of the JSON from POST / (the session check). */
export interface SessionResponse {
  status: boolean;
  user?: string;
  email?: string;
  message?: string;
}
