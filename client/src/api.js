import axios from "axios";

const api = axios.create({
  // Production build is served by the API server itself, so use relative URLs.
  baseURL: process.env.REACT_APP_API_URL ??
    (process.env.NODE_ENV === "production" ? "" : "http://localhost:4000"),
  withCredentials: true,
  headers: { "Content-Type": "application/json" }
});

export default api;
