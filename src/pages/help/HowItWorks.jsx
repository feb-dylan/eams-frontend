import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";

/**
 * "How it works": every formula and automatic rule in EAMS, in plain words.
 * Keep this page in sync with the backend (AssetHealthService, InsightsService,
 * AssetLifecycleService, AuditCampaignService, ScheduledAlertsService).
 */
const SECTIONS = [
  { id: "asset-status", title: "Asset status (automatic)" },
  { id: "health-score", title: "Health score (0-100)" },
  { id: "recommendation", title: "Keep / Monitor / Replace" },
  { id: "book-value", title: "Inventory book value" },
  { id: "repair-spend", title: "Total repair spend" },
  { id: "money-at-risk", title: "Money at risk / year" },
  { id: "purchases-avoided", title: "Purchases avoided" },
  { id: "idle-assets", title: "Idle assets (90+ days)" },
  { id: "warranty", title: "Warranties ending" },
  { id: "requests", title: "Requests and automatic rejections" },
  { id: "repairs", title: "Damage and repairs" },
  { id: "stock-take", title: "Stock-take results" },
  { id: "alerts", title: "Daily automatic alerts" },
  { id: "security", title: "Login and passwords" },
  { id: "ask-eams", title: "Ask EAMS (AI assistant)" },
];

const Section = ({ id, title, children }) => (
  <section id={id} className="card border-0 shadow-sm mb-4" style={{ scrollMarginTop: 80 }}>
    <div className="card-header bg-white">
      <h5 className="mb-0">{title}</h5>
    </div>
    <div className="card-body">{children}</div>
  </section>
);

const Formula = ({ children }) => (
  <div className="bg-light border rounded px-3 py-2 my-2 font-monospace small">{children}</div>
);

const HowItWorks = () => {
  const { hash } = useLocation();

  // Jump to the section in the link (e.g. /help#money-at-risk from an Insights card).
  useEffect(() => {
    if (!hash) return;
    document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [hash]);

  return (
    <div className="container py-4" style={{ maxWidth: 960 }}>
      <h2 className="mb-1">How it works</h2>
      <p className="text-muted">
        Every number and automatic rule in EAMS, and how it is calculated. All numbers come from the
        real data in the database; nothing is typed in by hand.
      </p>

      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body">
          <div className="fw-semibold mb-2">Contents</div>
          <div className="d-flex flex-wrap gap-2">
            {SECTIONS.map((s) => (
              <a key={s.id} href={`#${s.id}`} className="badge rounded-pill text-bg-light border text-decoration-none">
                {s.title}
              </a>
            ))}
          </div>
        </div>
      </div>

      <Section id="asset-status" title="Asset status (automatic)">
        <p>Nobody types an asset's status. EAMS works it out from the facts, checking in this order. The first one that is true wins:</p>
        <ol className="mb-0">
          <li><strong>Retired</strong>: the admin retired it. Retired assets stay retired.</li>
          <li><strong>Under maintenance</strong>: it has an open repair job, or a damage report in "Repairing".</li>
          <li><strong>Damaged</strong>: it has an open damage report ("Reported" or "Under review").</li>
          <li><strong>Assigned</strong>: an employee has it now (assignment "Active" or "Return requested").</li>
          <li><strong>Available</strong>: none of the above.</li>
        </ol>
      </Section>

      <Section id="health-score" title="Health score (0-100)">
        <p>Every asset starts at <strong>100</strong>. Points are taken away for 4 things:</p>
        <div className="table-responsive">
          <table className="table table-sm">
            <thead className="table-light"><tr><th>Reason</th><th>Points taken away</th></tr></thead>
            <tbody>
              <tr><td>Age</td><td>(age / expected lifespan) x 40, at most 40</td></tr>
              <tr><td>Number of repairs</td><td>6 per repair, at most 30 (5 repairs)</td></tr>
              <tr><td>Repair cost</td><td>(repair cost / purchase price) x 30, at most 30</td></tr>
              <tr><td>Open damage (status Damaged or Under maintenance)</td><td>10</td></tr>
            </tbody>
          </table>
        </div>
        <ul>
          <li><strong>Age</strong> is counted in whole months from the purchase date (or from when the asset was added, if there is no purchase date).</li>
          <li><strong>Expected lifespan</strong> comes from the asset's category (Categories page). Without a category: 48 months.</li>
          <li><strong>Repairs</strong> = maintenance jobs that were not cancelled.</li>
          <li>The result is rounded and kept between 0 and 100. Retired assets have no score.</li>
        </ul>
        <div className="fw-semibold">Bands</div>
        <p className="mb-2"><strong>70-100 Good</strong> - <strong>40-69 Fair</strong> - <strong>0-39 Poor</strong></p>
        <div className="fw-semibold">Example</div>
        <p className="mb-1">A laptop bought for $1,350, 5.3 years old, laptop lifespan 4 years, 3 repairs costing $575:</p>
        <Formula>
          Age: older than its lifespan → -40<br />
          Repairs: 3 x 6 → -18<br />
          Cost: 575 / 1,350 = 43% → 0.43 x 30 → -13<br />
          Score = 100 - 40 - 18 - 13 = <strong>29 (Poor)</strong>
        </Formula>
      </Section>

      <Section id="recommendation" title="Keep / Monitor / Replace">
        <ul className="mb-0">
          <li><strong>Replace</strong> if <em>any</em> of these is true: score below 40, <em>or</em> repairs cost more than 50% of the price, <em>or</em> the asset is older than its expected lifespan.</li>
          <li><strong>Monitor</strong> if the score is 40-69 (and it is not "Replace").</li>
          <li><strong>Keep</strong> if the score is 70 or more.</li>
          <li>That is why an asset with a "Fair" score (e.g. 49) can still say Replace: it is past its lifespan.</li>
          <li>The <strong>Replace soon</strong> list on Insights shows Replace assets, worst score first.</li>
        </ul>
      </Section>

      <Section id="book-value" title="Inventory book value">
        <p>What the assets are worth today. Things lose value evenly over their lifespan (straight-line depreciation).</p>
        <Formula>
          value today = price x (1 - age / expected lifespan), never below 0<br />
          Inventory book value = sum of "value today" for all assets that are not retired<br />
          "bought for" = sum of the purchase prices of the same assets
        </Formula>
        <p className="mb-0">Example: a $1,000 laptop with a 4-year lifespan, now 1 year old → 1,000 x (1 - 1/4) = <strong>$750</strong>.</p>
      </Section>

      <Section id="repair-spend" title="Total repair spend">
        <Formula>Total repair spend = sum of the repair cost of every maintenance job</Formula>
        <p className="mb-0">Every job with a cost is counted, including cancelled ones (money that was already spent).
          The "Repair spend by category" chart uses the same jobs. The health score ignores cancelled jobs.</p>
      </Section>

      <Section id="money-at-risk" title="Money at risk / year">
        <p>How much the company will probably keep spending on repairs <em>each year</em> if it keeps the assets marked Replace.</p>
        <Formula>
          per year (one asset) = its repair cost / its age in years (at least 0.5 years)<br />
          Money at risk / year = sum of "per year" for every asset marked Replace
        </Formula>
        <p className="mb-0">Example: $575 of repairs over 5.3 years → 575 / 5.3 = <strong>about $108 per year</strong>.</p>
      </Section>

      <Section id="purchases-avoided" title="Purchases avoided">
        <p>Money saved by reusing assets instead of buying new ones.</p>
        <Formula>
          every assignment after an asset's first one = one reuse<br />
          Purchases avoided = sum of the asset's purchase price, once for every reuse<br />
          "assets reused" = the number of reuses
        </Formula>
        <p className="mb-0">Example: a $900 laptop given to Su, returned, then given to Zaw → 1 reuse → $900 saved.</p>
      </Section>

      <Section id="idle-assets" title="Idle assets (90+ days)">
        <ul className="mb-0">
          <li>Only <strong>Available</strong> assets (in the store, nobody has them).</li>
          <li><strong>Idle since</strong> = the date it was last returned. If it was never assigned: its purchase date (or the date it was added).</li>
          <li><strong>Idle days</strong> = today - idle since. The list shows assets with 90 days or more, longest first.</li>
          <li><strong>Waiting requests</strong> = "any item of this category" requests that are Pending or Approved, in the same category.
            A manager can approve one; an admin can send "Remind manager". Then the idle asset is used instead of buying a new one.</li>
        </ul>
      </Section>

      <Section id="warranty" title="Warranties ending">
        <Formula>warranty end date is between today and today + 30 days, and the asset is not retired</Formula>
        <p className="mb-0">The same 30 days are used everywhere: the admin dashboard card, the Insights list, the "ends soon" badge on assets and the daily alert.</p>
      </Section>

      <Section id="requests" title="Requests and automatic rejections">
        <ol>
          <li>Employee requests a specific asset, or "any item" of a category.</li>
          <li>Manager approves or rejects (with a reason).</li>
          <li>Admin assigns an asset (for "any item" requests the admin picks an available asset of that category).</li>
        </ol>
        <p className="fw-semibold mb-1">Automatic rejections</p>
        <ul className="mb-0">
          <li>When an asset is assigned, other Pending or Approved requests <em>for the same asset</em> are rejected: "Asset was assigned to another employee".</li>
          <li>When an asset is retired, its Pending or Approved requests are rejected: "Asset was retired".</li>
        </ul>
      </Section>

      <Section id="repairs" title="Damage and repairs">
        <ul className="mb-0">
          <li>A repair job can only be created for an asset whose damage report is in <strong>Repairing</strong>, and only one open job per damage report.</li>
          <li>Job <strong>Completed</strong> → the damage report becomes Resolved, the employee is notified, the end date is set to today if empty, and the asset goes back to its owner (or back to stock).</li>
          <li>Job <strong>Cancelled</strong> → the damage report goes back to Under review; the asset stays Damaged.</li>
          <li>A damage report can have up to 5 photos (max 5 MB each). Files are checked by their real content, not only the name.</li>
        </ul>
      </Section>

      <Section id="stock-take" title="Stock-take results">
        <ul className="mb-0">
          <li><strong>Expected</strong> = all non-retired assets whose saved location <em>starts with</em> the audit's Location (capital letters do not matter). Empty Location = the whole company.</li>
          <li><strong>Wrong place</strong> = a scan where "Found at" was typed and is different from the asset's saved location (detected automatically). It can also be chosen by hand.</li>
          <li><strong>Damaged</strong> = chosen by hand when scanning.</li>
          <li><strong>Found</strong> = any other scan.</li>
          <li><strong>Missing</strong> = expected assets that nobody scanned.</li>
          <li>Closing the audit locks it. It only reports; it does not change any asset.</li>
        </ul>
      </Section>

      <Section id="alerts" title="Daily automatic alerts">
        <p>Every day at 08:00 (server time) EAMS checks and sends notifications:</p>
        <ul className="mb-0">
          <li><strong>Warranties ending in the next 30 days</strong> → admins and managers.</li>
          <li><strong>Approved requests still not assigned after 3 days</strong> → admins.</li>
          <li>The same alert is not sent again within 7 days.</li>
        </ul>
      </Section>

      <Section id="security" title="Login and passwords">
        <ul className="mb-0">
          <li>After <strong>5 wrong passwords</strong> the account is locked for <strong>15 minutes</strong>.</li>
          <li>Passwords need at least <strong>8 characters</strong> (at most 100), an <strong>uppercase</strong> letter, a <strong>lowercase</strong> letter, a <strong>number</strong> and a <strong>special character</strong> (e.g. ! @ # $ %).</li>
          <li>Passwords are stored as BCrypt hashes, never as plain text.</li>
          <li>Changing a password, or an admin disabling a user or changing a role, ends that user's old sessions.</li>
          <li>Every page and API checks the user's role.</li>
        </ul>
      </Section>

      <Section id="ask-eams" title="Ask EAMS (AI assistant)">
        <ul className="mb-0">
          <li>Admins and managers can ask questions in normal English.</li>
          <li>The AI never writes database queries. It can only use a fixed set of <strong>read-only</strong> tools, so it can never change or delete data.</li>
          <li>It uses free AI models: they can be busy and have a daily limit (about 50 requests per day). One question can use 2-3 requests.</li>
        </ul>
      </Section>

      <p className="text-muted small">
        Back to <Link to="/insights">Insights</Link>.
      </p>
    </div>
  );
};

export default HowItWorks;
