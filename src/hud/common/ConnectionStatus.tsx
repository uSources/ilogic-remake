/** Como esta la conexion por la red: el color de su punto (verde, dorado que late, rojo). */
export type ConnectionState = 'online' | 'connecting' | 'reconnecting' | 'offline' | 'closed';

/**
 * Como va la conexion, en texto claro con su punto delante: «Conectado», «Esperando al equipo 2…».
 * La misma en En línea (arriba a la derecha) y en la partida (bajo la barra de arriba, `netline`).
 */
export function ConnectionStatus({ state, text, cls = '' }: { state: ConnectionState; text: string; cls?: string }) {
  return (
    <span class={`conn-status ${state} ${cls}`} role="status">
      <i aria-hidden="true" />
      <span class="conn-status-text">{text}</span>
    </span>
  );
}
