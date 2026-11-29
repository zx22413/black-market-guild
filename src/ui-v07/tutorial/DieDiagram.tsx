// The die's final value against where a ship arrives or sinks (the beginner tutorial's 航行骰 step):
// the raw roll, what moves it, and a strip of the faces split at the arrival line.

interface DieDiagramProps {
  readonly successMin: number;
  readonly dieMax: number;
}

import { t } from '../../i18n';

export function DieDiagram({ successMin, dieMax }: DieDiagramProps) {
  const faces = Array.from({ length: dieMax }, (_, i) => i + 1);
  const sinking = faces.filter((f) => f < successMin);
  const arriving = faces.filter((f) => f >= successMin);
  return (
    <figure className="die-diagram" aria-label={t('tutui.die.aria', { successMin, dieMax, sinkMax: successMin - 1 })}>
      <div className="die-formula">
        <span>{t('tutui.die.start')}</span>
        <b>±</b>
        <span>{t('tutui.die.event')}</span>
        <b>±</b>
        <span>{t('tutui.die.role')}</span>
        <b>{t('tutui.die.equals')}</b>
        <span className="die-final">{t('tutui.die.final')}</span>
      </div>
      <div className="die-strip">
        <div className="die-group sink" style={{ flexGrow: sinking.length }}>
          <div className="die-faces">
            {sinking.map((f) => (
              <i key={f}>{f}</i>
            ))}
          </div>
          <small>{t('tutui.die.sink')}</small>
        </div>
        <div className="die-group arrive" style={{ flexGrow: arriving.length }}>
          <div className="die-faces">
            {arriving.map((f) => (
              <i key={f}>{f}</i>
            ))}
          </div>
          <small>{t('tutui.die.arrive')}</small>
        </div>
      </div>
    </figure>
  );
}
