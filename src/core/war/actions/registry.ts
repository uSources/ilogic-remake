/** Una entrada por accion de la guerra (el tipo obliga a tenerlas todas), cada una en el modulo de su tema. */
import { settleBattle } from './battle';
import type { WarActionRegistry } from './definition';
import { scout, spy } from './intel';
import { cancelOrder, order, recruit, resupply } from './orders';
import { endOrders } from './turn';

export const WAR_ACTIONS: WarActionRegistry = { recruit, resupply, order, cancelOrder, scout, spy, endOrders, settleBattle };
