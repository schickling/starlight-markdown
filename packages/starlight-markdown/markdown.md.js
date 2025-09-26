import { getCollection, getEntry } from "astro:content";

const normalizeDocPath = (path) => {
  if (!path) return "index";
  let p = String(path);
  p = p.replace(/^docs\//, "");
  p = p.replace(/\/index$/, "");
  p = p.replace(/\.(md|mdx)$/i, "");
  return p === "" ? "index" : p;
};

export async function GET({ params }) {
  const key = normalizeDocPath(params?.path);

  const docs = await getCollection("docs");

  // Try to find a matching entry by comparing normalized paths and slugs
  const findMatch = () => {
    for (const doc of docs) {
      const idNorm = normalizeDocPath(doc.id);
      if (idNorm === key || doc.slug === key) return doc;
      if (idNorm === `${key}/index`) return doc;
      if (`${idNorm}/index` === key) return doc;
    }
    return undefined;
  };

  let doc = findMatch();

  // Fallback to getEntry with common variants
  if (!doc) {
    const candidates = [
      key,
      `${key}.mdx`,
      `${key}.md`,
      `${key}/index`,
      `${key}/index.mdx`,
      `${key}/index.md`,
    ];
    for (const c of candidates) {
      try {
        const e = await getEntry("docs", c);
        if (e) {
          doc = e;
          break;
        }
      } catch (_) {
        // ignore and try next
      }
    }
  }

  if (!doc) {
    return new Response("Not found", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  const title = doc.data?.title ?? doc.slug ?? key;
  const markdown = `# ${title}\n\n` + doc.body;

  return new Response(markdown, {
    headers: {
      "content-type": "text/markdown; charset=utf-8",
    },
  });
}

export async function getStaticPaths() {
  const docs = await getCollection("docs");
  const paths = docs
    .map((doc) => normalizeDocPath(doc.id))
    .filter((p) => p !== "index")
    .map((p) => ({ params: { path: p } }));

  return paths;
}
