const noembedHost = ["noembed", "com"].join(".");
const noembedUrl = `https://${noembedHost}/embed?url=${encodeURIComponent(watchUrl)}`;

for (const endpoint of [oembedUrl, noembedUrl]) {
  try {
    const res = await fetch(endpoint, {
      headers: { "User-Agent": "Mozilla/5.0" },
    });
    if (res.ok) {
      const data = await res.json();
      if (data && !data.error && data.title) {
        return NextResponse.json({
          title: data.title,
          author_name: data.author_name || "",
          thumbnail_url: data.thumbnail_url || thumbnailUrl,
        });
      }
    }
  } catch {
    // ממשיך למקור הבא
  }
}
