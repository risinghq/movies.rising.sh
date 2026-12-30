import { describe, expect, it } from "vite-plus/test";
import {
  lastStarted,
  loudnessAt,
  mainText,
  openingOf,
  phrasesOf,
  rowsOf,
  turnsOf,
} from "./spoken-words";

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
    expect(
      phraseTexts("uno dos tres cuatro cinco seis siete ocho que diez once doce trece"),
    ).toEqual(["uno dos tres cuatro cinco seis siete ocho", "que diez once doce trece"]);
  });

  it("sets a remark in one row, and every phrase of a longer line in two", () => {
    const talk =
      "Bueno, a ver. Yo creo que es una película que se tiene que ver en el cine, sin duda. " +
      "Me gustó. Y además la música es de las mejores que ha hecho este hombre en su vida.";

    expect(phrasesOf([line("Es una maravilla.")])[0].turnsAt).toBe(null);
    const turns = phrasesOf([line(talk)]).map((phrase) => phrase.turnsAt);
    expect(turns.length).toBeGreaterThan(2);
    expect(turns).not.toContain(null);
  });

  it("keeps a phrase to two short lines, and leaves no word on its own", () => {
    const long = "extraordinariamente cinematográfica interpretación protagonista de una actriz";

    expect(phraseTexts(long)).toEqual([
      "extraordinariamente cinematográfica",
      "interpretación protagonista de una actriz",
    ]);
  });

  it("keeps each word's start and never joins two lines", () => {
    const phrases = phrasesOf([line("¿Y esta?"), line("Es la primera de todas. Y es muda.")]);

    expect(phrases.map((phrase) => phrase.line)).toEqual([0, 1]);
    expect(phrases[1].starts).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  });
});

describe("turnsOf", () => {
  it("joins what one person says in a row, and starts again when someone else talks", () => {
    const lines = [
      { speaker: "Niko", text: "Look at that.", starts: [0, 1, 2] },
      { speaker: "Niko", text: "Wow.", starts: [3] },
      { speaker: "Wren", text: "How?", starts: [4] },
      { speaker: "Niko", text: "Miniatures.", starts: [5] },
    ];

    expect(turnsOf(lines, (line) => line.speaker)).toEqual([
      { line: lines[0], words: ["Look", "at", "that.", "Wow."], starts: [0, 1, 2, 3] },
      { line: lines[2], words: ["How?"], starts: [4] },
      { line: lines[3], words: ["Miniatures."], starts: [5] },
    ]);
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

describe("openingOf", () => {
  it("cuts a long text after a whole word, without its punctuation", () => {
    const long = "Es una película de gente que ha perdido el espíritu, seguramente para siempre.";

    expect(openingOf(long)).toBe("Es una película de gente que ha perdido el espíritu…");
  });

  it("does not end on a word that leans on the next", () => {
    const long =
      "Es una película de gente que ha perdido el espíritu de la Navidad. Sobre todo ella.";

    expect(openingOf(long)).toBe("Es una película de gente que ha perdido el espíritu…");
  });

  it("gives a short text whole", () => {
    expect(openingOf("Es una maravilla.")).toBe("Es una maravilla.");
  });
});

describe("rowsOf", () => {
  it("turns where the two rows are most even", () => {
    expect(rowsOf("Es la mejor película que he visto nunca.")).toEqual([
      "Es la mejor película",
      "que he visto nunca.",
    ]);
  });
});

describe("mainText", () => {
  it("leaves out what is said around the quote", () => {
    const lines = [
      { main: false, text: "¿Y esta?" },
      { main: true, text: "Es la mejor." },
      { main: true, text: "De largo." },
      { main: false, text: "¿Seguro?" },
      { main: true, text: "Seguro." },
    ];

    expect(mainText(lines)).toBe("Es la mejor. De largo.");
  });
});
