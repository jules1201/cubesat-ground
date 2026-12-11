import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

/**
 * Parse un fichier LCOV et retourne les métriques par fichier et globales.
 * @param {string} lcovContent
 */
function parseLcov(lcovContent) {
  const files = [];
  let current = null;

  for (const rawLine of lcovContent.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line.startsWith("SF:")) {
      current = { file: line.slice(3), found: 0, hit: 0 };
    } else if (line.startsWith("LF:") && current) {
      current.found = Number.parseInt(line.slice(3), 10) || 0;
    } else if (line.startsWith("LH:") && current) {
      current.hit = Number.parseInt(line.slice(3), 10) || 0;
    } else if (line === "end_of_record" && current) {
      files.push(current);
      current = null;
    }
  }

  if (current) {
    files.push(current);
  }

  const totalFound = files.reduce((sum, entry) => sum + entry.found, 0);
  const totalHit = files.reduce((sum, entry) => sum + entry.hit, 0);
  const percentage =
    totalFound === 0 ? 0 : Math.round((totalHit / totalFound) * 1000) / 10;

  return { files, totalFound, totalHit, percentage };
}

/**
 * Détermine la couleur du badge selon le pourcentage de couverture.
 * @param {number} percentage
 */
function pickBadgeColor(percentage) {
  if (percentage >= 90) return "#4c1";
  if (percentage >= 80) return "#97ca00";
  if (percentage >= 70) return "#a4a61d";
  if (percentage >= 60) return "#dfb317";
  if (percentage >= 50) return "#fe7d37";
  return "#e05d44";
}

/**
 * Formate le pourcentage affiché sur le badge.
 * @param {number} percentage
 */
function formatPercent(percentage) {
  return Number.isInteger(percentage)
    ? `${percentage}%`
    : `${percentage.toFixed(1)}%`;
}

/**
 * Échappe les caractères spéciaux XML/HTML.
 * @param {string} text
 */
function escapeXml(text) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/**
 * Génère un badge SVG autonome (sans service tiers).
 * @param {string} label
 * @param {string} valueText
 * @param {string} color
 */
function renderBadgeSvg(label, valueText, color) {
  const labelWidth = Math.max(60, label.length * 6 + 12);
  const valueWidth = Math.max(46, valueText.length * 7 + 14);
  const totalWidth = labelWidth + valueWidth;
  const labelCenter = Math.round((labelWidth / 2) * 10);
  const valueCenter = Math.round((labelWidth + valueWidth / 2) * 10);
  const safeLabel = escapeXml(label);
  const safeValue = escapeXml(valueText);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="20" role="img" aria-label="${safeLabel}: ${safeValue}">
  <title>${safeLabel}: ${safeValue}</title>
  <linearGradient id="s" x2="0" y2="100%">
    <stop offset="0" stop-color="#bbb" stop-opacity=".1"/>
    <stop offset="1" stop-opacity=".1"/>
  </linearGradient>
  <clipPath id="r">
    <rect width="${totalWidth}" height="20" rx="3" fill="#fff"/>
  </clipPath>
  <g clip-path="url(#r)">
    <rect width="${labelWidth}" height="20" fill="#555"/>
    <rect x="${labelWidth}" width="${valueWidth}" height="20" fill="${color}"/>
    <rect width="${totalWidth}" height="20" fill="url(#s)"/>
  </g>
  <g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" text-rendering="geometricPrecision" font-size="110">
    <text aria-hidden="true" x="${labelCenter}" y="150" fill="#010101" fill-opacity=".3" transform="scale(.1)">${safeLabel}</text>
    <text x="${labelCenter}" y="140" transform="scale(.1)">${safeLabel}</text>
    <text aria-hidden="true" x="${valueCenter}" y="150" fill="#010101" fill-opacity=".3" transform="scale(.1)">${safeValue}</text>
    <text x="${valueCenter}" y="140" transform="scale(.1)">${safeValue}</text>
  </g>
</svg>
`;
}

/**
 * Génère une page HTML récapitulative autonome pour la branche gh-pages.
 */
function renderHtmlReport(summary, valueText) {
  const rows = summary.files
    .map((entry) => {
      const relPath = path.relative(process.cwd(), entry.file) || entry.file;
      const pct =
        entry.found === 0
          ? 0
          : Math.round((entry.hit / entry.found) * 1000) / 10;
      return `        <tr>
          <td><code>${escapeXml(relPath.replaceAll("\\", "/"))}</code></td>
          <td>${entry.hit} / ${entry.found}</td>
          <td>${formatPercent(pct)}</td>
        </tr>`;
    })
    .join("\n");

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Couverture des tests</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; max-width: 760px; margin: 2rem auto; padding: 0 1rem; color: #1f2937; }
    h1 { font-size: 1.5rem; margin-bottom: 0.75rem; }
    table { width: 100%; border-collapse: collapse; margin-top: 1rem; }
    th, td { border: 1px solid #d1d5db; padding: 0.5rem 0.75rem; text-align: left; }
    th { background: #f3f4f6; }
  </style>
</head>
<body>
  <h1>Couverture des tests</h1>
  <p><img src="./badges/coverage.svg" alt="Couverture des tests : ${escapeXml(valueText)}"></p>
  <p>Total : <strong>${summary.totalHit} / ${summary.totalFound}</strong> lignes couvertes (${escapeXml(valueText)}).</p>
  <table>
    <thead>
      <tr>
        <th>Fichier</th>
        <th>Lignes couvertes</th>
        <th>Pourcentage</th>
      </tr>
    </thead>
    <tbody>
${rows}
    </tbody>
  </table>
</body>
</html>
`;
}

function writeGithubSummary(summary, valueText) {
  const summaryPath = process.env.GITHUB_STEP_SUMMARY;
  if (!summaryPath) return;

  const lines = [
    "### Couverture des tests",
    "",
    `Couverture globale : **${valueText}** (${summary.totalHit}/${summary.totalFound} lignes).`,
    "",
    "| Fichier | Lignes couvertes | Couverture |",
    "| :--- | :---: | :---: |",
  ];

  for (const entry of summary.files) {
    const relPath = (path.relative(process.cwd(), entry.file) || entry.file).replaceAll("\\", "/");
    const pct =
      entry.found === 0
        ? 0
        : Math.round((entry.hit / entry.found) * 1000) / 10;
    lines.push(`| \`${relPath}\` | ${entry.hit}/${entry.found} | ${formatPercent(pct)} |`);
  }

  lines.push("");
  appendFileSync(summaryPath, `${lines.join("\n")}\n`, "utf8");
}

function main() {
  const lcovPath = process.argv[2] ?? "coverage/lcov.info";
  const outputSvgPath = process.argv[3] ?? "coverage-report/badges/coverage.svg";
  const outputHtmlPath = process.argv[4];
  const badgeLabel = process.argv[5] ?? "couverture";

  const lcovContent = readFileSync(lcovPath, "utf8");
  const summary = parseLcov(lcovContent);
  const valueText = formatPercent(summary.percentage);
  const color = pickBadgeColor(summary.percentage);
  const svg = renderBadgeSvg(badgeLabel, valueText, color);

  mkdirSync(path.dirname(outputSvgPath), { recursive: true });
  writeFileSync(outputSvgPath, svg, "utf8");

  if (outputHtmlPath) {
    mkdirSync(path.dirname(outputHtmlPath), { recursive: true });
    writeFileSync(outputHtmlPath, renderHtmlReport(summary, valueText), "utf8");
  }

  writeGithubSummary(summary, valueText);
  console.log(
    `Badge de couverture généré : ${valueText} (${summary.totalHit}/${summary.totalFound} lignes) -> ${outputSvgPath}`
  );
}

main();
