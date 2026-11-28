/** Como esta la conexion por la red: el color de su punto (verde, dorado que late, rojo). */
export type ConnectionState = 'online' | 'connecting' | 'reconnecting' | 'offline' | 'closed';

/**
 * La pastilla oscura de la conexion: su punto y lo que dice («Conectado», «Esperando al equipo 2…»).
 * La misma en En línea (arriba a la derecha) y en la partida (bajo la barra de arriba, `netline`).
 */
export function ConnectionPill({ state, text, cls = '' }: { state: ConnectionState; text: string; cls?: string }) {
  return (
    <span class={`conn-pill ${state} ${cls}`} role="status">
      <i aria-hidden="true" />
      <span class="conn-pill-text">{text}</span>
    </span>
  );
}
