import { t } from '../../settings';
import { WeatherIcon } from '../common/WeatherIcon';
import type { UIState } from '../state';

/** Avisos que salen solos y se van (sus animaciones, en styles/): carga, aviso corto y cartel del turno. */

/** Un aviso dura al menos esto, en segundos... */
const TOAST_MIN_SECONDS = 2.4;
/** ...o lo que se tarda en leerlo a esta velocidad, si es mas largo. */
const READING_CHARS_PER_SECOND = 16;

/** Barra de carga del arranque (`progress`: 0..1). */
export function Loading({ progress }: { progress: number }) {
  return (
    <div class="px loading">
      <span class="label">{t('loading')}</span>
      <div class="bar">
        <span style={{ width: `${Math.round(progress * 100)}%` }} />
      </div>
    </div>
  );
}

/** Aviso corto abajo; dura mas cuanto mas largo es el texto. Se pinta con `key={id}`: un aviso nuevo vuelve a empezar la animacion. */
export function Toast({ toast }: { toast: NonNullable<UIState['toast']> }) {
  const seconds = Math.max(TOAST_MIN_SECONDS, toast.text.length / READING_CHARS_PER_SECOND);
  return (
    <div class="px toast" role="status" style={{ animationDuration: `${seconds.toFixed(1)}s` }}>
      {toast.text}
    </div>
  );
}

/**
 * El cartel del cambio de turno y del final (tablero 11 del lienzo «Todo en estilo C»): una franja
 * oscura cruza la pantalla con el dia en oro, de quien es el turno en grande con el punto de su color
 * (y el clima, si ha cambiado) y, en el turno de otro, que esta pensando. Entra, se queda un momento y
 * se va: no tapa lo que hace el enemigo (lo sigue diciendo la barra de arriba).
 */
export function TurnBanner({ banner }: { banner: NonNullable<UIState['banner']> }) {
  return (
    <div class={`turn-banner ${banner.tone}`} role="status">
      <div class="turn-banner-text">
        <span class="turn-banner-day">{banner.eyebrow}</span>
        <span class="turn-banner-title">
          <i class="turn-banner-dot" aria-hidden="true" />
          {banner.title}
          {banner.weather && <WeatherIcon id={banner.weather} cls="px-icon turn-banner-weather" />}
        </span>
        {banner.note && <span class="turn-banner-note">{banner.note}</span>}
      </div>
    </div>
  );
}
