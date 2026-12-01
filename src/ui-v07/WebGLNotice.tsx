import { Component, type ErrorInfo, type ReactNode } from 'react';
import { t } from '../i18n';

// What the player sees when the 3D table cannot be drawn: a short card with the usual cure. On the menu it sits over
// the plain sea-colored page (the menu keeps working); on a match screen it fills the page with a way back.

interface WebGLNoticeProps {
  /** A screen that cannot go on without the table: offers the way back. */
  readonly onExit?: (() => void) | undefined;
}

export function WebGLNotice({ onExit }: WebGLNoticeProps) {
  return (
    <div className={`webgl-notice ${onExit ? 'full' : ''}`} role="alert">
      <div className="menu-panel webgl-notice-card">
        <h2>{t('menu.webgl.title')}</h2>
        <p>{t('menu.webgl.text')}</p>
        <div className="menu-actions">
          <button type="button" className="menu-action primary" onClick={() => location.reload()}>
            {t('menu.webgl.reload')}
          </button>
          {onExit && (
            <button type="button" className="menu-action" onClick={onExit}>
              {t('menu.webgl.back')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

interface GuardProps {
  readonly children: ReactNode;
  readonly fallback: ReactNode;
}

/** Catches what the 3D side throws while it draws (a WebGL context that is lost or refused) and shows `fallback`. */
export class SceneGuard extends Component<GuardProps, { readonly failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  override componentDidCatch(error: unknown, info: ErrorInfo): void {
    // The details go to the console for whoever opens it; the player gets the card.
    console.warn('3D scene failed', error, info.componentStack);
  }

  override render(): ReactNode {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
