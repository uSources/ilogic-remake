import { t } from '../../settings';
import type { BattleSideVM, BattleVM } from '../store';

/** La escena de combate de cerca: bandas negras arriba y abajo y los bordes oscurecidos, como en el cine. */
export function CinemaFrame() {
  return (
    <div class="cinema" aria-hidden="true">
      <i class="cinema-bar top" />
      <i class="cinema-bar bottom" />
    </div>
  );
}

/** El nombre y la vida de una de las dos, arriba de su mitad: la barra se vacia con los golpes. */
function SideBar({ side, half }: { side: BattleSideVM; half: 'left' | 'right' }) {
  return (
    <div class={`battle-side ${half} ${side.tone}`}>
      <span class="battle-name">{side.name}</span>
      <span class="battle-life">
        <span class="battle-life-bar">
          <i style={{ width: `${Math.max(0, Math.min(100, side.life))}%` }} />
        </span>
        <b class="num">{side.life}</b>
      </span>
    </div>
  );
}

/**
 * Lo que se lee encima de la escena de combate (la dibuja el motor, engine/battle): arriba, el nombre y
 * la vida de cada una; en la mitad que recibe el golpe, el daño en grande (en oro si es critico); abajo,
 * como saltarla. Se salta con un clic, Esc o Enter (lo escucha la partida).
 */
export function Battle({ battle }: { battle: BattleVM }) {
  const { hit } = battle;
  return (
    <div class="battle" role="status">
      <SideBar side={battle.left} half="left" />
      <SideBar side={battle.right} half="right" />
      {hit && (
        <span key={hit.id} class={`battle-hit ${hit.half} ${hit.critical ? 'critical' : ''}`}>
          {hit.text}
        </span>
      )}
      <span class="battle-skip keys">{t('battleSkip')}</span>
      <span class="battle-skip touch">{t('battleSkipTouch')}</span>
    </div>
  );
}
