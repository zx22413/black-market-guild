import { t } from '../../i18n';
import { WaxSeal } from '../skin/ornaments';
import './sealSubmit.css';

// Submitting seals the decision: the bar's submit button is a red wax seal. Once pressed it stays on
// the bar while the others decide, turned and marked 已封, and the choices it sealed go quiet
// (Table3DScreen keeps them; sealSubmit.css). The tutorial still finds it as data-focus="submit".

export interface SealSubmitProps {
  readonly onClick?: () => void;
  readonly disabled?: boolean;
  /** Already submitted: shown on the bar while waiting, no longer pressable. */
  readonly sealed?: boolean;
  /** Everything is settled: the seal glows to say it can be pressed. */
  readonly glow?: boolean;
}

export function SealSubmit({ onClick, disabled = false, sealed = false, glow = false }: SealSubmitProps) {
  return (
    <button
      type="button"
      className={`seal-submit ${sealed ? 'sealed' : ''} ${glow && !disabled && !sealed ? 'glow' : ''}`}
      data-focus={sealed ? undefined : 'submit'}
      disabled={disabled || sealed}
      aria-label={sealed ? t('invest.seal.sealedLabel') : t('invest.seal.submit')}
      onClick={sealed ? undefined : onClick}
    >
      <WaxSeal />
      <span>{sealed ? t('invest.seal.sealed') : t('invest.seal.submit')}</span>
    </button>
  );
}
