/** A title that shows what a studio is like. */
type StudioProof = {
  mediaType: "movie" | "show";
  tmdbId: number;
  /** What to look for in it. */
  note: string;
};

/** A studio whose work can be told from another's, with our opinion of it. */
export type Studio = {
  /** Its number as a production company at TMDB. */
  tmdbId: number;
  name: string;
  /** How to know its work, in one line. */
  line: string;
  about: string;
  /** Best one first: its picture stands for the studio. */
  proof: readonly StudioProof[];
};

type StudioGroup = { title: string; hint: string; studios: readonly Studio[] };

/** TMDB has no text about a company, so a person writes these. */
export const STUDIO_GROUPS: readonly StudioGroup[] = [
  {
    title: "drawn, modeled and sculpted",
    hint: "animation from the United States, Britain and Ireland.",
    studios: [
      {
        tmdbId: 3,
        name: "Pixar",
        line: "It asks what a thing would feel, then makes you cry about it.",
        about:
          "It began as a computer group at Lucasfilm, and it still builds a film like an engineer: one clear idea, tested until it holds. At its best the idea is a feeling. At its worst it is a sequel.",
        proof: [
          {
            mediaType: "movie",
            tmdbId: 10681,
            note: "A love story that hardly speaks for its first half hour.",
          },
          {
            mediaType: "movie",
            tmdbId: 862,
            note: "The first feature made entirely on a computer, and still quick on its feet.",
          },
          {
            mediaType: "movie",
            tmdbId: 150540,
            note: "A chase through a child's head, where sadness turns out to be useful.",
          },
        ],
      },
      {
        tmdbId: 6125,
        name: "Walt Disney Animation Studios",
        line: "It wrote the rules that everyone else follows or breaks.",
        about:
          "The oldest animation studio still at work, since 1923. A Disney film tells you what its hero wants in a song, usually near the start, and the rest of the film is the answer.",
        proof: [
          {
            mediaType: "movie",
            tmdbId: 38757,
            note: "Computer animation that would rather be an oil painting.",
          },
          {
            mediaType: "movie",
            tmdbId: 10198,
            note: "A late return to drawing by hand, with New Orleans as the excuse.",
          },
          {
            mediaType: "movie",
            tmdbId: 568124,
            note: "No villain and no journey: a family, a house and very good songs.",
          },
        ],
      },
      {
        tmdbId: 521,
        name: "DreamWorks Animation",
        line: "Fairy tales with worse manners.",
        about:
          "It made its name by laughing at Disney. The jokes age, but when it stops winking it can beat anyone at two things: flying and fighting.",
        proof: [
          {
            mediaType: "movie",
            tmdbId: 10191,
            note: "Roger Deakins advised on the light, and the flying looks filmed.",
          },
          {
            mediaType: "movie",
            tmdbId: 315162,
            note: "The fights drop frames on purpose, and the fur is brushwork.",
          },
          {
            mediaType: "movie",
            tmdbId: 808,
            note: "The joke on fairy tales that every studio then copied.",
          },
        ],
      },
      {
        tmdbId: 2251,
        name: "Sony Pictures Animation",
        line: "It stopped computer animation from all looking the same.",
        about:
          "For years it made pleasant comedies. Then it let a comic book look like a comic book, and everyone else went back to their sketches. It now changes its style with each film.",
        proof: [
          {
            mediaType: "movie",
            tmdbId: 324857,
            note: "Printed dots, captions and colors that miss their lines.",
          },
          {
            mediaType: "movie",
            tmdbId: 501929,
            note: "Its heroine makes films, and her doodles run all over this one.",
          },
          {
            mediaType: "movie",
            tmdbId: 803796,
            note: "The faces come from anime and the concerts from music videos.",
          },
        ],
      },
      {
        tmdbId: 11537,
        name: "LAIKA",
        line: "Puppets with printed faces, and children's films that dare to frighten.",
        about:
          "A stop-motion studio near Portland. It moves real puppets a frame at a time and uses computers to hide how it was done. It makes few films, and none of them talks down to a child.",
        proof: [
          {
            mediaType: "movie",
            tmdbId: 14836,
            note: "A second mother with buttons for eyes. Still its best.",
          },
          {
            mediaType: "movie",
            tmdbId: 313297,
            note: "Folded paper, a storm at sea and a giant skeleton that was really built.",
          },
          {
            mediaType: "movie",
            tmdbId: 77174,
            note: "A zombie film about how a town treats an odd boy.",
          },
        ],
      },
      {
        tmdbId: 297,
        name: "Aardman",
        line: "Plasticine, tea and thumbprints left in the clay.",
        about:
          "The Bristol studio behind Wallace and Gromit. Its best actor is a dog who never speaks and has no mouth. Look at the shelves and the signs: half of the jokes are there.",
        proof: [
          {
            mediaType: "movie",
            tmdbId: 531,
            note: "A penguin, a burglary and a chase on a toy train. Half an hour, no waste.",
          },
          {
            mediaType: "movie",
            tmdbId: 7443,
            note: "A prison escape film in which the prisoners are hens.",
          },
          {
            mediaType: "movie",
            tmdbId: 929204,
            note: "The penguin comes back, and his face still gives nothing away.",
          },
        ],
      },
      {
        tmdbId: 23948,
        name: "Cartoon Saloon",
        line: "Irish legends, drawn flat like the page of an old book.",
        about:
          "A studio in Kilkenny that draws by hand and does not pretend the screen is deep. Each of its first four features was nominated for an Oscar.",
        proof: [
          {
            mediaType: "movie",
            tmdbId: 441130,
            note: "The town is hard straight lines, and the forest is loose pencil.",
          },
          {
            mediaType: "movie",
            tmdbId: 110416,
            note: "A selkie, a lighthouse and grief a small child can follow.",
          },
          {
            mediaType: "movie",
            tmdbId: 26963,
            note: "It looks like the illuminated book that it is about.",
          },
        ],
      },
      {
        tmdbId: 6704,
        name: "Illumination",
        line: "Fast, bright and silly, with no wish to be more.",
        about:
          "The studio of the Minions. Its films are short, loud and made of gags, and they do not ask you to learn anything. Judge them as cartoons, not as rivals to Pixar.",
        proof: [
          {
            mediaType: "movie",
            tmdbId: 20352,
            note: "A villain adopts three girls. The only one with a heart to break.",
          },
          {
            mediaType: "movie",
            tmdbId: 211672,
            note: "A whole film led by characters who speak nonsense.",
          },
          {
            mediaType: "movie",
            tmdbId: 502356,
            note: "It moves like the game: run, jump, next world.",
          },
        ],
      },
    ],
  },
  {
    title: "anime",
    hint: "the studio tells you less than the director, but these have a hand you can spot.",
    studios: [
      {
        tmdbId: 10342,
        name: "Studio Ghibli",
        line: "Drawn by hand, with time to look at the grass.",
        about:
          "Hayao Miyazaki, Isao Takahata and Toshio Suzuki founded it in 1985. Wind, food and housework get the care that others keep for battles, and the villains usually have their reasons.",
        proof: [
          {
            mediaType: "movie",
            tmdbId: 129,
            note: "A bathhouse for gods, and a train ride where nobody needs to talk.",
          },
          {
            mediaType: "movie",
            tmdbId: 8392,
            note: "No villain and hardly a plot, and nobody has missed them.",
          },
          {
            mediaType: "movie",
            tmdbId: 149871,
            note: "Takahata's side of the house: brush strokes that tear when she runs.",
          },
        ],
      },
      {
        tmdbId: 3464,
        name: "Madhouse",
        line: "It has no style of its own. It has everyone else's best one.",
        about:
          "People from Osamu Tezuka's old studio founded it in 1972. It gave Satoshi Kon and Mamoru Hosoda their films, and it changes its look for each director.",
        proof: [
          {
            mediaType: "movie",
            tmdbId: 10494,
            note: "Satoshi Kon cuts from life to dream, and does not say when.",
          },
          {
            mediaType: "show",
            tmdbId: 209867,
            note: "An elf remembers a dead friend, slowly. Then the fights begin.",
          },
          {
            mediaType: "show",
            tmdbId: 13916,
            note: "A boy writes in a notebook, and it is staged like a duel.",
          },
        ],
      },
      {
        tmdbId: 529,
        name: "Production I.G",
        line: "Police, machines and the near future, drawn as if they had weight.",
        about:
          "The I and the G are its founders, Ishikawa and Goto. It is the studio of Mamoru Oshii, of long silences over wet cities, and of the animated chapter in Kill Bill.",
        proof: [
          {
            mediaType: "movie",
            tmdbId: 9323,
            note: "The Wachowskis showed it to their producer to explain The Matrix.",
          },
          {
            mediaType: "movie",
            tmdbId: 823,
            note: "Men in armor, in the sewers, in a film with no comfort in it.",
          },
          {
            mediaType: "show",
            tmdbId: 60863,
            note: "The same sense of weight, spent on school volleyball.",
          },
        ],
      },
      {
        tmdbId: 5438,
        name: "Kyoto Animation",
        line: "Small gestures, drawn with the care others give a battle.",
        about:
          "It pays its animators a salary and trains them itself, which is rare in anime, and the screen shows it. Hair, hands and afternoon light do the acting.",
        proof: [
          {
            mediaType: "movie",
            tmdbId: 378064,
            note: "It watches hands and feet, since its hero cannot look at a face.",
          },
          {
            mediaType: "show",
            tmdbId: 75214,
            note: "A soldier with metal hands learns to write other people's letters.",
          },
          {
            mediaType: "show",
            tmdbId: 42253,
            note: "A school band that mostly drinks tea, and it is enough.",
          },
        ],
      },
      {
        tmdbId: 5887,
        name: "ufotable",
        line: "Drawn swordsmen in a computer's world, with no seam in sight.",
        about:
          "Nobody mixes drawing and computer work better. The camera flies through sets that could not be drawn by hand, and the people inside still look drawn.",
        proof: [
          {
            mediaType: "movie",
            tmdbId: 635302,
            note: "One train, one night, and the biggest film in the world in 2020.",
          },
          {
            mediaType: "show",
            tmdbId: 61415,
            note: "The talk is long, and then the sparks pay for it.",
          },
          {
            mediaType: "movie",
            tmdbId: 23150,
            note: "An early one: empty towers, blue nights, very little said.",
          },
        ],
      },
      {
        tmdbId: 21444,
        name: "MAPPA",
        line: "It takes the biggest titles and films them like live action.",
        about:
          "Masao Maruyama, a founder of Madhouse, started it in 2011 and has since left. It makes a great deal at once, with loose cameras, hard cuts and fights that keep their feet on the ground.",
        proof: [
          {
            mediaType: "show",
            tmdbId: 95479,
            note: "Fists more than magic, seen by a camera that is always moving.",
          },
          {
            mediaType: "movie",
            tmdbId: 1218925,
            note: "It begins as a summer date, and does not stay one.",
          },
          {
            mediaType: "movie",
            tmdbId: 378108,
            note: "The quiet one: a young wife near Hiroshima, in soft pencil and watercolor.",
          },
        ],
      },
      {
        tmdbId: 2849,
        name: "Bones",
        line: "The fights that animators study.",
        about:
          "People who left Sunrise founded it in 1998. When rubble breaks into neat cubes, that is the hand of its animator Yutaka Nakamura.",
        proof: [
          {
            mediaType: "show",
            tmdbId: 67075,
            note: "The drawing comes apart whenever its shy hero does.",
          },
          {
            mediaType: "movie",
            tmdbId: 13980,
            note: "A simple story that walks straight to one great sword fight.",
          },
          {
            mediaType: "show",
            tmdbId: 31911,
            note: "A long story that knows its ending and gets there.",
          },
        ],
      },
      {
        tmdbId: 31058,
        name: "WIT STUDIO",
        line: "It moves like a stunt camera, then stops to paint a face.",
        about:
          "Producers from Production I.G founded it in 2012, and it opened with Attack on Titan. In close-ups its lines go thick and dark, like the ink of a comic.",
        proof: [
          {
            mediaType: "show",
            tmdbId: 112613,
            note: "It looks like a picture book, and it is not one for long.",
          },
          {
            mediaType: "show",
            tmdbId: 1429,
            note: "The first three seasons are theirs: people on wires between the roofs.",
          },
          {
            mediaType: "show",
            tmdbId: 120089,
            note: "A spy, an assassin and a mind reader have breakfast. Shared with CloverWorks.",
          },
        ],
      },
      {
        tmdbId: 3041,
        name: "Gainax",
        line: "Fans who made what they wanted to see, and ran out of money doing it.",
        about:
          "Students founded it in 1984. It drew giant robots better than anyone, then asked what is wrong with the people inside. It is gone now, but its people made Trigger and Khara.",
        proof: [
          {
            mediaType: "show",
            tmdbId: 890,
            note: "Giant robots, and children who should not be in them.",
          },
          {
            mediaType: "show",
            tmdbId: 21729,
            note: "Each fight has to be bigger than the last. They mean it.",
          },
          {
            mediaType: "movie",
            tmdbId: 20043,
            note: "Its first film: a whole invented country, to put one man in space.",
          },
        ],
      },
      {
        tmdbId: 50908,
        name: "Trigger",
        line: "Gainax with the volume turned up.",
        about:
          "Hiroyuki Imaishi and Masahiko Otsuka left Gainax to found it in 2011. Hard angles, huge letters on the screen and few drawings per second, all of them loud.",
        proof: [
          {
            mediaType: "show",
            tmdbId: 105248,
            note: "A short life at full speed, in ten episodes.",
          },
          {
            mediaType: "show",
            tmdbId: 60728,
            note: "School uniforms as weapons, and no brakes at all.",
          },
          {
            mediaType: "show",
            tmdbId: 207784,
            note: "Proof that it can be calm: mostly, they cook.",
          },
        ],
      },
      {
        tmdbId: 99494,
        name: "Science SARU",
        line: "Bodies like rubber and colors that should not work.",
        about:
          "Masaaki Yuasa and Eunyoung Choi founded it in 2013. It lets a figure stretch, melt and go off model, because a true movement matters more than a tidy drawing.",
        proof: [
          {
            mediaType: "movie",
            tmdbId: 430214,
            note: "One night out that somehow goes through all four seasons.",
          },
          {
            mediaType: "show",
            tmdbId: 92579,
            note: "Three girls make an anime, and walk around inside their sketches.",
          },
          {
            mediaType: "show",
            tmdbId: 240411,
            note: "She believes in ghosts, he believes in aliens, and both are right.",
          },
        ],
      },
      {
        tmdbId: 3756,
        name: "CoMix Wave Films",
        line: "Makoto Shinkai's skies.",
        about:
          "In practice, the home of one director. Two people are kept apart by distance, time or weather, and the light on a train window says what they cannot.",
        proof: [
          {
            mediaType: "movie",
            tmdbId: 372058,
            note: "Two strangers trade bodies, and then the comet matters.",
          },
          {
            mediaType: "movie",
            tmdbId: 38142,
            note: "A train is late in the snow, and that is the whole drama.",
          },
          {
            mediaType: "movie",
            tmdbId: 198375,
            note: "Less than an hour of rain on leaves. Watch it on a good screen.",
          },
        ],
      },
    ],
  },
  {
    title: "with a camera",
    hint: "most studios only pay for a film. these leave a mark on it.",
    studios: [
      {
        tmdbId: 41077,
        name: "A24",
        line: "It gives a director room, and sells you how odd the result is.",
        about:
          "It started in 2012 by releasing other people's films, and learned what a young audience would queue for. Its name is now a genre, which is praise and a warning.",
        proof: [
          {
            mediaType: "movie",
            tmdbId: 376867,
            note: "The first film it produced itself, and it won best picture.",
          },
          {
            mediaType: "movie",
            tmdbId: 503919,
            note: "Two men go mad in black and white, in a frame that is almost square.",
          },
          {
            mediaType: "movie",
            tmdbId: 545611,
            note: "Every universe at once, and it comes down to a mother and her taxes.",
          },
        ],
      },
      {
        tmdbId: 3172,
        name: "Blumhouse",
        line: "One house, one good idea and very little money.",
        about:
          "Jason Blum keeps the budget small and lets the director decide. So it can afford a strange idea, and also ten sequels to it.",
        proof: [
          {
            mediaType: "movie",
            tmdbId: 419430,
            note: "The horror is in the good manners. It won an Oscar for its script.",
          },
          {
            mediaType: "movie",
            tmdbId: 23827,
            note: "A bedroom and a camera on a tripod. You watch the door.",
          },
          {
            mediaType: "movie",
            tmdbId: 244786,
            note: "Not horror, they say, about a music teacher shot like a monster.",
          },
        ],
      },
      {
        tmdbId: 10163,
        name: "Working Title",
        line: "British charm for export, and the Coens on the side.",
        about:
          "If someone apologizes in the rain and it is romantic, it was probably them. The same office paid for Fargo and for Edgar Wright's jokes, which is the better half of the story.",
        proof: [
          {
            mediaType: "movie",
            tmdbId: 4638,
            note: "An American action film, in a village where nothing happens.",
          },
          {
            mediaType: "movie",
            tmdbId: 275,
            note: "Polite people, deep snow and a wood chipper.",
          },
          {
            mediaType: "movie",
            tmdbId: 4348,
            note: "Muddy hems, long takes and one hand that says everything.",
          },
        ],
      },
      {
        tmdbId: 882,
        name: "Toho",
        line: "Kurosawa and Godzilla, from the same studio in the same year.",
        about:
          "In 1954 it released Seven Samurai and Godzilla. It has lived between the two since then: serious craft, and a man in a rubber suit who also gets serious craft.",
        proof: [
          {
            mediaType: "movie",
            tmdbId: 346,
            note: "The team is hired one by one. Films still copy that.",
          },
          {
            mediaType: "movie",
            tmdbId: 1678,
            note: "Darker than you remember: a film about the bomb.",
          },
          {
            mediaType: "movie",
            tmdbId: 940721,
            note: "A small effects team in Tokyo took the Oscar from Hollywood.",
          },
        ],
      },
      {
        tmdbId: 1314,
        name: "Hammer",
        line: "Castles, capes and very red blood.",
        about:
          "The British company that put the old monsters in color. The budgets were small, so the same sets come back, and Peter Cushing and Christopher Lee play it completely straight.",
        proof: [
          {
            mediaType: "movie",
            tmdbId: 11868,
            note: "Christopher Lee says little, and nobody has worn the cape better.",
          },
          {
            mediaType: "movie",
            tmdbId: 3079,
            note: "Where the color starts. The doctor is the monster.",
          },
          {
            mediaType: "movie",
            tmdbId: 26912,
            note: "Workers dig in the London Underground and find something old.",
          },
        ],
      },
      {
        tmdbId: 5798,
        name: "Shaw Brothers",
        line: "Kung fu on painted sets, with a zoom for every blow.",
        about:
          "It ran Hong Kong film like a factory, with its actors living on the lot, and made around a thousand films. It also put money in Blade Runner.",
        proof: [
          {
            mediaType: "movie",
            tmdbId: 11841,
            note: "It is mostly training, and that is the good part.",
          },
          {
            mediaType: "movie",
            tmdbId: 26259,
            note: "A swordswoman sits down in an inn full of men who want her dead.",
          },
          {
            mediaType: "movie",
            tmdbId: 13481,
            note: "Five fighters, five animals, and nobody knows who is who.",
          },
        ],
      },
      {
        tmdbId: 2521,
        name: "Golden Harvest",
        line: "The stunt is real, and you see it twice.",
        about:
          "It started in 1970 and signed the stars that Shaw did not: Bruce Lee, then Jackie Chan and Sammo Hung. The stunt team did the falls, and the outtakes show what they cost.",
        proof: [
          {
            mediaType: "movie",
            tmdbId: 9056,
            note: "Jackie Chan slides down a pole of lights in a shopping mall.",
          },
          {
            mediaType: "movie",
            tmdbId: 11134,
            note: "Michelle Yeoh rides a motorcycle onto a moving train.",
          },
          {
            mediaType: "movie",
            tmdbId: 11713,
            note: "Bruce Lee against a whole school, and the school loses.",
          },
        ],
      },
      {
        tmdbId: 420,
        name: "Marvel Studios",
        line: "Television at the price of cinema: every film is an episode.",
        about:
          "The producer is the author here, and the film is a part of something longer. It works when a director smuggles in a taste of their own, and drags when the next episode is the point.",
        proof: [
          {
            mediaType: "movie",
            tmdbId: 1726,
            note: "Before there was a plan: one actor, talking fast.",
          },
          {
            mediaType: "movie",
            tmdbId: 118340,
            note: "A raccoon, a tree and a mixtape. The director shows through.",
          },
          {
            mediaType: "movie",
            tmdbId: 24428,
            note: "The bet that paid: six heroes who argue in one room.",
          },
        ],
      },
    ],
  },
];

export const STUDIOS: readonly Studio[] = STUDIO_GROUPS.flatMap((group) => group.studios);

export const STUDIOS_PATH = "/studios";

export function findStudio(tmdbId: number): Studio | undefined {
  return STUDIOS.find((studio) => studio.tmdbId === tmdbId);
}

/** As different from each other as the list allows, for a page that shows a few. */
export const STUDIOS_TO_MEET: readonly Studio[] = [
  10342, 41077, 11537, 50908, 1314, 23948, 5438, 5798,
].flatMap((tmdbId) => findStudio(tmdbId) ?? []);
