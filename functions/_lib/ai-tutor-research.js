const FIRECRAWL_ENDPOINT = "https://api.firecrawl.dev/v2/search";
const CROSSREF_ENDPOINT = "https://api.crossref.org/works";
const ARXIV_ENDPOINT = "https://export.arxiv.org/api/query";
const MAX_QUERY_CHARS = 180;
// Limit web retrieval to three pages: Firecrawl search plus page scraping stays within its free-credit model.
const MAX_RESULTS_PER_PROVIDER = 3;
const MAX_ABSTRACT_CHARS = 1800;
const MAX_WEB_CONTENT_CHARS = 2200;

function cleanText(value, limit = MAX_ABSTRACT_CHARS) {
  return String(value ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, limit);
}

function safeHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

function firecrawlSources(payload) {
  const records = Array.isArray(payload?.data)
    ? payload.data
    : Array.isArray(payload?.data?.web)
      ? payload.data.web
      : [];
  return records.slice(0, MAX_RESULTS_PER_PROVIDER).flatMap((item) => {
    const title = cleanText(item?.title, 240);
    const url = safeHttpUrl(item?.url);
    if (!title || !url) return [];
    let domain = "";
    try { domain = new URL(url).hostname; } catch {}
    const content = cleanText(item?.markdown || item?.description || item?.snippet, MAX_WEB_CONTENT_CHARS);
    return [{
      provider: "Firecrawl web search",
      title,
      url,
      authors: [],
      year: null,
      publication: domain,
      abstract: "",
      content
    }];
  });
}

async function readLimitedText(response, maxBytes = 512_000) {
  const declaredLength = response.headers.get("content-length");
  if (declaredLength && /^\d+$/.test(declaredLength) && Number(declaredLength) > maxBytes) {
    await response.body?.cancel();
    throw new Error("Research provider response exceeded the size limit.");
  }
  if (!response.body) return "";
  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new Error("Research provider response exceeded the size limit.");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

async function requestFirecrawl(query, fetchImpl, apiKey) {
  const headers = { Accept: "application/json", "Content-Type": "application/json" };
  if (typeof apiKey === "string" && apiKey.trim()) {
    headers.Authorization = "Bearer " + apiKey.trim();
  }
  const response = await fetchImpl(FIRECRAWL_ENDPOINT, {
    method: "POST",
    headers,
    body: JSON.stringify({
      query,
      limit: MAX_RESULTS_PER_PROVIDER,
      sources: ["web"],
      scrapeOptions: { formats: ["markdown"], onlyMainContent: true }
    }),
    signal: AbortSignal.timeout(12_000),
    redirect: "error"
  });
  if (!response.ok) throw new Error("Web search provider returned HTTP " + response.status);
  const payload = JSON.parse(await readLimitedText(response));
  if (payload?.success !== true) throw new Error("Web search provider returned an unsuccessful result.");
  return firecrawlSources(payload);
}

function crossrefSources(payload) {
  const items = Array.isArray(payload?.message?.items) ? payload.message.items : [];
  return items.slice(0, MAX_RESULTS_PER_PROVIDER).flatMap((item) => {
    const title = cleanText(item?.title?.[0], 240);
    const doi = cleanText(item?.DOI, 160);
    const validDoi = /^10\.\d{4,9}\/[-._;()/:A-Z0-9]+$/i.test(doi);
    const url = validDoi ? safeHttpUrl("https://doi.org/" + doi) : safeHttpUrl(item?.URL);
    if (!title || !url) return [];
    const authors = Array.isArray(item.author)
      ? item.author.slice(0, 4).map((author) => cleanText([author.given, author.family].filter(Boolean).join(" "), 80)).filter(Boolean)
      : [];
    const dateParts = item.published?.["date-parts"]?.[0];
    const year = Array.isArray(dateParts) && Number.isInteger(dateParts[0]) ? dateParts[0] : null;
    return [{
      provider: "Crossref",
      title,
      url,
      authors,
      year,
      abstract: cleanText(item.abstract),
      publication: cleanText(item["container-title"]?.[0], 160)
    }];
  });
}

function arxivSources(xml) {
  const entries = String(xml).match(/<entry>[\s\S]*?<\/entry>/g) || [];
  return entries.slice(0, MAX_RESULTS_PER_PROVIDER).flatMap((entry) => {
    const value = (tag) => {
      const match = entry.match(new RegExp("<" + tag + "(?:\\s[^>]*)?>([\\s\\S]*?)<\\/" + tag + ">"));
      return match ? cleanText(match[1], tag === "summary" ? MAX_ABSTRACT_CHARS : 240) : "";
    };
    const title = value("title");
    const url = safeHttpUrl(value("id"));
    if (!title || !url) return [];
    const published = value("published");
    const yearMatch = published.match(/^(\d{4})-/);
    const authors = [...entry.matchAll(/<author>[\s\S]*?<name>([\s\S]*?)<\/name>[\s\S]*?<\/author>/g)]
      .slice(0, 4).map((match) => cleanText(match[1], 80)).filter(Boolean);
    return [{
      provider: "arXiv",
      title,
      url,
      authors,
      year: yearMatch ? Number(yearMatch[1]) : null,
      abstract: value("summary"),
      publication: "arXiv preprint"
    }];
  });
}

async function requestText(fetchImpl, url, accept) {
  const response = await fetchImpl(url, {
    method: "GET",
    headers: { Accept: accept, "User-Agent": "EME-AI-Tutor/1.0 (educational research retrieval)" },
    signal: AbortSignal.timeout(6500),
    redirect: "error"
  });
  if (!response.ok) throw new Error("Research provider returned HTTP " + response.status);
  return readLimitedText(response);
}

/**
 * Searches the public web plus free scholarly metadata sources. Results are
 * discovery aids, not proof of peer review or technical correctness.
 */
export async function searchEngineeringSources(query, fetchImpl = fetch, firecrawlApiKey = "") {
  const safeQuery = cleanText(query, MAX_QUERY_CHARS);
  if (!safeQuery) return [];

  const crossrefUrl = CROSSREF_ENDPOINT + "?query.bibliographic=" +
    encodeURIComponent(safeQuery) + "&rows=" + MAX_RESULTS_PER_PROVIDER +
    "&select=DOI,title,author,published,URL,container-title,abstract";
  const arxivUrl = ARXIV_ENDPOINT + "?search_query=all:" +
    encodeURIComponent(safeQuery) + "&start=0&max_results=" + MAX_RESULTS_PER_PROVIDER +
    "&sortBy=relevance&sortOrder=descending";

  const [webResult, crossrefResult, arxivResult] = await Promise.allSettled([
    requestFirecrawl(safeQuery, fetchImpl, firecrawlApiKey),
    requestText(fetchImpl, crossrefUrl, "application/json").then((body) => JSON.parse(body)).then(crossrefSources),
    requestText(fetchImpl, arxivUrl, "application/atom+xml, application/xml, text/xml").then(arxivSources)
  ]);

  const results = [];
  if (webResult.status === "fulfilled") results.push(...webResult.value);
  if (crossrefResult.status === "fulfilled") results.push(...crossrefResult.value);
  if (arxivResult.status === "fulfilled") results.push(...arxivResult.value);

  const seen = new Set();
  return results.filter((source) => {
    const key = source.url.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 5).map((source, index) => ({
    id: "R" + (index + 1),
    ...source
  }));
}
