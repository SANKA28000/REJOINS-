// Prévient sur leur téléphone les membres qui pratiquent souvent la même catégorie d'activité.
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Méthode non autorisée" }, 405);

  try {
    const env = (name: string) => Deno.env.get(name) || "";
    const admin = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"));

    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: auth } = await admin.auth.getUser(token);
    if (!auth?.user) return json({ error: "Utilisateur non authentifié" }, 401);
    const me = auth.user.id;

    const { event_id } = await req.json();
    const { data: event } = await admin.from("events").select("*").eq("id", event_id).maybeSingle();
    if (!event || event.creator_id !== me) return json({ error: "Action non autorisée" }, 403);
    if (new Date(event.starts_at).getTime() < Date.now()) return json({ sent: 0 });

    // Seuls les membres validés et non suspendus peuvent déclencher une alerte.
    const { data: creator } = await admin
      .from("profiles").select("first_name, approved, is_suspended").eq("id", me).single();
    if (!creator?.approved || creator.is_suspended) return json({ error: "Compte non autorisé" }, 403);

    // Au maximum 3 alertes par jour et par organisateur.
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { count } = await admin
      .from("activity_alerts")
      .select("event_id, events!inner(creator_id)", { count: "exact", head: true })
      .eq("events.creator_id", me)
      .gte("sent_at", since);
    if ((count || 0) >= 3) return json({ sent: 0, reason: "limite du jour" });

    // Une seule alerte par activité.
    const { error: already } = await admin.from("activity_alerts").insert({ event_id });
    if (already) return json({ sent: 0, reason: "déjà envoyée" });

    // Qui pratique cette catégorie : organisateurs et participants d'activités précédentes.
    const { data: same } = await admin
      .from("events").select("id, creator_id").eq("category", event.category)
      .neq("id", event_id).order("starts_at", { ascending: false }).limit(200);
    const ids = (same || []).map((e) => e.id);
    const { data: joined } = ids.length
      ? await admin.from("event_members").select("user_id").in("event_id", ids)
      : { data: [] };
    const interested = new Set<string>([
      ...(same || []).map((e) => e.creator_id),
      ...(joined || []).map((m) => m.user_id),
    ]);

    // On retire l'organisateur, les personnes déjà inscrites et les blocages.
    interested.delete(me);
    const { data: inside } = await admin.from("event_members").select("user_id").eq("event_id", event_id);
    (inside || []).forEach((m) => interested.delete(m.user_id));
    const { data: blocks } = await admin
      .from("blocks").select("blocker_id, blocked_id").or(`blocker_id.eq.${me},blocked_id.eq.${me}`);
    (blocks || []).forEach((b) => interested.delete(b.blocker_id === me ? b.blocked_id : b.blocker_id));
    if (!interested.size) return json({ sent: 0 });

    const { data: allowed } = await admin
      .from("profiles").select("id").in("id", [...interested])
      .eq("approved", true).eq("is_suspended", false);
    const recipients = (allowed || []).map((p) => p.id);
    if (!recipients.length) return json({ sent: 0 });

    const { data: subscriptions } = await admin
      .from("push_subscriptions").select("id, endpoint, p256dh, auth").in("user_id", recipients);

    webpush.setVapidDetails(env("VAPID_SUBJECT"), env("VAPID_PUBLIC_KEY"), env("VAPID_PRIVATE_KEY"));

    const when = new Date(event.starts_at).toLocaleString("fr-FR", {
      timeZone: "Europe/Paris", weekday: "long", day: "numeric", month: "long",
      hour: "2-digit", minute: "2-digit",
    });
    const body = `${creator.first_name} propose « ${event.title} » ${when}. Il reste de la place !`;

    let sent = 0;
    for (const sub of subscriptions || []) {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          JSON.stringify({ title: "REJOINS", body, url: "/" }),
        );
        sent++;
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) {
          await admin.from("push_subscriptions").delete().eq("id", sub.id);
        } else {
          console.error("Erreur push :", error);
        }
      }
    }
    return json({ sent });
  } catch (error) {
    console.error("Erreur notify-activity :", error);
    return json({ error: "Erreur lors de l'envoi" }, 500);
  }
});
