import { joinList, t } from '../../i18n';
import type { MatchResult, PlayerId } from '../../v07/game';
import { Card } from './parts';

interface ResultPanelProps {
  readonly result: MatchResult;
  readonly nameOf: (id: PlayerId) => string;
  readonly onRestart: () => void;
}

/** §13: wealth = cash + half the cash cost of held buildings. */
export function ResultPanel({ result, nameOf, onRestart }: ResultPanelProps) {
  const showBuildings = result.standings.some((s) => s.buildingValue > 0);
  return (
    <Card title={t('shared.result.title')} className="v7-result">
      <p>
        {t('shared.result.winners', { count: result.winners.length })}<strong>{joinList(result.winners.map(nameOf))}</strong>
      </p>
      <table>
        <thead>
          <tr>
            <th>{t('shared.result.rank')}</th>
            <th>{t('shared.result.guild')}</th>
            <th>{t('shared.result.cash')}</th>
            {showBuildings && <th>{t('shared.result.buildingValue')}</th>}
            <th>{t('shared.result.wealth')}</th>
          </tr>
        </thead>
        <tbody>
          {result.standings.map((s) => (
            <tr key={s.playerId} className={s.rank === 1 ? 'winner' : ''}>
              <td>{s.rank}</td>
              <td>{nameOf(s.playerId)}</td>
              <td>{s.cash} G</td>
              {showBuildings && <td>{s.buildingValue} G</td>}
              <td>
                <strong>{s.wealth} G</strong>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <button className="v7-primary" onClick={onRestart}>
        {t('shared.result.back')}
      </button>
    </Card>
  );
}
