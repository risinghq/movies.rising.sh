import { tmdbImage } from "@/shared/tmdb-image";
import type { StoryFilm, StoryGuess, StoryScene, StorySlide } from "./story";

/** A film fills an upright screen with its poster, and a wide one with a still. */
type FilmPicture = { upright: string; wide: string };

export const UPRIGHT = "(orientation: portrait)";

export function filmPicture({ posterPath, backdropPath }: StoryFilm): FilmPicture | null {
  const upright = posterPath ?? backdropPath;
  const wide = backdropPath ?? posterPath;
  if (!upright || !wide) return null;
  return { upright: tmdbImage(upright, "w780"), wide: tmdbImage(wide, "w1280") };
}

/** The bar of a title: a still when the bars lie down, and a poster when they stand. */
export function columnPicture({ posterPath, backdropPath }: StoryFilm): FilmPicture | null {
  const upright = backdropPath ?? posterPath;
  const wide = posterPath ?? backdropPath;
  if (!upright || !wide) return null;
  return { upright: tmdbImage(upright, "w780"), wide: tmdbImage(wide, "w500") };
}

export function facePicture(profilePath: string): string {
  return tmdbImage(profilePath, "h632");
}

export function posterPicture(posterPath: string): string {
  return tmdbImage(posterPath, "w342");
}

export function podiumPicture(posterPath: string): string {
  return tmdbImage(posterPath, "w500");
}

export function wallPicture(posterPath: string): string {
  return tmdbImage(posterPath, "w185");
}

export function guessPicture(image: string, show: StoryGuess["show"]): string {
  return show === "face" ? facePicture(image) : tmdbImage(image, "w500");
}

function scenePictures(scene: StoryScene, isUpright: boolean): (string | null | undefined)[] {
  const side = isUpright ? "upright" : "wide";
  switch (scene.kind) {
    case "film":
      return [filmPicture(scene.film)?.[side]];
    case "columns":
      return scene.columns.map(({ film }) => columnPicture(film)?.[side]);
    case "person":
      return [scene.profilePath && facePicture(scene.profilePath)];
    case "posters":
      return scene.posters.map(posterPicture);
    case "podium":
      return [
        ...scene.ranks.map(({ film }) => film.posterPath && podiumPicture(film.posterPath)),
        ...scene.wall.map(wallPicture),
      ];
    default:
      return [];
  }
}

/** Fetches what a slide shows, so it is there when the viewer arrives. */
export function preloadPictures({ scene, guess }: StorySlide): void {
  const options = guess?.options.map(({ image }) => image && guessPicture(image, guess.show)) ?? [];
  const pictures = [...options, ...scenePictures(scene, matchMedia(UPRIGHT).matches)];

  for (const src of pictures) {
    if (src) new Image().src = src;
  }
}
