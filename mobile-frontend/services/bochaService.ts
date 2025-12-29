import { SearchResult } from "../types";

const BOCHA_API_KEY = process.env.BOCHA_API_KEY || ''; // Ensure this is set in your environment
const BOCHA_API_URL = 'https://api.bochaai.com/v1/web-search';

export const searchWeb = async (query: string): Promise<SearchResult[]> => {
  if (!BOCHA_API_KEY) {
    console.warn("Bocha API Key is missing. Skipping search.");
    return [];
  }

  try {
    const response = await fetch(BOCHA_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${BOCHA_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        query: query,
        freshness: 'noLimit', // Can be 'oneDay', 'oneWeek', 'oneMonth', 'oneYear', 'noLimit'
        summary: true,
        count: 5
      })
    });

    if (!response.ok) {
      throw new Error(`Bocha API Error: ${response.statusText}`);
    }

    const data = await response.json();

    // Map Bocha response format to our SearchResult interface
    // Assuming Bocha returns { data: { webPages: { value: [...] } } } or similar
    // Adjust based on actual response structure if different.
    const results = data.data?.webPages?.value || [];

    return results.map((item: any) => ({
      name: item.name,
      url: item.url,
      snippet: item.snippet || item.summary,
      dateLastCrawled: item.dateLastCrawled,
      icon: item.displayUrl // Often APIs don't return favicon directly, using displayUrl as placeholder or fallback
    }));

  } catch (error) {
    console.error("Web Search Failed:", error);
    return [];
  }
};