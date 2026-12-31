// The practice copy's made-up Mission Control: which tables and columns it has, and the
// sample rows it starts with. Every person, venue and event here is invented; keep it that
// way (this repo can be read by anyone).
//
// Column ids come from proxy/src/coda-columns.js, so the Worker finds what it expects.
// A new column in that file needs a line here (proxy/test/practice.test.js says which).
import { PLANNING_COLS, SLOT_COLS, CLAIM_COLS, PEOPLE_COLS, VENUE_COLS } from '../../proxy/src/coda-columns.js';

export const T = {
  planning: 'grid--gYIvdD-cE', slots: 'grid-hvmYYZAZYv', claims: 'grid-xpPt3WxUR3',
  people: 'grid-X316Eql8dE', programs: 'grid-g87NFbtqN8', venues: 'grid-foC40iAOaX',
  venueTypes: 'grid-idEVRQX7SL', references: 'grid-vg-fRbtoyr',
  publishLog: 'grid-CJNl0A1OGZ', feedback: 'grid-pP5rwauO2j',
};

// key in coda-columns.js -> [name in the doc, kind]. Kinds: text, date, time, bool, number, rel:<table>.
const PLANNING = {
  title: ['Title', 'text'], scheduling: ['Scheduling', 'text'], date: ['Date', 'date'],
  start: ['Start', 'time'], end: ['End', 'time'], allDay: ['All day', 'bool'],
  windowStart: ['Window start', 'date'], windowEnd: ['Window end', 'date'],
  publicSummary: ['Public summary', 'text'], publicDescription: ['Public description', 'text'],
  venue: ['Venue', 'rel:venues'], venueOther: ['Venue (other)', 'text'],
  addressVisibility: ['Address visibility', 'text'], eventbriteUrl: ['Eventbrite URL', 'text'],
  eventbriteId: ['Eventbrite Event ID', 'text'], lastEbPushAt: ['Last EB push at', 'date'],
  lastEbPushedValues: ['Last EB pushed values', 'text'], published: ['Published?', 'bool'],
  status: ['Status', 'text'], capacity: ['Capacity', 'number'], publishStatus: ['Publish status', 'text'],
  ticketClassId: ['Eventbrite Ticket Class ID', 'text'], lastPublishedAt: ['Last published at', 'date'],
  lastPublishError: ['Last publish error', 'text'], eventDescription: ['Event Description', 'text'],
  programs: ['Program(s)', 'rel:programs'], source: ['Source', 'text'], lastFromEb: ['Last from Eventbrite', 'text'],
  leads: ['Leads', 'rel:people'], volunteers: ['Volunteers', 'rel:people'],
  legacyRow: ['Linked EST Events SRC row', 'text'], createdBy: ['Created by', 'rel:people'],
  editedBy: ['Edited by', 'rel:people'], approvedBy: ['Approved by', 'rel:people'], approvedAt: ['Approved at', 'date'],
  venueType: ['Venue Type', 'rel:venueTypes'], gcalEventId: ['gCal Event ID', 'text'], gcalEventLookup: ['gCal Event', 'text'],
};
const SLOTS = { label: ['Label', 'text'], event: ['Event', 'rel:planning'], kind: ['Kind', 'text'], neededQty: ['Needed qty', 'number'], sortOrder: ['Sort order', 'number'] };
const CLAIMS = { contributionDetail: ['Contribution detail', 'text'], slot: ['Slot', 'rel:slots'], member: ['Member', 'rel:people'], qty: ['Qty', 'number'], notes: ['Notes', 'text'] };
const PEOPLE = {
  fullName: ['Full Name', 'text'], firstName: ['First Name', 'text'], lastName: ['Last Name', 'text'],
  emailManual: ['Email (Manual Input)', 'text'], allEmails: ['All Emails', 'list'],
  leadershipStatus: ['Leadership Status', 'list'], notes: ['Notes', 'text'], activeMember: ['Active Member?', 'bool'],
};
const VENUES = {
  name: ['Venue Name', 'text'], address: ['Address', 'text'], type: ['Venue Type', 'rel:venueTypes'],
  ebVenueId: ['Eventbrite Venue ID', 'text'], ebPrivateVenueId: ['Eventbrite Private Venue ID', 'text'],
  closed: ['Closed/Unavailable?', 'bool'], street: ['Street', 'text'], unit: ['Unit', 'text'],
  city: ['City', 'text'], state: ['State', 'text'], zip: ['ZIP', 'text'],
};
const cols = (ids, defs) => Object.entries(defs).map(([key, [name, kind]]) => ({ id: ids[key], name, kind }));
const plainCols = (defs) => Object.entries(defs).map(([name, kind]) => ({ id: `c-practice-${name.replace(/\W+/g, '')}`, name, kind }));

// `display` = the column whose value is the row's own name.
export const SCHEMA = {
  [T.planning]: { display: 'Title', cols: [...cols(PLANNING_COLS, PLANNING), { id: 'c-gCr2zZXbdZ', name: 'Notes Doc', kind: 'text' }, { id: 'c-practice-PlanningNotes', name: 'Planning Notes', kind: 'text' }] },
  [T.slots]: { display: 'Label', cols: cols(SLOT_COLS, SLOTS) },
  [T.claims]: { display: 'Contribution detail', cols: cols(CLAIM_COLS, CLAIMS) },
  [T.people]: { display: 'Full Name', cols: cols(PEOPLE_COLS, PEOPLE) },
  [T.venues]: { display: 'Venue Name', cols: cols(VENUE_COLS, VENUES) },
  [T.programs]: { display: 'Name', cols: plainCols({ Name: 'text', Active: 'bool', 'Current Leads': 'rel:people' }) },
  [T.venueTypes]: { display: 'Name', cols: plainCols({ Name: 'text' }) },
  [T.references]: { display: 'Name', cols: plainCols({ Name: 'text', Enabled: 'bool' }) },
  [T.publishLog]: { display: 'Action', cols: plainCols({ When: 'date', 'Planning Event': 'rel:planning', Actor: 'rel:people', Target: 'text', Action: 'text', Result: 'text', 'Eventbrite ID': 'text', 'Eventbrite URL': 'text', 'HTTP status': 'number', Message: 'text' }) },
  [T.feedback]: { display: 'Idea', cols: plainCols({ Idea: 'text', Context: 'text', 'Submitted by': 'rel:people', 'Submitted at': 'date', Voters: 'rel:people', Status: 'text' }) },
};

// The people you can be in the practice copy (the switcher at the bottom of the page).
export const PERSONAS = {
  lead:    { label: 'Program Lead', email: 'lead@practice.example', name: 'Pat Practice' },
  council: { label: 'Tribal Council', email: 'council@practice.example', name: 'Casey Council' },
  member:  { label: 'Member', email: 'member@practice.example', name: 'Morgan Member' },
};

const pad = (n) => String(n).padStart(2, '0');
export const dayFrom = (now, days) => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

// Sample rows, keyed by column name. Dates are counted from today so there is always
// something coming up.
export function sampleRows(now = new Date()) {
  const day = (n) => dayFrom(now, n);
  const person = (id, first, last, email, roles = [], active = true) => ({ id, 'First Name': first, 'Last Name': last, 'Full Name': `${first} ${last}`, 'Email (Manual Input)': email, 'All Emails': [email], 'Leadership Status': roles, 'Active Member?': active });
  const event = (id, title, status, more) => ({
    id, Title: title, Status: status, Scheduling: 'Exact', Start: '18:00', End: '20:00', Source: 'Plan',
    'Publish status': 'Unpublished', 'Created by': ['i-pat'], ...more,
  });
  const live = { 'Published?': true, 'Publish status': 'Published', 'Eventbrite Event ID': '000000000001', 'Address visibility': 'Public' };
  return {
    [T.people]: [
      person('i-pat', 'Pat', 'Practice', PERSONAS.lead.email, ['Program Lead']),
      person('i-casey', 'Casey', 'Council', PERSONAS.council.email, ['Tribal Council']),
      person('i-morgan', 'Morgan', 'Member', PERSONAS.member.email),
      person('i-riley', 'Riley', 'Sample', 'riley@practice.example', ['Program Lead']),
      person('i-jamie', 'Jamie', 'Example', 'jamie@practice.example', [], false),
    ],
    [T.programs]: ['Kabbalat Shabbat', 'Shabbat dinner', 'East Side Tribelings', 'Wandering Scholars', 'Shoresh']
      .map((Name, i) => ({ id: `i-prog${i + 1}`, Name, Active: true, 'Current Leads': [i % 2 ? 'i-riley' : 'i-pat'] })),
    [T.venueTypes]: [{ id: 'i-vt-home', Name: 'Home' }, { id: 'i-vt-park', Name: 'Park' }, { id: 'i-vt-public', Name: 'Public venue' }],
    [T.venues]: [
      { id: 'i-ven-park', 'Venue Name': 'Practice Park Pavilion', 'Venue Type': ['i-vt-park'], Street: '1 Example Way', City: 'Nashville', State: 'TN', ZIP: '37206', Address: '1 Example Way, Nashville, TN 37206' },
      { id: 'i-ven-hall', 'Venue Name': 'Sample Hall', 'Venue Type': ['i-vt-public'], Street: '2 Example Way', City: 'Nashville', State: 'TN', ZIP: '37206', Address: '2 Example Way, Nashville, TN 37206' },
      { id: 'i-ven-home', 'Venue Name': "Riley's house (made up)", 'Venue Type': ['i-vt-home'] },
    ],
    [T.planning]: [
      event('i-ev-live', 'Practice potluck in the park', 'Approved', { ...live, Date: day(12), 'Program(s)': ['i-prog2'], Leads: ['i-pat'], Venue: ['i-ven-park'], 'Venue Type': ['i-vt-park'], Capacity: 40, 'Public summary': 'A made-up potluck, for trying things out.', 'Public description': '<p>Bring a dish and a friend. None of this is real.</p>', 'Approved by': ['i-casey'], 'Approved at': day(-10) }),
      event('i-ev-approved', 'Sample song circle', 'Approved', { Date: day(19), 'Program(s)': ['i-prog1'], Leads: ['i-riley'], Venue: ['i-ven-hall'], 'Venue Type': ['i-vt-public'], 'Public summary': 'An approved event that is not on Eventbrite yet.', 'Approved by': ['i-casey'], 'Approved at': day(-3) }),
      event('i-ev-proposed', 'Pretend playdate', 'Proposed', { Date: day(26), Start: '10:00', End: '11:30', 'Program(s)': ['i-prog3'], Leads: ['i-pat'], 'Event Description': 'Waiting for Tribal Council, so you can try approving it.' }),
      event('i-ev-draft', 'Draft discussion night', 'Draft', { Date: day(33), Start: '19:00', End: '21:00', 'Program(s)': ['i-prog4'], Leads: ['i-pat'] }),
      event('i-ev-range', 'Hike, some time soon', 'Draft', { Scheduling: 'Range', Start: '', End: '', 'Window start': day(40), 'Window end': day(54), 'Program(s)': ['i-prog5'], Leads: ['i-riley'] }),
      event('i-ev-past', 'Last month’s practice dinner', 'Approved', { ...live, 'Eventbrite Event ID': '000000000002', Date: day(-24), 'Program(s)': ['i-prog2'], Leads: ['i-riley'], Venue: ['i-ven-home'], 'Venue Type': ['i-vt-home'] }),
    ],
    [T.slots]: [
      { id: 'i-slot-main', Label: 'Main dish', Event: ['i-ev-live'], Kind: 'Potluck', 'Needed qty': 4, 'Sort order': 1 },
      { id: 'i-slot-dessert', Label: 'Dessert', Event: ['i-ev-live'], Kind: 'Potluck', 'Sort order': 2 },
      { id: 'i-slot-setup', Label: 'Set up tables', Event: ['i-ev-live'], Kind: 'Volunteer', 'Needed qty': 2, 'Sort order': 3 },
    ],
    [T.claims]: [{ id: 'i-claim-1', Slot: ['i-slot-main'], Member: ['i-jamie'], Qty: 1, 'Contribution detail': 'Imaginary lasagna' }],
    [T.feedback]: [{ id: 'i-idea-1', Idea: 'A made-up idea to vote on', Context: 'General', 'Submitted by': ['i-riley'], Voters: ['i-riley'], Status: 'New' }],
    [T.references]: [], [T.publishLog]: [],
  };
}
