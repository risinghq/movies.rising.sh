/** A kind of work on a film that this site recognises. */
export type Craft = {
  slug: string;
  /** Who does it, in the plural. */
  name: string;
  about: string;
  /** The jobs TMDB files it under. */
  jobs: readonly string[];
  /** The film whose picture stands for the craft. */
  filmTmdbId: number;
};

/** In the order they are listed: the work that viewers see least credited comes first. */
export const CRAFTS = [
  {
    slug: "stunt-coordinators",
    name: "stunt coordinators",
    about: "they plan every fall, crash and leap, and see that everyone walks away from it.",
    jobs: ["Stunt Coordinator"],
    filmTmdbId: 353081,
  },
  {
    slug: "visual-effects-supervisors",
    name: "visual effects supervisors",
    about: "they decide how to show what no camera could film, and make it belong in the shot.",
    jobs: ["Visual Effects Supervisor", "Senior Visual Effects Supervisor"],
    filmTmdbId: 329,
  },
  {
    slug: "foley-artists",
    name: "foley artists",
    about: "they perform the footsteps, cloth and small touches of a film, live to the picture.",
    jobs: ["Foley Artist"],
    filmTmdbId: 447332,
  },
  {
    slug: "creature-designers",
    name: "creature designers",
    about: "they draw the things that never lived, down to how those things would move.",
    jobs: ["Creature Design"],
    filmTmdbId: 348,
  },
  {
    slug: "stunt-doubles",
    name: "stunt doubles",
    about: "they take the hit in someone else's clothes, and hide their face while they do.",
    jobs: ["Stunt Double"],
    filmTmdbId: 76341,
  },
  {
    slug: "fight-choreographers",
    name: "fight choreographers",
    about: "they write a fight blow by blow, then teach it to the people who will be in it.",
    jobs: ["Fight Choreographer"],
    filmTmdbId: 603,
  },
  {
    slug: "special-effects-supervisors",
    name: "special effects supervisors",
    about: "they build what happens for real on set: the fire, the rain, the room that turns.",
    jobs: ["Special Effects Supervisor", "Special Effects Coordinator"],
    filmTmdbId: 27205,
  },
  {
    slug: "makeup-effects-artists",
    name: "makeup effects artists",
    about: "they turn an actor into someone else with foam, silicone and hours in a chair.",
    jobs: ["Special Effects Makeup Artist", "Prosthetic Makeup Artist", "Prosthetic Supervisor"],
    filmTmdbId: 1417,
  },
  {
    slug: "animation-supervisors",
    name: "animation supervisors",
    about: "they give a digital character its weight, its habits and its timing.",
    jobs: ["Animation Supervisor"],
    filmTmdbId: 22,
  },
  {
    slug: "sound-designers",
    name: "sound designers",
    about: "they invent the sound of things that have none, from a lightsaber to a silence.",
    jobs: ["Sound Designer"],
    filmTmdbId: 11,
  },
  {
    slug: "production-designers",
    name: "production designers",
    about: "they design every place in a film, whether it is found, built or painted.",
    jobs: ["Production Design", "Production Designer"],
    filmTmdbId: 346698,
  },
  {
    slug: "costume-designers",
    name: "costume designers",
    about: "they dress a character so that it is known before it speaks.",
    jobs: ["Costume Design", "Costume Designer"],
    filmTmdbId: 313369,
  },
  {
    slug: "cinematographers",
    name: "cinematographers",
    about: "they choose the light, the lens and where the camera stands.",
    jobs: ["Director of Photography"],
    filmTmdbId: 335984,
  },
  {
    slug: "editors",
    name: "editors",
    about: "they find the film in hundreds of hours of takes, and decide when to look away.",
    jobs: ["Editor"],
    filmTmdbId: 872585,
  },
  {
    slug: "composers",
    name: "composers",
    about: "they write the music that a scene is remembered by.",
    jobs: ["Original Music Composer"],
    filmTmdbId: 157336,
  },
  {
    slug: "directors",
    name: "directors",
    about: "they hold the whole film in mind, and answer everyone's questions about it.",
    jobs: ["Director"],
    filmTmdbId: 129,
  },
] as const satisfies readonly Craft[];

export const CRAFTS_PATH = "/crafts";

export const craftPath = (slug: string) => `${CRAFTS_PATH}/${slug}`;

export function findCraft(slug: string): Craft | undefined {
  return CRAFTS.find((craft) => craft.slug === slug);
}

/** The crafts among these jobs, in the order they are listed. */
export function craftsAmong(jobs: Iterable<string>): Craft[] {
  const wanted = new Set(jobs);
  return CRAFTS.filter((craft: Craft) => craft.jobs.some((job) => wanted.has(job)));
}
