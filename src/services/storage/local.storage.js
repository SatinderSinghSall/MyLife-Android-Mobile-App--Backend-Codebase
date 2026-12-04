import { mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const storageDirectory = fileURLToPath(
  new URL("../../../storage/documents/", import.meta.url),
);

export const saveFile = async (buffer, extension) => {
  await mkdir(storageDirectory, { recursive: true });

  const storageKey = `${crypto.randomUUID()}.${extension}`;
  const filePath = path.join(storageDirectory, storageKey);

  await writeFile(filePath, buffer, { flag: "wx" });

  return storageKey;
};

export const getFilePath = (storageKey) => {
  // Only server-generated UUID filenames are accepted.
  if (!/^[a-f0-9-]{36}\.[a-z0-9]+$/i.test(storageKey)) {
    throw new Error("Invalid storage key.");
  }

  return path.join(storageDirectory, storageKey);
};

export const deleteFile = async (storageKey) => {
  await unlink(getFilePath(storageKey)).catch((error) => {
    if (error.code !== "ENOENT") throw error;
  });
};
