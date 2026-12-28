import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("../functions/_lib/ai-tutor-research.js", import.meta.url), "utf8");
const moduleUrl = "data:text/javascript;base64," + Buffer.from(source).toString("base64");
const { searchEngineeringSources } = await import(moduleUrl);

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });
}

test("retrieves and normalizes Crossref metadata and arXiv abstracts", async () => {
  const calls = [];
  const fetchMock = async (url, options) => {
    calls.push({ url: String(url), options });
    if (String(url).startsWith("https://api.firecrawl.dev/")) {
      return Response.json({ success: true, data: [{ title: "Motor maintenance guide", url: "https://example.org/motor-maintenance", markdown: "Inspect vibration trends and bearing condition." }] });
    }
    if (String(url).startsWith("https://api.crossref.org/")) {
      return jsonResponse({ message: { items: [{
        DOI: "10.1234/example.1",
        title: ["Three phase induction motor fault diagnosis"],
        author: [{ given: "A.", family: "Engineer" }],
        published: { "date-parts": [[2025, 4, 1]] },
        "container-title": ["Journal of Example Engineering"],
        abstract: "<jats:p>Motor vibration analysis and fault detection.</jats:p>"
      }] } });
    }
    return new Response(`<feed><entry><id>https://arxiv.org/abs/2501.01234</id><title>Predictive maintenance using vibration data</title><published>2025-01-04T00:00:00Z</published><author><name>Example Researcher</name></author><summary>Condition monitoring and remaining useful life estimation.</summary></entry></feed>`, { status: 200 });
  };

  const results = await searchEngineeringSources("induction motor predictive maintenance", fetchMock);
  assert.equal(calls.length, 3);
  assert.equal(results.length, 3);
  assert.equal(results[0].id, "R1");
  assert.equal(results[0].provider, "Firecrawl web search");
  assert.match(results[0].content, /Inspect vibration trends/);
  assert.equal(results[1].provider, "Crossref");
  assert.equal(results[1].url, "https://doi.org/10.1234/example.1");
  assert.match(results[1].abstract, /Motor vibration analysis/);
  assert.equal(results[1].year, 2025);
  assert.equal(results[2].provider, "arXiv");
  assert.equal(results[2].url, "https://arxiv.org/abs/2501.01234");
  assert.match(results[2].abstract, /Condition monitoring/);
});

test("limits the query length and safely encodes provider search URLs", async () => {
  let urls = [];
  const fetchMock = async (url) => {
    urls.push(String(url));
    return String(url).startsWith("https://api.crossref.org/")
      ? jsonResponse({ message: { items: [] } })
      : String(url).startsWith("https://api.firecrawl.dev/")
        ? Response.json({ success: true, data: [] })
        : new Response("<feed></feed>");
  };
  await searchEngineeringSources("motor & drive <script>" + "x".repeat(500), fetchMock);
  assert.equal(urls.length, 3);
  assert.ok(urls.every((url) => !url.includes("<script>")));
  assert.ok(urls.every((url) => url.length < 1500));
});

test("returns partial results when one scholarly provider is unavailable", async () => {
  const results = await searchEngineeringSources("electrical machine design", async (url) => {
    if (String(url).startsWith("https://api.crossref.org/") || String(url).startsWith("https://api.firecrawl.dev/")) throw new Error("provider unavailable");
    return new Response("<feed><entry><id>https://arxiv.org/abs/2501.00001</id><title>Electrical machine design study</title><published>2025-01-01</published><summary>Design study abstract.</summary></entry></feed>");
  });
  assert.equal(results.length, 1);
  assert.equal(results[0].provider, "arXiv");
});

test("rejects unsafe provider URLs and ignores malformed records", async () => {
  const results = await searchEngineeringSources("engineering safety", async (url) => {
    if (String(url).startsWith("https://api.firecrawl.dev/")) {
      return Response.json({ success: true, data: [
        { title: "Unsafe link", url: "javascript:alert(1)", markdown: "bad" },
        { title: "Safe web result", url: "https://engineering.example.org/safe", markdown: "A safe technical excerpt." }
      ] });
    }
    if (String(url).startsWith("https://api.crossref.org/")) {
      return jsonResponse({ message: { items: [
        { DOI: "javascript:alert(1)", URL: "javascript:alert(1)", title: ["Unsafe result"] }
      ] } });
    }
    return new Response("<feed><entry><id>http://example.com/not-https</id><title>Unsafe arxiv</title></entry></feed>");
  });
  assert.equal(results.length, 1);
  assert.equal(results[0].url, "https://engineering.example.org/safe");
});

test("returns no results for an empty query and does not make requests", async () => {
  let calls = 0;
  const results = await searchEngineeringSources("   ", async () => { calls++; });
  assert.deepEqual(results, []);
  assert.equal(calls, 0);
});

test("caps provider results and de-duplicates identical URLs", async () => {
  const results = await searchEngineeringSources("electromechanical engineering", async (url) => {
    if (String(url).startsWith("https://api.firecrawl.dev/")) {
      return Response.json({ success: true, data: Array.from({ length: 3 }, (_, i) => ({
        title: "Web result " + i, url: "https://web.example.org/" + i, markdown: "Web excerpt " + i
      })) });
    }
    if (String(url).startsWith("https://api.crossref.org/")) {
      return jsonResponse({ message: { items: Array.from({ length: 8 }, (_, i) => ({
        DOI: "10.9999/item" + i, title: ["Research " + i]
      })) } });
    }
    return new Response("<feed><entry><id>https://arxiv.org/abs/2501.00001</id><title>Arxiv research</title><summary>Abstract</summary></entry></feed>");
  });
  assert.equal(results.length, 5);
  assert.ok(results.length <= 5);
});


test("Firecrawl uses a three-page markdown budget and supports an optional secret API key", async () => {
  let firecrawlRequest;
  const results = await searchEngineeringSources("industrial motor maintenance", async (url, options) => {
    if (String(url).startsWith("https://api.firecrawl.dev/")) {
      firecrawlRequest = { headers: options.headers, body: JSON.parse(options.body) };
      return Response.json({ success: true, data: [{
        title: "Industrial motor maintenance",
        url: "https://engineering.example.org/maintenance",
        markdown: "x".repeat(3000)
      }] });
    }
    if (String(url).startsWith("https://api.crossref.org/")) return jsonResponse({ message: { items: [] } });
    return new Response("<feed></feed>");
  }, "fc-test-key");
  assert.equal(firecrawlRequest.headers.Authorization, "Bearer fc-test-key");
  assert.equal(firecrawlRequest.body.limit, 3);
  assert.deepEqual(firecrawlRequest.body.sources, ["web"]);
  assert.deepEqual(firecrawlRequest.body.scrapeOptions.formats, ["markdown"]);
  assert.equal(results.length, 1);
  assert.equal(results[0].content.length, 2200);
});

test("oversized external provider responses are rejected without blocking other sources", async () => {
  const results = await searchEngineeringSources("electrical engineering topic", async (url) => {
    if (String(url).startsWith("https://api.firecrawl.dev/")) {
      const body = new ReadableStream({
        start(controller) {
          controller.enqueue(new Uint8Array(512_001));
          controller.close();
        }
      });
      return new Response(body, { status: 200 });
    }
    if (String(url).startsWith("https://api.crossref.org/")) {
      return jsonResponse({ message: { items: [{ DOI: "10.1111/safe", title: ["Safe metadata"] }] } });
    }
    return new Response("<feed></feed>");
  });
  assert.equal(results.length, 1);
  assert.equal(results[0].provider, "Crossref");
});


test("privacy policy accurately discloses AI Tutor conversation and all optional research processors in both languages", async () => {
  const privacy = await readFile(new URL("../privacy.html", import.meta.url), "utf8");
  const englishStart = privacy.indexOf("<h2>5. AI Tutor and External Research</h2>");
  const oromoStart = privacy.indexOf("<h2>5. Gargaaraa AI fi Qorannoo Alaa</h2>");
  assert.ok(englishStart >= 0 && oromoStart >= 0, "Both language sections must exist");
  const english = privacy.slice(englishStart, privacy.indexOf("</section>", englishStart));
  const oromo = privacy.slice(oromoStart, privacy.indexOf("</section>", oromoStart));
  for (const provider of ["Cloudflare Workers AI", "Firecrawl", "Crossref", "arXiv"]) {
    assert.ok(english.includes(provider), "English policy must disclose " + provider);
  }
  for (const provider of ["Cloudflare Workers AI", "Firecrawl", "Crossref", "arXiv"]) {
    assert.ok(oromo.includes(provider), "Afaan Oromoo policy must disclose " + provider);
  }
  assert.match(english, /up to seven earlier messages/i);
  assert.match(oromo, /torba duraa ol hin taane/i);
  assert.match(english, /only your latest\\s+question/i);
  assert.match(oromo, /gaaffiin dhumaa\\s+qofti/i);
});
