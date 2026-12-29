import { describe, expect, it } from "vite-plus/test";
import { parseWatchOptions } from "./watch-options";

const service = (name: string, priority: number) => ({
  provider_id: priority,
  provider_name: name,
  logo_path: `/${priority}.jpg`,
  display_priority: priority,
});

const answer = {
  id: 550,
  results: {
    PE: {
      link: "https://www.themoviedb.org/movie/550/watch?locale=PE",
      flatrate: [service("Netflix Standard with Ads", 9), service("Max", 4), service("Netflix", 1)],
      rent: [service("Apple TV", 3), service("Google Play Movies", 2)],
      buy: [service("Apple TV", 3)],
    },
  },
};

describe("parseWatchOptions", () => {
  it("lists each service of the country once, the best known first", () => {
    expect(parseWatchOptions(answer, "PE")).toEqual({
      link: "https://www.themoviedb.org/movie/550/watch?locale=PE",
      stream: [
        { name: "Netflix", logoPath: "/1.jpg" },
        { name: "Max", logoPath: "/4.jpg" },
      ],
      free: [],
      rentOrBuy: [
        { name: "Google Play Movies", logoPath: "/2.jpg" },
        { name: "Apple TV", logoPath: "/3.jpg" },
      ],
    });
  });

  it("has nothing for a country that no service covers", () => {
    expect(parseWatchOptions(answer, "FR")).toBeNull();
  });
});
