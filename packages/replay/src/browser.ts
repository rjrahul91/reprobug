import { ReplayRecorder } from "./index.js";

if (typeof window !== "undefined") {
  (window as unknown as { ReproBugReplay: { ReplayRecorder: typeof ReplayRecorder } }).ReproBugReplay = {
    ReplayRecorder,
  };
}

export { ReplayRecorder };
