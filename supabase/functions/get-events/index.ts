const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
if (req.method !== "GET" && req.method !== "POST") {
  
    return new Response(
      JSON.stringify({ error: "Méthode non autorisée" }),
      {
        status: 405,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }

  try {
    const apiKey = Deno.env.get("DATATOURISME_API_KEY");

    if (!apiKey) {
      throw new Error("Clé DATAtourisme manquante dans Supabase");
    }

    const incomingUrl = new URL(req.url);
    const body = req.method === "POST" ? await req.json() : {};
    const city = typeof body.city === "string" ? body.city.trim() : "";
    let geoDistance = "";

if (city) {
  const geoResponse = await fetch(
    `https://api-adresse.data.gouv.fr/search/?q=${encodeURIComponent(city)}&limit=1`
  );

  const geoData = await geoResponse.json();
  const coordinates = geoData?.features?.[0]?.geometry?.coordinates;

  if (coordinates) {
    geoDistance = `${coordinates[1]},${coordinates[0]},30km`;
  }
}
    const apiUrl = new URL(
      "https://api.datatourisme.fr/v1/entertainmentAndEvent",
    );

    apiUrl.searchParams.set("lang", "fr");
    apiUrl.searchParams.set("page_size", "20");

    const search = incomingUrl.searchParams.get("search");
    const page = incomingUrl.searchParams.get("page");
    if (!geoDistance) {
  geoDistance = incomingUrl.searchParams.get("geo_distance") || "";
}

    if (search) {
      apiUrl.searchParams.set("search", search.slice(0, 150));
    }

    if (page && /^\d+$/.test(page)) {
      apiUrl.searchParams.set("page", page);
    }

    if (geoDistance) {
      apiUrl.searchParams.set("geo_distance", geoDistance);
    }

    const request = {
      headers: {
        "X-API-Key": apiKey,
        "Accept": "application/json",
      },
    };

    // Demander aussi les dates (takesPlaceAt). Si DATAtourisme refuse, on garde la demande habituelle.
    const datedUrl = new URL(apiUrl);
    datedUrl.searchParams.set(
      "fields",
      "uuid,uri,label,type,isLocatedAt.geo,isLocatedAt.address,hasBeenCreatedBy,lastUpdate,hasContact,hasMainRepresentation,hasDescription,takesPlaceAt",
    );

    let response = await fetch(datedUrl.toString(), request);

    if (!response.ok) {
      console.error("Dates refusées par DATAtourisme :", response.status, await response.text());
      response = await fetch(apiUrl.toString(), request);
    }

    if (!response.ok) {
      throw new Error(`DATAtourisme : erreur ${response.status}`);
    }

    const data = await response.json();

    return new Response(JSON.stringify(data), {
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
      },
    });
  } catch (error) {
    console.error("Erreur get-events :", error);

    return new Response(
      JSON.stringify({ error: "Impossible de récupérer les événements." }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
