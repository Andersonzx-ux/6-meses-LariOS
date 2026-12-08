import type { AppDefinition } from '../types';

/**
 * Aplicativos das próximas etapas. Estão registrados só como atalhos:
 * sem `mount`, o AppManager avisa que ainda não estão disponíveis.
 * Para implementar um deles, troque `status` por 'available' e adicione `mount`.
 */
export const PLANNED_APPS: readonly AppDefinition[] = [
];
