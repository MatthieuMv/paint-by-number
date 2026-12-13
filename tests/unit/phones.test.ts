import { expect, test } from "bun:test";
import { parseConnected, parseTailnetPhones } from "../../tools/android/phones";

test("only phones ready for commands count as connected", () => {
  const output = "List of devices attached\n100.1.1.1:37065\tdevice\n100.1.1.2:39929\toffline\n100.1.1.3:40000\tunauthorized\n\n";
  expect(parseConnected(output)).toEqual(["100.1.1.1:37065"]);
});

test("the phones are the Android devices of the Tailscale network, by IPv4 address", () => {
  const status = {
    Peer: {
      a: { HostName: "Phone", OS: "android", Online: true, TailscaleIPs: ["fd7a::1", "100.1.1.1"] },
      b: { HostName: "Laptop", OS: "linux", Online: true, TailscaleIPs: ["100.1.1.2"] },
    },
  };
  expect(parseTailnetPhones(status)).toEqual([{ name: "Phone", address: "100.1.1.1", online: true }]);
  expect(parseTailnetPhones({ Peer: null })).toEqual([]);
});
