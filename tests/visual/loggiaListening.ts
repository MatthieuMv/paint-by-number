import { checkListeningRoom } from "./checkListeningRoom";

await checkListeningRoom({
  slug: "loggia", cue: "The stream", last: "The bridge", opening: "58%", channel: "recorder",
});
