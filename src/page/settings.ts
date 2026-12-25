import { browser } from 'wxt/browser';
import type { RainyRequest } from '@/shared/messages';
import * as shared from '@/shared/settings';
import type { Settings } from '@/shared/settings';

/** Pages can't reach the memory that private windows' settings are kept in, so there the background does it. */
const inPrivate = browser.extension.inIncognitoContext;
const ask = (message: RainyRequest) => browser.runtime.sendMessage(message);

export const getSettings = (): Promise<Settings> => (inPrivate ? ask({ type: 'rainy:settings' }) : shared.getSettings());

export const saveSettings = (change: Partial<Settings>): Promise<void> =>
  inPrivate ? ask({ type: 'rainy:save', change }) : shared.saveSettings(change);
