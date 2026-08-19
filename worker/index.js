export default {
  async fetch(request, environment) {
    if (!environment.ASSETS) {
      return new Response("STATIC ASSET BINDING UNAVAILABLE", {
        status: 500,
        headers: { "Content-Type": "text/plain; charset=utf-8" }
      });
    }

    const response = await environment.ASSETS.fetch(request);
    if (response.status !== 404 || request.method !== "GET") return response;

    const fallbackUrl = new URL("/index.html", request.url);
    return environment.ASSETS.fetch(new Request(fallbackUrl, request));
  }
};
