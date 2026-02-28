
function parseSummary(text: string) {
  const sections = {
    keyPoints: [] as string[],
    decisions: [] as string[],
    actionItems: [] as string[],
  };

  if (!text) return sections;

  // Helper to extract section content
  const extractSection = (startMarker: string, endMarkers: string[]) => {
    const startIndex = text.indexOf(startMarker);
    if (startIndex === -1) return "";
    
    let endIndex = text.length;
    for (const marker of endMarkers) {
      const idx = text.indexOf(marker, startIndex + startMarker.length);
      if (idx !== -1 && idx < endIndex) {
        endIndex = idx;
      }
    }
    
    return text.slice(startIndex + startMarker.length, endIndex).trim();
  };

  // Extract raw text blocks based on backend prompt headers
  const topicsText = extractSection("**Topik Utama:**", ["**Poin Diskusi Penting:**", "**Keputusan yang Diambil:**", "**Rencana Tindak Lanjut (Action Items):**"]);
  const pointsText = extractSection("**Poin Diskusi Penting:**", ["**Keputusan yang Diambil:**", "**Rencana Tindak Lanjut (Action Items):**"]);
  const decisionsText = extractSection("**Keputusan yang Diambil:**", ["**Rencana Tindak Lanjut (Action Items):**"]);
  const actionsText = extractSection("**Rencana Tindak Lanjut (Action Items):**", []);

  // Helper to process lines into array (handling both "- " and "1. " bullets)
  const processLines = (block: string) => {
    return block.split('\n')
      .map(line => line.trim())
      .filter(line => line.startsWith('-') || line.match(/^\d+\./))
      .map(line => line.replace(/^- /, '').replace(/^\d+\. /, '').trim());
  };

  // Map to frontend categories
  sections.keyPoints = [...processLines(topicsText), ...processLines(pointsText)];
  sections.decisions = processLines(decisionsText);
  sections.actionItems = processLines(actionsText);

  return sections;
}

const rawMarkdown = `
**Ringkasan Rapat**

**Topik Utama:**
- Pemberian dana hibah

**Poin Diskusi Penting:**
- Penggunaan dana

**Keputusan yang Diambil:**
- Menggunakan dana hibah

**Rencana Tindak Lanjut (Action Items):**
- Mengumpulkan dana
`;

const textContent = `
Ringkasan Rapat

Topik Utama:
- Pemberian dana hibah

Poin Diskusi Penting:
- Penggunaan dana

Keputusan yang Diambil:
- Menggunakan dana hibah

Rencana Tindak Lanjut (Action Items):
- Mengumpulkan dana
`;

console.log("--- Raw Markdown Test ---");
const res1 = parseSummary(rawMarkdown);
console.log("Decisions:", res1.decisions); // Should have 1 item

console.log("\n--- TextContent Test (Simulating DOM) ---");
const res2 = parseSummary(textContent);
console.log("Decisions:", res2.decisions); // Should be empty because markers are missing asterisks
