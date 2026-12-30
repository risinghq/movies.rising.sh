/** One dot of a burst: where it flies to, how big it is and how long it takes. */
export type Spark = { id: string; style: Record<string, string> };

const SPARKS = 14;
const FULL_TURN = Math.PI * 2;

let bursts = 0;

const between = (low: number, high: number) => low + Math.random() * (high - low);

/** Each spark has its own slice of the circle, so none of them leaves a gap. */
function newSpark(burst: number, index: number): Spark {
  const angle = ((index + between(-0.35, 0.35)) / SPARKS) * FULL_TURN;
  const distance = between(20, 44);
  return {
    id: `${burst}-${index}`,
    style: {
      "--x": `${(Math.cos(angle) * distance).toFixed(1)}px`,
      "--y": `${(Math.sin(angle) * distance).toFixed(1)}px`,
      "--size": `${between(3, 7).toFixed(1)}px`,
      "--hue": between(-5, 60).toFixed(0),
      "--time": `${between(480, 800).toFixed(0)}ms`,
      "--wait": `${between(60, 140).toFixed(0)}ms`,
    },
  };
}

export function newSparks(): Spark[] {
  bursts += 1;
  return Array.from({ length: SPARKS }, (_, index) => newSpark(bursts, index));
}
