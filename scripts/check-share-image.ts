// Fails when the built Worker cannot draw a profile's share image. Satori and resvg are
// WebAssembly, and a release of either can run in Node and still fail in a Worker.
import { createTestApp } from "void/testing";

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47];

const app = await createTestApp();

try {
  await app.env.DB.prepare(
    `INSERT INTO user (id, name, email, emailVerified, createdAt, updatedAt, username, displayUsername, visibility)
     VALUES ('share', 'Share Check', 'share@example.test', 0, 0, 0, 'share', 'share', 'public')`,
  ).run();

  const response = await app.fetch("/og/u/share");
  const image = new Uint8Array(await response.arrayBuffer());
  const isPng = PNG_SIGNATURE.every((byte, index) => image[index] === byte);

  if (response.status !== 200 || !isPng) {
    const errors = app.logs.map(({ message }) => message).join("\n");
    throw new Error(`The share image answered ${response.status}.\n${errors}`);
  }
  console.log(`Share image: ${image.length} bytes.`);
} finally {
  await app.dispose();
}
