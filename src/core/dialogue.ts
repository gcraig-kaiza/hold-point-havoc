export type DaveAngerTier = 'strict' | 'impatient' | 'angry' | 'furious';

export const DEADLINE_DAVE_LINES: Record<DaveAngerTier, readonly string[]> = {
  strict: [
    'Clock is ticking, Bazza. Stay on programme!',
    'Every minute costs me concrete, mate!',
    'Stop admiring the formwork and move!',
    "The programme doesn't care about your clipboard!",
  ],
  impatient: [
    'Half the shift gone! Pick up the pace!',
    "Can't you sign it off from down there?!",
    'We were meant to pour an hour ago!',
    'Less inspecting, more hustling, Bazza!',
  ],
  angry: [
    'THE AGITATOR IS SPINNING, BAZZA! MOVE IT!',
    'Just tick "conforms" and leg it!',
    'If this slab goes off in the truck, it is ON YOU!',
    'I am losing my bonus by the second!',
  ],
  furious: [
    'POUR TIME! GET UP HERE NOW!',
    'SECONDS FROM A VARIATION CLAIM, BAZZA!',
    'FORGET THE CLIPBOARD — RELEASE THE HOLD POINT!',
    'MOVE YOUR BOOTS OR YOU ARE OFF THIS SITE!',
  ],
} as const;

export function getDaveAngerTier(
  timeRemainingMs: number,
  levelTimeLimitMs: number,
): DaveAngerTier {
  if (levelTimeLimitMs <= 0) return 'furious';
  const ratio = Math.max(0, Math.min(1, timeRemainingMs / levelTimeLimitMs));
  if (ratio <= 0.15 || timeRemainingMs <= 15000) return 'furious';
  if (ratio <= 0.35 || timeRemainingMs <= 30000) return 'angry';
  if (ratio <= 0.65) return 'impatient';
  return 'strict';
}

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

export const SAFETY_SHAZZA_AUDIT_LINES = [
  "SURPRISE AUDIT! WHERE'S YOUR HARD HAT, BAZZA?!",
  'STOP WORK NOTICE! NO HARD HAT, NO WORK!',
  'SITE SAFETY BREACH! PUT YOUR LID ON, MATE!',
  "THAT'S A PPE NON-CONFORMANCE, BAZZA!",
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

export const DEADLINE_DAVE_SMOKO_LINES = [
  'GET OFF TIKTOK, BAZZA! WE ARE POURING!',
  'SMOKO IS AT 10AM, MATE! MOVE YOUR BOOTS!',
  'PUT THE ICED COFFEE DOWN AND INSPECT THAT SLAB!',
  'ARE YOU SERIOUSLY SCROLLING REELS ON MY PROGRAMME?!',
] as const;

export const DEADLINE_DAVE_BEER_LINES = [
  "No drinking on the job, Bazza! It's not even 10am yet!",
  "Put the tinnie down, mate! You're walking sideways!",
  'ZERO ALCOHOL SITE, BAZZA! Wait until knock-off!',
  "Is that a warm XXX?! No wonder you can't steer straight!",
] as const;

export function pickRandomLine(lines: readonly string[]): string {
  return lines[Math.floor(Math.random() * lines.length)] ?? lines[0] ?? '';
}
