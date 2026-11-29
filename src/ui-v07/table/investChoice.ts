import { joinList, t } from '../../i18n';
import type { DecisionContext } from '../../v07/bots';
import { BUILDING_IDS, GOODS, SHIP_TYPE_IDS, V08_BUILDING_IDS, buildingCost, capacityFor, facilityOf, materialCost, materialsOn, shipCostFor, skillLevel, traitOf, type BuildingId, type GoodId, type Goods, type MaterialAction, type RoleId, type ShipTypeId } from '../../v07/game';
import { BUILDING_LABELS, GOOD_LABELS } from '../labels';
import { legalOf, type ActionOf } from './forms';

// The investment decision (§5 step 2, §8, §10) as plain data, shared by the 2D form and the 3D
// island. What is allowed comes only from the legal actions the runner offered; the reasons and
// reminders below just explain them in words (restating game-design.md, adding no rules).

export const NO_LOAD: Goods = { wood: 0, iron: 0, spice: 0, arms: 0 };

export interface InvestChoice {
  readonly build: BuildingId | null;
  readonly load: Goods;
  /** Ship-bay experiment (rules.ships): the ship type picked; null while none is picked (and always when the experiment is off). */
  readonly shipType?: ShipTypeId | null;
  /** V0.8 prototype (rules.v08, not rules): the one material action of this submission (raise a building, open a ship skill); null or absent for none. */
  readonly material?: MaterialAction | null;
  /** V0.8 prototype: the good a tradehouse owner protects this round; null or absent until one is named (the first is taken then). */
  readonly protect?: GoodId | null;
  /**
   * V0.8 (v08.tradehouse.buyoutChosen): the crate a tradehouse owner leaves for the tradehouse to buy; null or absent for
   * none. Loading the last crate of that good drops it (the action without a crate for the tradehouse is used then).
   */
  readonly sell?: GoodId | null;
  /** V0.8 prototype: the gamble declares 「加注」 (its skill open): only the top final arrives, at a multiple. */
  readonly raise?: boolean;
}

export const EMPTY_CHOICE: InvestChoice = { build: null, load: NO_LOAD };

type InvestAction = ActionOf<'invest'>;

const sameGoods = (a: Goods, b: Goods): boolean => GOODS.every((g) => a[g] === b[g]);
export const unitsOf = (g: Goods): number => GOODS.reduce((n, k) => n + g[k], 0);

export function investOptions(context: DecisionContext): InvestAction[] {
  return legalOf(context, 'invest');
}

const me = (context: DecisionContext) => context.view.players.find((p) => p.id === context.view.playerId)!;

export interface BuildOption {
  readonly id: BuildingId;
  readonly cash: number;
  readonly goods: Goods;
  /** Offered by the legal actions. */
  readonly legal: boolean;
  /** Why it is not offered, for the greyed-out card; null when legal. */
  readonly reason: string | null;
}

/**
 * Every building, offered or not, with the reason it is not (§10.1, §10.2). `load` is the cargo
 * already on the ship: crates loaded cannot also go into a building (§8), so a building the
 * remaining stock cannot pay for is greyed out and says which goods are on the ship.
 */
export function buildOptions(context: DecisionContext, options: readonly InvestAction[], load: Goods = NO_LOAD): BuildOption[] {
  const { rules, myStock } = context.view;
  const player = me(context);
  const offered = new Set(options.map((a) => a.build));
  return BUILDING_IDS.map((id): BuildOption => {
    const goods = buildingCost(rules, id);
    const cash = rules.buildings.costs[id].cash;
    const legal = offered.has(id) && options.some((a) => a.build === id && sameGoods(a.load, load));
    const lacking = GOODS.filter((g) => myStock[g] < goods[g]).map((g) => GOOD_LABELS[g]);
    const onShip = GOODS.filter((g) => myStock[g] >= goods[g] && myStock[g] - load[g] < goods[g]).map((g) => GOOD_LABELS[g]);
    const reason = legal
      ? null
      : offered.has(id)
        ? onShip.length > 0
          ? t('shared.invest.onShip', { goods: joinList(onShip) })
          : t('shared.invest.cashShortSail')
        : player.buildings.includes(id)
          ? t('shared.invest.alreadyBuilt')
          : player.buildings.length >= rules.buildings.maxPerPlayer
            ? t('shared.invest.maxBuildings', { count: rules.buildings.maxPerPlayer })
            : lacking.length > 0
              ? t('shared.invest.lacking', { goods: joinList(lacking) })
              : player.cash < cash
                ? t('shared.invest.cashShort', { cash })
                : t('shared.invest.cannotBuild');
    return { id, cash, goods, legal, reason };
  });
}

/** Can the player still build at all this round (offered at least one building)? */
export const canBuildAny = (options: readonly InvestAction[]): boolean => options.some((a) => a.build !== null);

/** A sailing action carries the ship type when the experiment is on; an empty ship (no sailing) has none. */
const sameShip = (a: InvestAction, choice: InvestChoice): boolean => unitsOf(a.load) === 0 || a.shipType === (choice.shipType ?? undefined);

const sameMaterial = (a: MaterialAction | undefined, b: MaterialAction | null | undefined): boolean => {
  if (a === undefined || b === undefined || b === null) return a === undefined && (b === undefined || b === null);
  return a.kind === b.kind && (a.kind === 'build' ? b.kind === 'build' && a.building === b.building : b.kind !== 'build' && a.ship === b.ship);
};

/**
 * The V0.8 prototype's extras on an action: the chosen material action exactly; the gamble's raise exactly as declared;
 * never private crates (not offered here); the protected good as named, or any (the first offered) while none is.
 */
const sameExtras = (a: InvestAction, choice: InvestChoice): boolean =>
  sameMaterial(a.material, choice.material) && (a.raise === true) === (choice.raise === true) && a.privateLoad === undefined && (choice.protect == null || a.protect === undefined || a.protect === choice.protect);

export function actionFor(options: readonly InvestAction[], choice: InvestChoice): InvestAction | undefined {
  const sells = (a: InvestAction, sell: GoodId | null) => (a.sell ?? null) === sell;
  const base = (a: InvestAction) => a.build === choice.build && sameGoods(a.load, choice.load) && sameShip(a, choice) && sameExtras(a, choice);
  const exact = options.find((a) => base(a) && sells(a, choice.sell ?? null));
  // The crate named for the tradehouse went onto the ship (or the tradehouse is no longer in this choice): sell nothing.
  return exact ?? (choice.sell == null ? undefined : options.find((a) => base(a) && sells(a, null)));
}

/** v08.tradehouse.buyoutChosen: the goods this choice may leave one crate of for the tradehouse (empty: none, or no tradehouse). */
export function sellChoices(options: readonly InvestAction[], choice: InvestChoice): GoodId[] {
  return GOODS.filter((g) => actionFor(options, { ...choice, sell: g })?.sell === g);
}

/**
 * Choose a building. The cargo stays when it is still legal with it; otherwise only the crates
 * that no longer fit come off (the largest legal part of the cargo stays), never the whole ship.
 */
export function withBuild(options: readonly InvestAction[], choice: InvestChoice, build: BuildingId | null): InvestChoice {
  return fitted(options, { ...choice, build }, choice.load);
}

/** Pick a ship type (null: not sailing). The cargo stays when it still fits; otherwise the largest legal part of it stays. */
export function withShipType(options: readonly InvestAction[], choice: InvestChoice, shipType: ShipTypeId | null): InvestChoice {
  // A raise belongs to the ship it was declared on: another ship starts without it.
  const raise = choice.raise === true && shipType === choice.shipType;
  return fitted(options, { ...choice, shipType, ...(choice.raise === undefined ? {} : { raise }) }, choice.load);
}

/** `next` with `load` kept when it is a legal action, else the largest legal part of it. */
function fitted(options: readonly InvestAction[], next: InvestChoice, load: Goods): InvestChoice {
  // A raise that the new choice no longer allows (another ship, the skill's opening taken back) is dropped, not the cargo.
  if (next.raise === true && !options.some((a) => a.build === next.build && sameShip(a, next) && sameExtras(a, next))) return fitted(options, { ...next, raise: false }, load);
  const kept = { ...next, load };
  if (actionFor(options, kept)) return kept;
  const fits = options
    .filter((a) => a.build === next.build && sameShip(a, next) && sameExtras(a, next) && GOODS.every((g) => a.load[g] <= load[g]))
    .reduce<Goods>((best, a) => (unitsOf(a.load) > unitsOf(best) ? a.load : best), NO_LOAD);
  return { ...next, load: fits };
}

/** Take a material action (null: none). The cargo stays when the warehouse still covers it; otherwise the largest legal part of it stays. */
export function withMaterial(options: readonly InvestAction[], choice: InvestChoice, material: MaterialAction | null): InvestChoice {
  return fitted(options, { ...choice, material }, choice.load);
}

/** Whether the choice as it stands may be sent with the raise declared (the gamble, its skill open, something aboard). */
export function canRaise(options: readonly InvestAction[], choice: InvestChoice): boolean {
  return actionFor(options, { ...choice, raise: true }) !== undefined;
}

/** Declare the raise or take it back; declaring it where it is not legal leaves the choice as it was. */
export function withRaise(options: readonly InvestAction[], choice: InvestChoice, raise: boolean): InvestChoice {
  if (raise && !canRaise(options, choice)) return choice;
  return { ...choice, raise };
}

/** The reason a ship skill that is open already gives; `shipSkills` reads it back to tell open from closed. */
const openAlready = (): string => t('shared.invest.alreadyOpen');

/** One material action as a card: what it is, what it costs, whether it can be taken now and why not. */
export interface MaterialCard {
  readonly material: MaterialAction;
  readonly cost: Goods;
  readonly legal: boolean;
  readonly reason: string | null;
}

/**
 * V0.8 prototype (not rules): the three buildings, then the five ship skills, each with its cost. What can be taken
 * comes from the legal actions; the reasons restate the prototype's limits from its own numbers. Empty when the
 * rules have no material actions.
 */
export function materialCards(context: DecisionContext): MaterialCard[] {
  const { rules } = context.view;
  if (!materialsOn(rules)) return [];
  const player = me(context);
  const offered = investOptions(context).flatMap((a) => (a.material ? [a.material] : []));
  const opened = SHIP_TYPE_IDS.filter((t) => skillLevel(rules, player, t) > 0);
  const all: MaterialAction[] = [...V08_BUILDING_IDS.map((building) => ({ kind: 'build' as const, building })), ...SHIP_TYPE_IDS.map((ship) => ({ kind: 'open' as const, ship }))];
  return all.map((material): MaterialCard => {
    const cost = materialCost(rules, material);
    const legal = offered.some((m) => sameMaterial(m, material));
    const reason = legal
      ? null
      : material.kind === 'build' && facilityOf(rules, player) !== null
        ? t('shared.invest.oneBuildingPerMatch', { count: rules.v08.maxBuildings })
        : material.kind === 'open' && opened.includes(material.ship)
          ? openAlready()
          : material.kind === 'open' && opened.length >= rules.v08.maxSkills
            ? t('shared.invest.maxSkills', { count: rules.v08.maxSkills })
            : GOODS.some((g) => context.view.myStock[g] < cost[g])
              ? t('shared.invest.noMaterials')
              : t('shared.invest.cannotDo');
    return { material, cost, legal, reason };
  });
}

/**
 * The cards as the loading step shows them: a building whose crates are on the ship (not enough left in the warehouse)
 * is out of reach until they are taken off. The ship skills are opened before loading and stay as they are.
 */
export function withCargoAboard(cards: readonly MaterialCard[], stock: Goods, load: Goods): MaterialCard[] {
  return cards.map((c) => (c.material.kind === 'build' && c.legal && GOODS.some((g) => stock[g] - load[g] < c.cost[g]) ? { ...c, legal: false, reason: t('shared.invest.noMaterialsOnShip') } : c));
}

/** A ship's skill as the ship pick shows it: `open` since an earlier round, `opening` in this choice, or `closed`. */
export interface ShipSkill {
  readonly state: 'open' | 'opening' | 'closed';
  readonly cost: Goods;
  /** Whether it can be opened now (never for one open already). */
  readonly legal: boolean;
  /** Why it cannot be opened now; null when it can, or when it is open already. */
  readonly reason: string | null;
}

/** The skill of each ship type, from the material cards and what the choice opens; empty when the rules have no skills. */
export function shipSkills(cards: readonly MaterialCard[], choice: InvestChoice): Partial<Record<ShipTypeId, ShipSkill>> {
  return Object.fromEntries(
    cards.flatMap((c): [ShipTypeId, ShipSkill][] => {
      if (c.material.kind !== 'open') return [];
      const { ship } = c.material;
      const open = c.reason === openAlready();
      const opening = choice.material?.kind === 'open' && choice.material.ship === ship;
      return [[ship, { state: open ? 'open' : opening ? 'opening' : 'closed', cost: c.cost, legal: c.legal, reason: open ? null : c.reason }]];
    }),
  );
}

/** The goods a tradehouse owner may protect this round (with the tradehouse standing, or raised in this choice); empty otherwise. */
export function protectChoices(context: DecisionContext, choice: InvestChoice): GoodId[] {
  const { rules } = context.view;
  // v08.tradehouse.named: without the naming there is no good to pick.
  if (!materialsOn(rules) || rules.v08.tradehouse.named !== 1) return [];
  const has = facilityOf(rules, me(context)) === 'tradehouse' || (choice.material?.kind === 'build' && choice.material.building === 'tradehouse');
  return has ? [...GOODS] : [];
}

/** The crates `after` no longer carries compared with `before` (what a change of building took off). */
export function unloadedBy(before: Goods, after: Goods): Goods {
  return Object.fromEntries(GOODS.map((g) => [g, Math.max(0, before[g] - after[g])])) as Goods;
}

/** One more unit of `good` on the ship, if that is still a legal action. */
export function canLoad(options: readonly InvestAction[], choice: InvestChoice, good: GoodId): boolean {
  return actionFor(options, { ...choice, load: { ...choice.load, [good]: choice.load[good] + 1 } }) !== undefined;
}

export function loadOne(options: readonly InvestAction[], choice: InvestChoice, good: GoodId): InvestChoice {
  return canLoad(options, choice, good) ? { ...choice, load: { ...choice.load, [good]: choice.load[good] + 1 } } : choice;
}

export function unloadOne(choice: InvestChoice, good: GoodId): InvestChoice {
  return choice.load[good] > 0 ? { ...choice, load: { ...choice.load, [good]: choice.load[good] - 1 } } : choice;
}

/** What the warehouse looks like: goods the building uses, goods on the ship, goods left behind. */
export function stockSplit(context: DecisionContext, choice: InvestChoice): { readonly forBuild: Goods; readonly onShip: Goods; readonly left: Goods } {
  const material = choice.material ? materialCost(context.view.rules, choice.material) : NO_LOAD;
  const building = choice.build === null ? NO_LOAD : buildingCost(context.view.rules, choice.build);
  const forBuild = Object.fromEntries(GOODS.map((g) => [g, building[g] + material[g]])) as Goods;
  const left = Object.fromEntries(GOODS.map((g) => [g, context.view.myStock[g] - forBuild[g] - choice.load[g]])) as Goods;
  return { forBuild, onShip: choice.load, left };
}

/** Ship capacity with the chosen building (a shipyard built now counts at once, §8). */
export function capacityWith(context: DecisionContext, build: BuildingId | null, shipType: ShipTypeId | null = null): number {
  const player = me(context);
  const { rules } = context.view;
  const bonus = rules.ships.enabled === 1 && shipType !== null ? rules.ships.types[shipType].capacity : 0;
  return capacityFor(rules, build === null ? player.buildings : [...player.buildings, build], player.island) + bonus;
}

export interface InvestSummary {
  readonly buildCash: number;
  readonly shipCost: number;
  readonly sails: boolean;
  readonly cashBefore: number;
  readonly cashAfter: number;
  readonly loaded: number;
  readonly capacity: number;
}

export function investSummary(context: DecisionContext, choice: InvestChoice): InvestSummary {
  const player = me(context);
  const { rules } = context.view;
  const loaded = unitsOf(choice.load);
  const buildCash = choice.build === null ? 0 : rules.buildings.costs[choice.build].cash;
  const shipCost = shipCostFor(rules, player.island, choice.shipType ?? undefined, choice.load);
  const sails = loaded > 0;
  return { buildCash, shipCost, sails, cashBefore: player.cash, cashAfter: player.cash - buildCash - (sails ? shipCost : 0), loaded, capacity: capacityWith(context, choice.build, choice.shipType ?? null) };
}

/** What a note shows as icons; the full sentence (`text`) opens on hover or tap. */
export type NoteChip =
  | { readonly kind: 'good'; readonly good: GoodId; readonly count?: number }
  | { readonly kind: 'role'; readonly role: RoleId }
  | { readonly kind: 'ship'; readonly text?: string }
  | { readonly kind: 'coin'; readonly text: string }
  | { readonly kind: 'house' }
  | { readonly kind: 'wanted' }
  | { readonly kind: 'alert' };

/** Reminders shown next to the thing they are about. Each restates a rule; none adds one. */
export interface InvestNote {
  readonly at: 'warehouse' | 'ship';
  readonly text: string;
  /** A few characters said out loud next to the icons. */
  readonly label: string;
  readonly chips: readonly NoteChip[];
}

export function investNotes(context: DecisionContext, choice: InvestChoice): InvestNote[] {
  const { view } = context;
  const player = me(context);
  const notes: InvestNote[] = [];
  const split = stockSplit(context, choice);
  if (choice.build !== null) {
    const usedGoods = GOODS.filter((g) => split.forBuild[g] > 0);
    const used = usedGoods.map((g) => `${split.forBuild[g]} ${GOOD_LABELS[g]}`);
    // §8: goods used for a building cannot be loaded.
    if (used.length > 0) {
      notes.push({ at: 'warehouse', text: t('shared.invest.noteBuildUses', { building: BUILDING_LABELS[choice.build], used: joinList(used) }), label: t('shared.invest.noteBuildUsesLabel'), chips: [{ kind: 'house' }, ...usedGoods.map((good): NoteChip => ({ kind: 'good', good, count: split.forBuild[good] }))] });
    }
    // §8: a shipyard built this round raises the capacity at once.
    if (choice.build === 'shipyard') notes.push({ at: 'ship', text: t('shared.invest.noteShipyard'), label: t('shared.invest.noteShipyardLabel'), chips: [{ kind: 'ship', text: '+1' }] });
  }
  if (unitsOf(choice.load) > 0) {
    // Ship-bay experiment: a hidden ship is out of customs' reach. (No note for the ordinary ship: customs is on the role cards.)
    const hidden = view.rules.ships.enabled === 1 && choice.shipType != null && view.rules.ships.types[choice.shipType].secret === 1;
    if (hidden) notes.push({ at: 'ship', text: t('shared.invest.notePhantom'), label: t('shared.invest.notePhantomLabel'), chips: [{ kind: 'role', role: 'customs' }, { kind: 'ship', text: t('shared.invest.chipVoid') }] });
  }
  // §11.2: the spice isles charge a ship that carries spice.
  const spiceFee = traitOf(view.rules, player.island).spiceShipFee;
  if (spiceFee > 0 && choice.load.spice > 0 && unitsOf(choice.load) > 0) {
    notes.push({ at: 'ship', text: t('shared.invest.noteSpiceFee', { fee: spiceFee }), label: t('shared.invest.noteSpiceFeeLabel'), chips: [{ kind: 'good', good: 'spice', count: choice.load.spice }, { kind: 'ship', text: `+${spiceFee}` }] });
  }
  // §9.6: sinking a ship that carries the wanted player's goods pays the pirates more.
  if (unitsOf(choice.load) > 0 && view.wanted.includes(view.playerId)) {
    notes.push({ at: 'ship', text: t('shared.invest.noteWanted', { bonus: view.rules.wanted.lootBonus }), label: t('shared.invest.noteWantedLabel'), chips: [{ kind: 'wanted' }, { kind: 'role', role: 'pirate' }, { kind: 'coin', text: `+${view.rules.wanted.lootBonus}` }] });
  }
  // §6.3: spice left in the warehouse spoils at the end of the round (Spice Isles excepted, §11.2).
  if (split.left.spice > 0 && traitOf(view.rules, player.island).keepsSpice === 0) {
    notes.push({ at: 'warehouse', text: t('shared.invest.noteSpoil', { count: split.left.spice }), label: t('shared.invest.noteSpoilLabel'), chips: [{ kind: 'good', good: 'spice', count: split.left.spice }, { kind: 'alert' }] });
  }
  return notes;
}

/** The submit button says what is being submitted. */
export function submitLabel(choice: InvestChoice, summary: InvestSummary): string {
  const parts = [choice.build ? t('shared.invest.submitBuild', { building: BUILDING_LABELS[choice.build] }) : null, summary.sails ? t('shared.invest.submitSail', { count: summary.loaded }) : null].filter(Boolean);
  return parts.length > 0 ? t('shared.invest.submit', { parts: parts.join(t('shared.invest.submitJoin')) }) : t('shared.invest.submitNone');
}

/** Parts of the decision the player has not dealt with yet: they glow gold until done. */
export interface InvestTodo {
  /** A building could be built and the player has neither picked one nor chosen "不蓋". */
  readonly build: boolean;
  /** Something could be loaded and the ship is still empty (an empty ship stays in port, §8). */
  readonly cargo: boolean;
  /** V0.8: a building could be raised this round and the round's material action is still unused. */
  readonly facility: boolean;
}

export function investTodo(options: readonly InvestAction[], choice: InvestChoice, buildDecided: boolean, materials: readonly MaterialCard[] = []): InvestTodo {
  return {
    build: !buildDecided && choice.build === null && canBuildAny(options),
    cargo: unitsOf(choice.load) === 0 && GOODS.some((g) => canLoad(options, choice, g)),
    facility: choice.material == null && materials.some((c) => c.material.kind === 'build' && c.legal),
  };
}

/** Where 「回去補上」 leads: to the buildings when only the building is left undone, else to the cargo (the default). */
export function reminderReturn(todo: InvestTodo): 'facility' | 'cargo' {
  return todo.facility && !todo.cargo ? 'facility' : 'cargo';
}

/** What the "not finished yet" reminder says before submitting; empty when there is nothing to remind. */
export function todoReminders(todo: InvestTodo): string[] {
  return [
    ...(todo.build ? [t('shared.invest.todoBuild')] : []),
    ...(todo.facility ? [t('shared.invest.todoFacility')] : []),
    ...(todo.cargo ? [t('shared.invest.todoCargo')] : []),
  ];
}
