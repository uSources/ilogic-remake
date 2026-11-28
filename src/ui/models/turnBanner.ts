import type { Side, TurnBannerVM } from '../../hud/store';
import { t, type TextKey } from '../../settings';

/** De quien es el turno, en grande (como arriba a la izquierda, TopBar.tsx). */
const TURN_TITLE: Record<Side, TextKey> = { own: 'turnTitleOwn', ally: 'turnTitleAlly', enemy: 'turnTitleEnemy' };
/** Lo de debajo en el turno de otro; en el propio, nada (ya se sabe que hacer). */
const THINKING: Partial<Record<Side, TextKey>> = { ally: 'allyThinking', enemy: 'enemyThinking' };

const dayText = (day: number): string => `${t('dayTitle')} ${day}`;

/**
 * El cartel del cambio de turno: el dia, de quien es el turno y, si es de otro, que esta pensando. El
 * clima va solo si ha cambiado (lo decide quien lo enseña).
 */
export function turnBanner(side: Side, day: number, weather: string | null = null): TurnBannerVM {
  const thinking = THINKING[side];
  return {
    eyebrow: dayText(day),
    title: t(TURN_TITLE[side]),
    note: thinking ? t(thinking) : null,
    tone: side === 'enemy' ? 'red' : 'blue',
    weather,
  };
}

/** El cartel del final: el dia y si se ha ganado (en azul) o perdido (en rojo). */
export function endBanner(won: boolean, day: number): TurnBannerVM {
  return { eyebrow: dayText(day), title: t(won ? 'victory' : 'defeat'), note: null, tone: won ? 'blue' : 'red', weather: null };
}
