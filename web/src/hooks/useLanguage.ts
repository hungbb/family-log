import { useQueryClient } from '@tanstack/react-query';
import { App as AntApp } from 'antd';
import { useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { updateMe } from '../api/endpoints/me';
import { toLocaleTag, toSupportedLocale, type SupportedLocale } from '../i18n/locale';
import { toMessage } from '../lib/apiErrors';
import { useSessionStore } from '../stores/useSessionStore';

/**
 * The interface language as a choice that belongs to the account, not to the browser (#78).
 *
 * Vietnamese is the default whatever the browser says; English is what someone gets only after
 * picking it. Once they have, the choice should follow them to their other devices — so a switch
 * made while signed in is saved on the account, and signing in applies whatever the account holds.
 */

/** The `/me` query key the profile feature reads. Spelled out because hooks/ cannot import it. */
const PROFILE_QUERY_KEY = ['me'] as const;

/**
 * Switches the interface language, and saves it on the account when someone is signed in.
 *
 * The interface changes at once either way. Saving is best-effort: if it fails the person still has
 * the language they asked for in this browser, and is told it did not reach their account.
 */
export function useChooseLanguage(): (locale: SupportedLocale) => void {
  const { t, i18n } = useTranslation();
  const { message } = AntApp.useApp();
  const queryClient = useQueryClient();

  return useCallback(
    (locale: SupportedLocale) => {
      void i18n.changeLanguage(locale);

      const { status, user, userUpdated } = useSessionStore.getState();
      if (status !== 'authenticated' || user === null || user.locale === toLocaleTag(locale)) {
        return;
      }
      updateMe({ locale: toLocaleTag(locale) }).then(
        (profile) => {
          queryClient.setQueryData(PROFILE_QUERY_KEY, profile);
          const current = useSessionStore.getState().user;
          if (current !== null) {
            userUpdated({ ...current, locale: profile.locale });
          }
        },
        (failure: unknown) => {
          void message.error(toMessage(failure, t));
        },
      );
    },
    [i18n, message, queryClient, t],
  );
}

/**
 * Applies the signed-in account's language whenever a session starts — a sign-in, or the bootstrap
 * of a stored session on page load.
 *
 * Only on the way *into* a session, not on every token refresh: a refresh carries the account as it
 * was, and re-applying it then could undo a switch whose save has not landed yet.
 */
export function useApplyAccountLocale(): void {
  const { i18n } = useTranslation();

  useEffect(
    () =>
      useSessionStore.subscribe((state, previous) => {
        if (
          state.status === 'authenticated' &&
          previous.status !== 'authenticated' &&
          state.user !== null
        ) {
          const locale = toSupportedLocale(state.user.locale);
          if (toSupportedLocale(i18n.language) !== locale) {
            void i18n.changeLanguage(locale);
          }
        }
      }),
    [i18n],
  );
}
