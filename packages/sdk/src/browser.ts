import { ReproBug } from "./index.js";

if (typeof window !== "undefined") {
  (window as unknown as { ReproBug: typeof ReproBug }).ReproBug = ReproBug;
}

export { ReproBug };
