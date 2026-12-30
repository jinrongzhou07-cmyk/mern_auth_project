import axios from "axios";

const api = axios.create({
  // Production build is served by the API server itself, so use relative URLs.
  baseURL: process.env.REACT_APP_API_URL ??
    (process.env.NODE_ENV === "production" ? "" : "http://localhost:4000"),
  withCredentials: true,
  headers: { "Content-Type": "application/json" }
});

/** Best message to show for a failed request: the server's message if it sent one. */
export const errorMessage = (error: unknown, fallback: string): string => {
  if (axios.isAxiosError<{ message?: string }>(error) && error.response?.data?.message) {
    return error.response.data.message;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
};

export default api;
