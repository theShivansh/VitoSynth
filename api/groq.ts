import { handleGroqProxy } from "../server/groqProxy.js";

/** Vercel Function: POST /api/groq — forwards chat completions to Groq with the server's key. */
export default {
  fetch(request: Request) {
    return handleGroqProxy(request);
  },
};
