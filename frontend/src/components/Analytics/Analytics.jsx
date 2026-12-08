const categoryColors = {
  CATEGORY_PERSONAL: "#53745e",
  CATEGORY_PROMOTIONS: "#a46944",
  CATEGORY_SOCIAL: "#72749a",
  CATEGORY_UPDATES: "#b0893f",
  CATEGORY_FORUMS: "#4b7d81",
};

export default function Analytics({ analytics }) {
  const categories = Object.entries(analytics?.categoryBreakdown || {})
    .filter(([, count]) => count > 0).sort((a, b) => b[1] - a[1]);
  const total = categories.reduce((sum, [, count]) => sum + count, 0);

  const breakdown = categories.map(([category, count], index) => {
    const start = categories.slice(0, index).reduce((sum, [, previous]) => sum + previous, 0) / total * 100;
    const share = count / total * 100;
    const end = start + share;
    const color = categoryColors[category] || "#797467";
    return { category, count, share, color, segment: `${color} ${start}% ${end}%` };
  });

  return (
    <section className="paper-work">
      {total ? <div className="analytics-breakdown">
        <div className="analytics-ring" aria-hidden="true" style={{ background: `conic-gradient(${breakdown.map(item => item.segment).join(", ")})` }}>
          <div><strong>{total.toLocaleString()}</strong><small>Synced mail</small></div>
        </div>
        <ul aria-label="Synced emails by category" className="analytics-legend">
          {breakdown.map(({ category, count, share, color }) => <li key={category}>
            <i style={{ backgroundColor: color }} />
            <span>{category.replace(/^CATEGORY_/, "").replaceAll("_", " ").toLowerCase()}</span>
            <strong>{count.toLocaleString()} <small>({Math.round(share)}%)</small></strong>
          </li>)}
        </ul>
      </div> : <p className="ink-muted">No synced messages to chart yet.</p>}
    </section>
  );
}
