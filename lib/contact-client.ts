type BuildBrief = {
  name: string;
  email: string;
  need: string;
  brief: string;
  timestamp: string;
};

// A successful HTTP response is insufficient if a proxy returns HTML or an
// unexpected response. The contact endpoint explicitly acknowledges with ok:true.
export async function submitBuildBrief(payload: BuildBrief, fetcher: typeof fetch = fetch): Promise<void> {
  const response = await fetcher("/api/contact", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error("Contact request failed");
  }
  const result: unknown = await response.json();
  if (!result || typeof result !== "object" || !("ok" in result) || result.ok !== true) {
    throw new Error("Contact request was not acknowledged");
  }
}
