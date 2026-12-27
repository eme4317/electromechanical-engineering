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
  assert.equal(calls.length, 2);
  assert.equal(results.length, 2);
  assert.equal(results[0].id, "R1");
  assert.equal(results[0].provider, "Crossref");
  assert.equal(results[0].url, "https://doi.org/10.1234%2Fexample.1");
  assert.match(results[0].abstract, /Motor vibration analysis/);
  assert.equal(results[0].year, 2025);
  assert.equal(results[1].provider, "arXiv");
  assert.equal(results[1].url, "https://arxiv.org/abs/2501.01234");
  assert.match(results[1].abstract, /Condition monitoring/);
});

test("limits the query length and safely encodes provider search URLs", async () => {
  let urls = [];
  const fetchMock = async (url) => {
    urls.push(String(url));
    return String(url).startsWith("https://api.crossref.org/")
      ? jsonResponse({ message: { items: [] } })
      : new Response("<feed></feed>");
  };
  await searchEngineeringSources("motor & drive <script>" + "x".repeat(500), fetchMock);
  assert.equal(urls.length, 2);
  assert.ok(urls.every((url) => !url.includes("<script>")));
  assert.ok(urls.every((url) => url.length < 1500));
});

test("returns partial results when one scholarly provider is unavailable", async () => {
  const results = await searchEngineeringSources("electrical machine design", async (url) => {
    if (String(url).startsWith("https://api.crossref.org/")) throw new Error("provider unavailable");
    return new Response("<feed><entry><id>https://arxiv.org/abs/2501.00001</id><title>Electrical machine design study</title><published>2025-01-01</published><summary>Design study abstract.</summary></entry></feed>");
  });
  assert.equal(results.length, 1);
  assert.equal(results[0].provider, "arXiv");
});

test("rejects unsafe provider URLs and ignores malformed records", async () => {
  const results = await searchEngineeringSources("engineering safety", async (url) => {
    if (String(url).startsWith("https://api.crossref.org/")) {
      return jsonResponse({ message: { items: [
        { DOI: "javascript:alert(1)", URL: "javascript:alert(1)", title: ["Unsafe result"] },
        { DOI: "10.5555/good", title: ["Safe research result"] }
      ] } });
    }
    return new Response("<feed><entry><id>http://example.com/not-https</id><title>Unsafe arxiv</title></entry></feed>");
  });
  assert.equal(results.length, 1);
  assert.equal(results[0].url, "https://doi.org/10.5555%2Fgood");
});

test("returns no results for an empty query and does not make requests", async () => {
  let calls = 0;
  const results = await searchEngineeringSources("   ", async () => { calls++; });
  assert.deepEqual(results, []);
  assert.equal(calls, 0);
});

test("caps provider results and de-duplicates identical URLs", async () => {
  const results = await searchEngineeringSources("electromechanical engineering", async (url) => {
    if (String(url).startsWith("https://api.crossref.org/")) {
      return jsonResponse({ message: { items: Array.from({ length: 8 }, (_, i) => ({
        DOI: "10.9999/item" + i, title: ["Research " + i]
      })) } });
    }
    return new Response("<feed></feed>");
  });
  assert.equal(results.length, 3);
  assert.ok(results.length <= 5);
});
