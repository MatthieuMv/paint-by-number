import { checkListeningRoom } from "./checkListeningRoom";

await checkListeningRoom({
  slug: "turner", cue: "Under tow", last: "Last wake", opening: "57%", channel: "winds",
});
