import type { Catalog } from '../core';
import type { devlogZh } from '../zh/devlog';

// English for src/i18n/zh/devlog.ts. Terms follow docs/i18n/en-glossary.md.

export const devlogEn: Catalog<keyof typeof devlogZh> = {
  'devlog.title': 'Dev Log',
  'devlog.close': 'Close',
  'devlog.latest': 'Latest',

  'devlog.v08.title': 'Undertow Rising: Lost Crates, Growth and Bets',
  'devlog.v08.summary': "This version makes a voyage's result easy to read, lets materials make you stronger, and shakes up every match midway.",
  'devlog.v08.s1.title': 'Crates: Read the Result at a Glance',
  'devlog.v08.s1.i1': 'Voyages now count crates: by final value a ship sinks or loses some crates (the cheapest go first), and what arrives sells at the new price.',
  'devlog.v08.s1.i2': 'Albatross: 1 sinks, 2–3 lose 2 crates, 4–5 lose 1, 6 arrives whole. Gambler: only 5 and 6 make port, paying ×1.5 and ×2.5; sailing cost drops to 50 G.',
  'devlog.v08.s1.i3': 'The Leviathan never sinks but always loses at least 1 crate; its sailing cost is now 75 G. The Tsunami still earns a multiplier on a final value of 7 or more.',
  'devlog.v08.s1.i4': "Crates lost at sea don't count as arrivals. When Arms arrivals exceed demand, the bank seizes the excess; Cover can block it.",
  'devlog.v08.s2.title': 'Growth: Ship Skills and Buildings',
  'devlog.v08.s2.i1': "Each round, while investing, you may take one material action: spend 2 Iron to open a ship's skill (up to 2), or spend 2 Wood and 1 Iron to build one building (one per match).",
  'devlog.v08.s2.i2':
    'Five skills: the Albatross rerolls when it would sink, the Gambler raises for ×4, the Leviathan salvages crates from sunken ships, the Phantom carries its own Cover, the Tsunami adds a die on a 6. A ship with an open skill gets an upgraded look.',
  'devlog.v08.s2.i3':
    'Three buildings: Drydock (lose 1 fewer crate on a final value of 2–3), Armory (+1 when the ship carries Arms), Trading House (name 1 crate in your warehouse while investing and it buys it at the end of the round for 70 G, or name none).',
  'devlog.v08.s3.title': 'Undertow and the Grand Bazaar',
  'devlog.v08.s3.i1':
    'Matches now run 6–10 rounds instead of a fixed 6. Two candidate Undertows are shown at the start; in rounds 3–5 Undertow Rising reveals which one it is and halves every kind of cargo in every warehouse.',
  'devlog.v08.s3.i2':
    'From then on the Undertow acts every round: the Storm Tide loses more crates, the Pirate Tide robs ships that make port, the Inspection Tide seizes even Arms within demand, the Crash Tide doubles price drops. The matching event card flips to a stronger version.',
  'devlog.v08.s3.i3': 'The Drydock blocks the Storm Tide and the Trading House blocks the Crash Tide.',
  'devlog.v08.s3.i4': 'When the Grand Bazaar turns up in rounds 6–10, that is the last round: demand +1, no price drops, and every ship rolls two dice and keeps the higher.',
  'devlog.v08.s4.title': 'Other',
  'devlog.v08.s4.i1': "Lighthouse Isle's +1 now needs a raw roll of 3 or more; Free Port halves every ship's sailing cost; Arms at the Smugglers' Port can be covered again.",
  'devlog.v08.s4.i2': "Lighthouse Isle no longer caps the final value: its +1 lifts a roll to at most 4, a 6 still arrives whole, and the Gambler's raise and the Tsunami work there.",
  'devlog.v08.s4.i3': 'The tutorial now counts crates, with two new lessons, Growth and Undertow; the rulebook has a new Buildings chapter. Tutorial, rulebook and interface texts were rewritten.',
  'devlog.v08.s4.i4':
    'Arms inspections now play out: the Black Market sale card gets an Inspection stamp, the settlement shows which ship lost how many crates and how much income at the start, and the ledger records it.',
  'devlog.v08.s4.i5': 'When Cover blocks an inspection, the screen shows how many Arms it saved.',
  'devlog.v08.s4.i6': 'In Basics round 3 the tutorial shows an Arms seizure, and the role lessons gain a Cover lesson that blocks Customs and inspections.',
  'devlog.v08.s4.i7': 'Numbers will be tuned further based on playtests.',

  'devlog.v071.title': 'Ship Bays: Pick a Ship Each Round, Choose Your Risk',
  'devlog.v071.summary': "Five ship types replace buildings, so each round's risk comes from the ship you pick, and voyage events are revealed earlier.",
  'devlog.v071.s1.title': 'Five Ships Replace Buildings',
  'devlog.v071.s1.i1': 'Buildings are gone. Each round, while investing, pick a ship first, then load it; the sailing cost is paid when it leaves and is not refunded if it sinks.',
  'devlog.v071.s1.i2': 'The Albatross has no special ability. Gambler: costs 150 G, only 5 and 6 make port, paying 125% and 250%; rests a round after use.',
  'devlog.v071.s1.i3': 'Leviathan: never sinks, carries 2 more units, but arrives a round later. Phantom: Customs naming its cargo has no effect. Tsunami: no cap on the roll, up to 300%.',
  'devlog.v071.s1.i4': 'Each ship has its own model and sail; everyone sees the ship type once it sails, but the cargo stays hidden until settlement.',
  'devlog.v071.s1.i5': 'Cargo is loaded with cargo cards instead of picking from the 3D warehouse.',
  'devlog.v071.s2.title': 'Dice and Roles Reworked',
  'devlog.v071.s2.i1': 'The voyage event is revealed at the start of the round, before you invest or deploy roles. The reroll phase is gone, leaving two decisions each round: invest and deploy a role.',
  'devlog.v071.s2.i2':
    'The Informant and the Bookie are gone; Customs (names one kind of cargo on a rival\'s ship and seizes it first) and the Diplomat (guesses who will target your ship; a right guess voids their role) are new.',
  'devlog.v071.s2.i3': 'The Guard now only protects your own ship; a Smuggler can be sent onto your own ship as Cover; a Pirate who sinks a ship always takes 70% of the cargo value.',
  'devlog.v071.s2.i4': 'Only a final value of 1 sinks a ship; arriving ships earn 30%, 45%, 60%, 75% and 100% of cargo value on final values 2 to 6.',
  'devlog.v071.s3.title': 'Eight Islands Retuned',
  'devlog.v071.s3.i1': "Lighthouse Isle's +1 for ships was too strong, so the final value now caps at 5. Lumber Isle became Shipyard Isle with +1 cargo capacity.",
  'devlog.v071.s3.i2': 'The Gambler at Free Port and the Phantom at Smugglers\' Port now sail for 0 G. Spice from the Spice Isles can sell one step above the top of the price track.',
  'devlog.v071.s3.i3': 'All eight island bases and landmarks were rebuilt in Blender; Bazaar Port is now a small town with a grand staircase.',
  'devlog.v071.s4.title': 'Other',
  'devlog.v071.s4.i1': 'Matches are always 4 players, with Bots filling empty seats; there are no 2- or 3-player games.',
  'devlog.v071.s4.i2': 'The tutorial was rewritten for the ship rules. Online rooms gain a spectator seat.',
  'devlog.v071.s4.i3': 'On phones, the table drops to 20 frames per second when idle to cut heat.',
  'devlog.v071.s4.i4': 'The lobby gains a Dev Log.',

  'devlog.v07.title': 'Island Production and Black Market Trading',
  'devlog.v07.summary': "V0.7 removes joint ventures so play centers on \"what others ship decides what I earn\", and a sunk ship no longer comes down to one die.",
  'devlog.v07.s1.title': 'A New Economy',
  'devlog.v07.s1.i1': 'Joint ventures are gone; everyone has only their own ship. Decisions per round drop from up to 7 to 3.',
  'devlog.v07.s1.i2': 'Every island produces Wood, Iron, Spice and Arms, which can be built with or shipped to the Black Market.',
  'devlog.v07.s1.i3': 'Black Market prices move with demand cards and arrivals: when everyone ships the same cargo, the price falls.',
  'devlog.v07.s1.i4': 'The 8 islands each have strengths and drawbacks; you draw 2 and keep 1 at the start.',
  'devlog.v07.s2.title': 'Roles and Buildings',
  'devlog.v07.s2.i1': 'Five roles: Guard, Pirate, Smuggler, Informant and Bookie; a role you used rests for 2 rounds.',
  'devlog.v07.s2.i2': 'Four buildings: Shipyard, Shipping Insurance, Salvage Co. and Trade Exchange, at most 2 per player.',
  'devlog.v07.s2.i3': 'The player with the most cash becomes Wanted, and a Pirate who sinks their ship earns a bounty.',
  'devlog.v07.s3.title': '3D Table and Online',
  'devlog.v07.s3.i1': 'The table is now a low-poly 3D sea scene; decisions use a card look of wood frames, parchment and brass.',
  'devlog.v07.s3.i2': 'New main menu, single player vs bots, pass-and-play and online rooms (room codes and Play Again).',
  'devlog.v07.s3.i3': 'Online decisions have a 1, 2 or 5 minute limit; if you disconnect or time out repeatedly, a Bot takes over and you can rejoin any time.',
};
