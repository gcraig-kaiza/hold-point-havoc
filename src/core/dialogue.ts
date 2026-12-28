export const DEADLINE_DAVE_LINES = {
  idle: [
    'We were meant to pour an hour ago!',
    "Can't you sign it off from down there?",
    'Come on, Bazza!',
    "The programme doesn't care about your clipboard!",
  ],
  urgent: [
    'The agitator is spinning, Bazza! MOVE IT!',
    "Thirty seconds till I lose my bonus!",
    'Just tick "conforms" and leg it!',
  ],
} as const;

export const BODGY_BRUCE_LINES = [
  'It was like that when I got here!',
  "She'll be right!",
  "Nothing a bit of grout won't fix!",
  'Looks level from my ute!',
] as const;

export const CLIPBOARD_KEV_LINES = [
  'Now THAT is a textbook ITP!',
  'Audit trail looking mint, Bazza!',
  'Zero non-conformances. Beautiful.',
] as const;

export const SAFETY_SHAZZA_LINES = [
  'Watch the noggin, Bazza!',
  "Did you do a Take 5 for that?",
  'Steel-caps on, mate! Eyes up!',
  'That hazard was NOT on the SWMS!',
] as const;

export const CONCRETE_COL_LINES = [
  'Drum is turning, mate! Waiting on you!',
  'This slump test is getting slumpier!',
  'Give us the green light, Bazza!',
] as const;

export const BAZZA_DEFECT_COMMENTS = [
  "That's an NCR if I've ever seen one.",
  "That's not a tolerance. That's a postcode.",
  'Who signed this bloody thing off?',
  'Nice work, Bruce. Almost looks finished.',
  "She'll be right? Not on my watch.",
] as const;

export function pickRandomLine(lines: readonly string[]): string {
  return lines[Math.floor(Math.random() * lines.length)] ?? lines[0] ?? '';
}
