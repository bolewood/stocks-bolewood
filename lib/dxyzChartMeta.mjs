// Notice.co 2Y charts captured Oct 1, 2026 (images in public/dxyz-charts/<k>.jpg).
// Keyed by /dxyz portfolio-map tile name (lib/dxyzMap.mjs). c = 2Y % change
// Notice showed; null = no Notice page. Dated layer: values do not update.
export const CHART_CAPTURED = "Oct 1, 2026";
export const CHART_META = {
  Anthropic: { k: "anthropic", c: 2035.82, s: "AI lab" },
  OpenAI: { k: "openai", c: 249.98, s: "AI lab", note: "Equity SPV (incl. the Aug 13 lot), the Oct 13 Series D lot and PPUs" },
  SpaceX: { k: "spacex", c: 522.89, s: "Space · public since June" },
  OpenEvidence: { k: "openevidence", c: 1693.54, s: "AI app" },
  "Shield AI": { k: "shieldai", c: 287.35, s: "Defense" },
  Databricks: { k: "databricks", c: 193.75, s: "AI infra" },
  Revolut: { k: "revolut", c: 196.06, s: "Fintech" },
  "CHAOS Industries": { k: "chaos", c: 49.14, s: "Defense", note: "History starts mid-2025" },
  Hermeus: { k: "hermeus", c: 124.47, s: "Aerospace" },
  "Beast Industries": { k: "beast", c: null, s: "Consumer" },
  Mercury: { k: "mercury", c: 127.59, s: "Fintech" },
  Fluidstack: { k: "fluidstack", c: 807.72, s: "AI infra", note: "History starts early 2025" },
  Tenstorrent: { k: "tenstorrent", c: 43.05, s: "AI chips" },
  "General Intuition": { k: "ferox", c: null, s: "AI · world models", note: "Filed as Hexagon Master LLC – Series 1 (Ferox Games B.V. Series F preferred). Ferox Games B.V. is General Intuition's earlier Dutch entity (PitchBook); destiny.xyz lists it as General Intuition" },
  "Skild AI": { k: "skild", c: 799.86, s: "Robotics" },
  Boom: { k: "boom", c: -97.55, s: "Aerospace", note: "Likely share-basis break, not a real −97%" },
  Chime: { k: "chime", c: 3.37, s: "Fintech · public" },
  Discord: { k: "discord", c: 16.54, s: "Consumer" },
  Klarna: { k: "klarna", c: -60.16, s: "Fintech · public" },
  Flexport: { k: "flexport", c: -8.71, s: "Logistics" },
};
