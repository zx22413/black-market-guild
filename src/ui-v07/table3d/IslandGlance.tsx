import { t } from '../../i18n';
import type { IslandId } from '../../v07/game';
import { GoodIcon } from './GoodIcon';
import { islandGlance, type GlanceIcon } from '../table/islandGlance';
import { useRules } from './rulesContext';
import { IconDisc, tokenIconUrl } from './icons';
import { roleIconUrl } from './RoleBadges';

// An island's effects as small rows: a +/− disc, the thing it touches (a goods chip, a role or the
// ship) and a few words. The full sentence is what the caller shows on hover or tap.

function Thing({ icon }: { readonly icon: GlanceIcon }) {
  if (icon.kind === 'good') {
    return <GoodIcon good={icon.good} />;
  }
  return icon.kind === 'role' ? <IconDisc src={roleIconUrl(icon.role)} badge /> : <IconDisc src={tokenIconUrl('ship')} />;
}

export function IslandGlance({ island }: { readonly island: IslandId }) {
  const rules = useRules();
  return (
    <span className="glance">
      {islandGlance(rules, island).map((item, i) => (
        <span key={i} className={`glance-row ${item.sign > 0 ? 'pro' : 'con'}`}>
          <i className="sign" aria-label={item.sign > 0 ? t('invest.island.pro') : t('invest.island.con')}>
            {item.sign > 0 ? '＋' : '－'}
          </i>
          <Thing icon={item.icon} />
          {item.text}
        </span>
      ))}
    </span>
  );
}
