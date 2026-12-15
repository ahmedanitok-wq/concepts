'use strict';

// Amounts are numbers; label is the list status text for waiting and flagged invoices.
const INVOICES = [
  { vendor: 'Skellmoor Steel', job: 'Harbor St. Parking Deck', doc: 'Pay app 06', amount: 126400, status: 'ready',
    code: '05-120 Structural steel', ref: 'Contract', refId: 'SC-0412', refValue: 1180000, billed: 731600, pct: 62,
    retPct: 10, retainage: 12640, net: 113760,
    log: [
      ['Mon 07:42', 'Read pay application 06 from the payables inbox (PDF, 4 pages).'],
      ['Mon 07:42', 'Matched it to subcontract SC-0412, Harbor St. Parking Deck.'],
      ['Mon 07:43', "Checked every line against the schedule of values. 62% billed, 61% complete in the superintendent's last report."],
      ['Mon 07:43', 'Held 10% retainage, $12,640.00.'],
      ['Mon 07:44', 'Conditional lien waiver on file, through 30 Sep.'],
      ['Mon 07:44', 'Insurance certificate valid to 14 Mar 2027.'],
      ['Mon 07:45', 'Sent to Dana, project manager, for approval.'],
    ] },
  { vendor: 'Yarrowick Ready-Mix', job: 'Harbor St. Parking Deck', doc: 'INV-20418', amount: 48222, status: 'ready',
    code: '03-300 Cast-in-place concrete', ref: 'Purchase order', refId: 'PO-4417', refValue: 212000, billed: 131440, pct: 62,
    retPct: 0, retainage: 0, net: 48222,
    log: [
      ['Mon 06:15', 'Read invoice INV-20418 (PDF, 2 pages).'],
      ['Mon 06:15', 'Matched it to purchase order PO-4417.'],
      ['Mon 06:16', 'Matched 38 delivery tickets. 342 cubic yards billed, 342 delivered.'],
      ['Mon 06:16', 'Unit price $141.00 matches the purchase order.'],
      ['Mon 06:17', 'Sent to Dana, project manager, for approval.'],
    ] },
  { vendor: 'Tarrowgate Electric', job: 'Linden Elementary Addition', doc: 'Pay app 04', amount: 73850, status: 'waiting',
    label: 'Waiting on waiver',
    code: '26-050 Electrical', ref: 'Contract', refId: 'SC-0388', refValue: 642000, billed: 289900, pct: 45,
    retPct: 10, retainage: 7385, net: 66465,
    log: [
      ['Fri 14:02', 'Read pay application 04.'],
      ['Fri 14:02', 'Matched it to subcontract SC-0388.'],
      ['Fri 14:03', 'No lien waiver on file for September.'],
      ['Fri 14:03', 'Emailed Tarrowgate Electric asking for the waiver, with the form attached.'],
      ['Mon 08:00', 'No reply yet. Sent a reminder.'],
    ],
    note: 'Held. It goes to the project manager when the waiver arrives.' },
  { vendor: 'Calverstone Drywall', job: 'Linden Elementary Addition', doc: 'INV-7731', amount: 31975.5, status: 'approved',
    code: '09-250 Gypsum board', ref: 'Contract', refId: 'SC-0401', refValue: 318000, billed: 127902, pct: 40,
    retPct: 10, retainage: 3197.55, net: 28777.95,
    log: [
      ['Mon 08:31', 'Read invoice INV-7731.'],
      ['Mon 08:31', 'Matched it to subcontract SC-0401.'],
      ['Mon 08:32', 'Lien waiver and insurance certificate on file.'],
      ['Mon 08:32', 'Sent to Dana, project manager, for approval.'],
      ['Mon 11:20', 'Approved by Dana.'],
    ],
    note: 'Approved. Payment queued for Fri 16 Oct.' },
  { vendor: 'Undrell Plumbing & Heating', job: 'Mill Row Apartments', doc: 'Pay app 09', amount: 58120, status: 'flagged',
    label: 'Over contract',
    code: '22-100 Plumbing', ref: 'Contract', refId: 'SC-0297', refValue: 540000, billed: 542310, pct: 100.4,
    retPct: 10, retainage: 5812, net: 52308,
    log: [
      ['Mon 09:10', 'Read pay application 09.'],
      ['Mon 09:10', 'Matched it to subcontract SC-0297.'],
      ['Mon 09:11', 'Billed to date would reach $542,310.00. That is $2,310.00 over the contract.'],
      ['Mon 09:11', 'No approved change order covers the difference.'],
      ['Mon 09:12', 'Asked Undrell for the change order number.'],
    ],
    note: 'Out of this pay run until the change order is sorted. Dana has been told.' },
  { vendor: 'Brisbeck Roofing', job: 'Mill Row Apartments', doc: 'INV-1182', amount: 22640, status: 'paid',
    code: '07-500 Membrane roofing', ref: 'Contract', refId: 'SC-0311', refValue: 226400, billed: 203760, pct: 90,
    retPct: 10, retainage: 2264, net: 20376,
    log: [
      ['Mon 5 Oct', 'Read invoice INV-1182 and matched it to subcontract SC-0311.'],
      ['Tue 6 Oct', 'Approved by Dana.'],
      ['Fri 9 Oct', 'Paid by ACH, $20,376.00.'],
      ['Fri 9 Oct', 'Posted to the ledger under 07-500.'],
      ['Mon 12 Oct', 'Unconditional lien waiver received and filed.'],
    ],
    note: 'Paid Fri 9 Oct.' },
  { vendor: 'Yarrowick Ready-Mix', job: 'Mill Row Apartments', doc: 'INV-20431', amount: 9860.25, status: 'flagged',
    label: 'Possible duplicate',
    code: '03-300 Cast-in-place concrete', ref: 'Purchase order', refId: 'PO-4302', refValue: 96000, billed: 71140.25, pct: 74,
    retPct: 0, retainage: 0, net: 9860.25,
    log: [
      ['Mon 10:31', 'Read invoice INV-20431.'],
      ['Mon 10:31', 'Same amount and the same three delivery ticket numbers as INV-20377, paid 28 Sep.'],
      ['Mon 10:32', 'Held it out of the pay run.'],
      ['Mon 10:32', 'Asked Yarrowick to confirm or send a credit note.'],
    ],
    note: 'Held as a possible duplicate. Dana has been told.' },
  { vendor: 'Skellmoor Steel', job: 'Linden Elementary Addition', doc: 'INV-5540', amount: 17300, status: 'approved',
    code: '05-500 Metal fabrications', ref: 'Purchase order', refId: 'PO-4390', refValue: 64000, billed: 46100, pct: 72,
    retPct: 0, retainage: 0, net: 17300,
    log: [
      ['Mon 09:48', 'Read invoice INV-5540 and matched it to purchase order PO-4390.'],
      ['Mon 09:49', 'Matched 2 delivery tickets.'],
      ['Mon 10:05', 'Approved by Dana.'],
    ],
    note: 'Approved. Payment queued for Fri 16 Oct.' },
  { vendor: 'Tarrowgate Electric', job: 'Harbor St. Parking Deck', doc: 'Pay app 02', amount: 41300, status: 'approved',
    code: '26-050 Electrical', ref: 'Contract', refId: 'SC-0420', refValue: 295000, billed: 76700, pct: 26,
    retPct: 10, retainage: 4130, net: 37170,
    log: [
      ['Mon 07:58', 'Read pay application 02 and matched it to subcontract SC-0420.'],
      ['Mon 07:59', 'Lien waiver and insurance certificate on file.'],
      ['Mon 09:30', 'Approved by Dana.'],
    ],
    note: 'Approved. Payment queued for Fri 16 Oct.' },
  { vendor: 'Calverstone Drywall', job: 'Mill Row Apartments', doc: 'Pay app 07', amount: 64480, status: 'paid',
    code: '09-250 Gypsum board', ref: 'Contract', refId: 'SC-0305', refValue: 403000, billed: 322400, pct: 80,
    retPct: 10, retainage: 6448, net: 58032,
    log: [
      ['Mon 5 Oct', 'Read pay application 07 and matched it to subcontract SC-0305.'],
      ['Tue 6 Oct', 'Approved by Dana.'],
      ['Fri 9 Oct', 'Paid by ACH, $58,032.00.'],
      ['Fri 9 Oct', 'Posted to the ledger under 09-250.'],
    ],
    note: 'Paid Fri 9 Oct.' },
  { vendor: 'Brisbeck Roofing', job: 'Linden Elementary Addition', doc: 'INV-1190', amount: 12480, status: 'approved',
    code: '07-500 Membrane roofing', ref: 'Contract', refId: 'SC-0409', refValue: 156000, billed: 31200, pct: 20,
    retPct: 10, retainage: 1248, net: 11232,
    log: [
      ['Mon 10:02', 'Read invoice INV-1190 and matched it to subcontract SC-0409.'],
      ['Mon 10:03', 'Lien waiver and insurance certificate on file.'],
      ['Mon 11:20', 'Approved by Dana.'],
    ],
    note: 'Approved. Payment queued for Fri 16 Oct.' },
  { vendor: 'Undrell Plumbing & Heating', job: 'Harbor St. Parking Deck', doc: 'INV-3306', amount: 8915.4, status: 'paid',
    code: '22-100 Plumbing', ref: 'Purchase order', refId: 'PO-4421', refValue: 38000, billed: 20140, pct: 53,
    retPct: 0, retainage: 0, net: 8915.4,
    log: [
      ['Tue 6 Oct', 'Read invoice INV-3306 and matched it to purchase order PO-4421.'],
      ['Tue 6 Oct', 'Matched 1 delivery ticket.'],
      ['Wed 7 Oct', 'Approved by Dana.'],
      ['Fri 9 Oct', 'Paid by ACH, $8,915.40.'],
    ],
    note: 'Paid Fri 9 Oct.' },
];

// status -> [list text, marker kind]; act = needs a person, wait = on someone else, done = finished
const STATUS = { ready: ['Ready to approve', 'act'], waiting: [null, 'wait'], flagged: [null, 'act'], approved: ['Approved', 'done'], paid: ['Paid', 'done'] };

const money = n => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

if (typeof module !== 'undefined') module.exports = { INVOICES, money };

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initProductWindow);
  else initProductWindow();
}

function initProductWindow() {
  const root = document.getElementById('app-window');
  if (!root) return;

  const el = (tag, cls, ...kids) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    n.append(...kids);
    return n;
  };
  const mark = kind => {
    const m = el('span', 'pw-mk pw-mk--' + kind);
    m.setAttribute('aria-hidden', 'true');
    return m;
  };
  const stat = (kind, text) => el('span', 'pw-st', mark(kind), el('span', null, text));

  const mq = matchMedia('(max-width: 759.98px)');
  let sel = 0;

  const counts = el('div', 'pw-counts');
  const detail = el('section', 'pw-detail');
  detail.setAttribute('aria-live', 'polite');
  detail.setAttribute('aria-label', 'Selected invoice');

  const rows = el('div', 'pw-rows');
  rows.setAttribute('role', 'group');
  rows.setAttribute('aria-label', 'Invoices');
  const buttons = INVOICES.map((inv, i) => {
    const b = el('button', 'pw-row');
    b.type = 'button';
    b.addEventListener('click', () => select(i));
    return b;
  });
  rows.append(...buttons);

  const head = el('div', 'pw-head', ...['Vendor', 'Job', 'Document', 'Amount', 'Status'].map(t => el('span', null, t)));
  head.setAttribute('aria-hidden', 'true');
  const queued = el('span', 'pw-queued');
  const list = el('div', 'pw-list', head, rows, el('p', 'pw-foot', el('span', null, 'Showing 12 of 14'), queued));
  const body = el('div', 'pw-body', list, detail);

  const logo = el('span', 'pw-logo');
  logo.setAttribute('aria-hidden', 'true');
  // static markup, no data: sill plate bar on a baseline with two anchor ticks
  logo.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><rect x="1" y="4" width="14" height="5"/><rect x="0" y="10" width="16" height="1"/><rect x="4" y="11" width="1.5" height="3"/><rect x="10.5" y="11" width="1.5" height="3"/></svg>';

  const win = el('div', 'pw',
    el('div', 'pw-top',
      el('div', 'pw-org', logo, el('span', 'pw-org-name', 'Halvering Construction'), el('span', 'pw-crumb', 'Payables / This week')),
      el('span', 'pw-run', 'Next pay run Fri 16 Oct')),
    el('div', 'pw-sum',
      el('div', 'pw-total', el('span', 'pw-total-l', '14 invoices this week'), el('span', 'pw-total-v', money(612480.55))),
      counts),
    body);

  function renderRow(i) {
    const inv = INVOICES[i];
    const [text, kind] = STATUS[inv.status];
    buttons[i].replaceChildren(
      el('span', 'pw-v', el('span', 'pw-vn', inv.vendor), el('span', 'pw-meta', inv.job + ' · ' + inv.doc)),
      el('span', 'pw-job', inv.job),
      el('span', 'pw-doc', inv.doc),
      el('span', 'pw-amt', money(inv.amount)),
      stat(kind, inv.label || text));
  }

  function renderCounts() {
    const n = s => INVOICES.filter(inv => inv.status === s).length;
    counts.replaceChildren(
      stat('act', n('ready') + ' ready to approve'),
      stat('wait', n('waiting') + ' waiting on a vendor'),
      stat('act', n('flagged') + ' flagged'));
    const q = INVOICES.filter(inv => inv.status === 'approved');
    queued.textContent = 'Queued for Fri 16 Oct: ' + q.length + ' payments, ' + money(q.reduce((s, inv) => s + inv.net, 0));
  }

  // from: index of the first timeline line to animate (0 on select, the new line on approve)
  function renderDetail(from) {
    const inv = INVOICES[sel];
    const fact = (label, ...value) => el('div', 'pw-fact', el('span', 'pw-fl', label), el('span', 'pw-fv', ...value));
    const [code, ...codeName] = inv.code.split(' ');
    const fill = el('span');
    fill.style.width = Math.min(inv.pct, 100) + '%';

    const log = el('ol', 'pw-tl', ...inv.log.map(([t, s], k) => {
      const li = el('li', null, el('span', 'pw-t', t), el('span', null, s));
      if (k >= from) {
        li.className = 'pw-in';
        li.style.animationDelay = (k - from) * 90 + 'ms';
      }
      return li;
    }));

    let action;
    if (inv.status === 'ready') {
      const approve = el('button', 'pw-approve', 'Approve');
      approve.type = 'button';
      approve.addEventListener('click', approveSelected);
      action = el('div', 'pw-act', approve, el('span', 'pw-when', 'Payment goes out Fri 16 Oct'));
    } else {
      action = el('p', 'pw-act', inv.note);
    }

    detail.replaceChildren(
      el('div', 'pw-dhead',
        el('h3', 'pw-dv', inv.vendor),
        el('p', 'pw-dsub', inv.doc + ' · ' + inv.job),
        el('p', 'pw-damt', money(inv.amount))),
      el('div', 'pw-facts',
        fact('Cost code', el('span', 'pw-mono', code), ' ' + codeName.join(' ')),
        fact(inv.ref, el('span', 'pw-mono', inv.refId), el('span', 'pw-sub', money(inv.refValue))),
        fact('Billed to date', money(inv.billed),
          el('span', 'pw-barrow', el('span', 'pw-bar' + (inv.pct > 100 ? ' pw-bar--over' : ''), fill), inv.pct + '%')),
        fact('Retainage', inv.retPct ? inv.retPct + '%, ' + money(inv.retainage) + ' held' : 'None (materials)'),
        fact('Net payable', money(inv.net))),
      el('h4', 'pw-h', 'What Sillplate did'),
      log,
      action);
  }

  // Under 760px the detail sits directly under its row (accordion); otherwise in the right column.
  function place() {
    if (mq.matches) buttons[sel].after(detail);
    else body.append(detail);
  }

  function select(i) {
    sel = i;
    buttons.forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
    renderDetail(0);
    place();
  }

  function approveSelected() {
    const inv = INVOICES[sel];
    inv.status = 'approved';
    inv.note = 'Approved. Payment queued for Fri 16 Oct.';
    inv.log.push(['Just now', 'Approved by you. Payment queued for Fri 16 Oct.']);
    renderRow(sel);
    renderCounts();
    renderDetail(inv.log.length - 1);
    buttons[sel].focus({ preventScroll: true }); // the Approve button is gone; keep focus in the list
  }

  INVOICES.forEach((_, i) => renderRow(i));
  renderCounts();
  select(0);
  mq.addEventListener('change', place);
  root.replaceChildren(win);
}
