import { getStore } from "@netlify/blobs";
import { randomUUID } from "node:crypto";

const store = getStore("bloxshop01-listings");
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
  });

export default async (request, context) => {
  if (request.method === "GET") {
    const { blobs } = await store.list();
    const rows = await Promise.all(
      blobs.map(async b => await store.get(b.key, { type: "json" }))
    );
    return json(rows.filter(Boolean).sort((a, b) => b.createdAt - a.createdAt));
  }

  const user = context.clientContext?.user;
  if (!user) return json({ error: "Faça login." }, 401);

  if (request.method === "POST") {
    let data;
    try { data = await request.json(); }
    catch { return json({ error: "JSON inválido." }, 400); }

    const title = String(data.title || "").trim();
    const description = String(data.description || "").trim();
    const category = String(data.category || "");
    const price = Number(data.price);
    const allowed = ["Arte e banners", "Wallpapers", "Pacotes digitais", "Outros"];

    if (!title || title.length > 70 || !description ||
        description.length > 500 || !allowed.includes(category) ||
        !Number.isFinite(price) || price < 0) {
      return json({ error: "Dados inválidos." }, 400);
    }

    const item = {
      id: randomUUID(), title, description, category, price,
      owner: user.sub, createdAt: Date.now()
    };
    await store.setJSON(item.id, item);
    return json(item, 201);
  }

  if (request.method === "DELETE") {
    const id = new URL(request.url).searchParams.get("id");
    if (!id) return json({ error: "ID obrigatório." }, 400);
    const item = await store.get(id, { type: "json" });
    if (!item) return json({ error: "Não encontrado." }, 404);
    if (item.owner !== user.sub) return json({ error: "Sem permissão." }, 403);
    await store.delete(id);
    return json({ ok: true });
  }

  return json({ error: "Método não permitido." }, 405);
};
