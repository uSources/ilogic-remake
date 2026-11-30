import { t } from '../../settings';
import type { BattleSideVM, BattleVM } from '../store';

/** Arriba de su mitad: de quien es y que hace, su nombre y su vida en barritas (como en la partida). */
function SideBar({ side, half }: { side: BattleSideVM; half: 'left' | 'right' }) {
  return (
    <div class={`battle-side ${half} ${side.tone}`}>
      <span class="battle-role">{side.role}</span>
      <span class="battle-name">{side.name}</span>
      <span class="battle-life">
        <span class="battle-segments" aria-hidden="true">
          {side.segments.map((full, index) => (
            <i key={index} class={full ? 'full' : ''} />
          ))}
        </span>
        <b class="num">{side.life}</b>
      </span>
    </div>
  );
}

/**
 * Lo que se lee encima de la escena de combate (la dibuja el motor, engine/battle): arriba, de quien es
 * cada una, su nombre y su vida; en la mitad que recibe el golpe, el daño en grande (con un critico,
 * «¡Crítico!» en oro y por que); abajo, como saltarla. Se salta con un clic, Esc o Enter (lo escucha la
 * partida).
 */
export function Battle({ battle }: { battle: BattleVM }) {
  const { hit } = battle;
  return (
    <div class="battle" role="status">
      <div class="battle-shade" aria-hidden="true" />
      <SideBar side={battle.left} half="left" />
      <SideBar side={battle.right} half="right" />
      {hit && (
        <span key={hit.id} class={`battle-hit ${hit.half} ${hit.critical ? 'critical' : ''}`}>
          <span class="battle-hit-line">
            {hit.critical && <span class="battle-hit-label">{hit.critical.label}</span>}
            <span class="battle-hit-damage">{hit.damage}</span>
          </span>
          {hit.critical && <span class="battle-hit-reason">{hit.critical.reason}</span>}
        </span>
      )}
      <span class="battle-skip keys">{t('battleSkip')}</span>
      <span class="battle-skip touch">{t('battleSkipTouch')}</span>
    </div>
  );
}
