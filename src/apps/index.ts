import type { AppManager } from '../core/AppManager';
import type { AppDefinition } from '../types';
import { aboutApp } from './about/AboutApp';
import { correioApp } from './correio/CorreioApp';
import { dreamsApp } from './dreams/DreamsApp';
import { entreAguasApp } from './entre-aguas/EntreAguasApp';
import { moodApp } from './mood/MoodApp';
import { meuLugarFavoritoApp } from './meu-lugar-favorito/MeuLugarFavoritoApp';
import { PLANNED_APPS } from './planned';
import { secretApp } from './secret/SecretApp';
import { settingsApp } from './settings/SettingsApp';
import { usApp } from './us/UsApp';
import { windowLabApp } from './window-lab/WindowLabApp';

/** Ordem importa: define a ordem dos ícones e do menu. */
export const BUILT_IN_APPS: readonly AppDefinition[] = [
  meuLugarFavoritoApp,
  correioApp,
  dreamsApp,
  moodApp,
  secretApp,
  usApp,
  ...PLANNED_APPS,
  entreAguasApp,
  aboutApp,
  windowLabApp,
  settingsApp,
];

export function registerBuiltInApps(apps: AppManager): void {
  for (const app of BUILT_IN_APPS) apps.register(app);
}
