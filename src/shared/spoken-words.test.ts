import { describe, expect, it } from "vite-plus/test";
import { lastStarted, loudnessAt, mainText, phrasesOf } from "./spoken-words";

/** A line whose words start one second apart. */
function line(text: string) {
  return { text, starts: text.split(" ").map((_, index) => index) };
}

const phraseTexts = (text: string) =>
  phrasesOf([line(text)]).map((phrase) => phrase.words.join(" "));

describe("phrasesOf", () => {
  it("ends a phrase at punctuation, but leaves no scrap of a few words", () => {
    expect(phraseTexts("Bueno, esta es la mejor película. Y nadie la ha visto, claro.")).toEqual([
      "Bueno, esta es la mejor película.",
      "Y nadie la ha visto, claro.",
    ]);
  });

  it("splits a long clause before a joining word", () => {
    expect(phraseTexts("uno dos tres cuatro cinco seis siete ocho que diez once doce")).toEqual([
      "uno dos tres cuatro cinco seis siete ocho",
      "que diez once doce",
    ]);
  });

  it("keeps each word's start and never joins two lines", () => {
    const phrases = phrasesOf([line("¿Y esta?"), line("Es la primera de todas. Y es muda.")]);

    expect(phrases.map((phrase) => phrase.line)).toEqual([0, 1]);
    expect(phrases[1].starts).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  });
});

describe("lastStarted", () => {
  it("gives the word being said, a moment before it is heard", () => {
    const starts = [0.5, 1, 1.4];

    expect(lastStarted(starts, 0.3)).toBe(-1);
    expect(lastStarted(starts, 0.97)).toBe(1);
    expect(lastStarted(starts, 9)).toBe(2);
  });
});

describe("loudnessAt", () => {
  it("reads one digit for each tenth of a second, and silence after the last", () => {
    expect(loudnessAt("09", 0.15)).toBe(1);
    expect(loudnessAt("09", 5)).toBe(0);
  });
});

describe("mainText", () => {
  it("leaves out what is said around the quote", () => {
    const lines = [
      { main: false, text: "¿Y esta?" },
      { main: true, text: "Es la mejor." },
      { main: true, text: "De largo." },
    ];

    expect(mainText(lines)).toBe("Es la mejor. De largo.");
  });
});
