import type { Deployment, PlayerId, RoleId } from '../../v07/game';
import { t } from '../../i18n';
import { ROLE_LABELS, ROLE_TEXT } from '../labels';
import { deploymentNote } from '../table/deployChoice';
import { GoodIcon } from './GoodIcon';
import { InfoTip } from './InfoTip';
import { roleKey, type RoleResult } from './roleResults';
import { cardIconUrl } from './cardArt';

// The role icons hanging on what each role targeted (a ship, or the harbor for brokers): one round
// badge per deployed role, ringed in the color of the player who sent it. Icons are the
// game-icons.net set in public/art/icons (sources in public/art/SOURCES.md).

/** The broker's rising chart is its own icon, so it never looks like the exchange's scales. */
/** A role's icon, drawn from its card's picture (cardArt.ts). */
export const roleIconUrl = (role: RoleId): string => cardIconUrl({ kind: 'role', id: role });

export interface RoleBadgesProps {
  readonly deployments: readonly Deployment[];
  readonly colorOf: (id: PlayerId) => string;
  readonly nameOf: (id: PlayerId) => string;
  /** The stamp to show on a badge once its result is known (the V0.6 查獲 stamp, for every role). */
  readonly stamp?: ((d: Deployment) => RoleResult | null) | undefined;
}

export function RoleBadges({ deployments, colorOf, nameOf, stamp }: RoleBadgesProps) {
  return (
    <span className="role-badges">
      {deployments.map((d) => {
        const result = stamp?.(d) ?? null;
        const what = `${ROLE_LABELS[d.role]}${deploymentNote(d) ? ` ${deploymentNote(d)}` : ''} · ${nameOf(d.playerId)}${result ? t('resolve.badge.resultSuffix', { text: result.text }) : ''}`;
        return (
          <InfoTip
            key={roleKey(d)}
            title={`${ROLE_LABELS[d.role]} · ${nameOf(d.playerId)}`}
            text={
              <>
                {deploymentNote(d) && <>{deploymentNote(d)}{t('resolve.sentence.end')}</>}
                {ROLE_TEXT[d.role]}
                {result && <>{t('resolve.badge.result', { text: result.text })}</>}
              </>
            }
          >
            <span className="role-badge" style={{ borderColor: colorOf(d.playerId) }} aria-label={what}>
              <img src={roleIconUrl(d.role)} alt="" />
              {d.namedGood && (
                <small>
                  <GoodIcon good={d.namedGood} size="sm" tip={false} />
                </small>
              )}
              {result && <b className={`role-stamp ${result.tone}`}>{result.text}</b>}
            </span>
          </InfoTip>
        );
      })}
    </span>
  );
}
