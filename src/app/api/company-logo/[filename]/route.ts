import { readFile } from "node:fs/promises";
import path from "node:path";

export const dynamic = "force-dynamic";

const logoDirectory = path.join(process.cwd(), "data", "company-logos");
const contentTypes: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ filename: string }> },
) {
  const { filename } = await params;
  const extension = filename.split(".").at(-1) ?? "";
  if (
    path.basename(filename) !== filename ||
    !/^company-logo-[0-9a-f-]{36}\.(png|jpg|webp)$/.test(filename)
  ) {
    return new Response("Not found", { status: 404 });
  }

  try {
    const image = await readFile(path.join(logoDirectory, filename));
    return new Response(new Uint8Array(image), {
      headers: {
        "Cache-Control": "public, max-age=31536000, immutable",
        "Content-Type": contentTypes[extension],
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return new Response("Not found", { status: 404 });
    }
    console.error("No se pudo leer el logotipo de la empresa.", error);
    return new Response("No se pudo cargar el logotipo.", { status: 500 });
  }
}
