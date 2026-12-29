import { describe, expect, it } from "vite-plus/test";
import { pickSoundtrackAlbum } from "./deezer";

const album = (title: string) => ({ id: 1, title, link: `https://www.deezer.com/${title}` });

describe("pickSoundtrackAlbum", () => {
  it("takes the official soundtrack of the title", () => {
    const albums = [
      album("Zootopia 2 Soundtrack Inspired"),
      album("Zootopia: Uncaged (The Unofficial Soundtrack)"),
      album("Zootopia (Original Motion Picture Soundtrack)"),
    ];
    expect(pickSoundtrackAlbum("Zootopia", albums)?.title).toBe(
      "Zootopia (Original Motion Picture Soundtrack)",
    );
  });

  it("matches whole words, so a longer title does not borrow the album", () => {
    expect(pickSoundtrackAlbum("Zoo", [album("Zootopia (Original Soundtrack)")])).toBeNull();
    expect(pickSoundtrackAlbum("Andor", [album("Andor: Vol. 3 (Original Score)")])).not.toBeNull();
  });

  it("ignores albums that the search matched through the artist", () => {
    expect(pickSoundtrackAlbum("Glitch", [album("Suspense Aterrorizante")])).toBeNull();
  });

  it("ignores an artist's regular album named like a show", () => {
    expect(pickSoundtrackAlbum("Arrested Development", [album("Greatest Hits")])).toBeNull();
  });
});
