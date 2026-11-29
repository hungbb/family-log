import type { FormInstance } from 'antd';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { ZodType } from 'zod';

import { keptServerErrors, retranslateSchemaErrors } from '../lib/apiErrors';

interface RetranslateOptions {
  /** How the form validates, when it does so through a Zod schema rather than its `rules`. */
  schema?: ZodType;
  /**
   * Whether the form is on screen. Pass false while its `<Form>` is not rendered: a dialog not yet
   * opened, or a page showing its success state instead. Asking an unconnected `useForm`
   * instance for its errors makes rc-field-form warn that it "is not connected to any Form
   * element". Defaults to true.
   */
  enabled?: boolean;
}

/**
 * Keeps a form's validation messages in the interface language when it changes (#74).
 *
 * A message is translated when it is put on a field, so it does not follow a later language switch
 * on its own. After the switch has re-rendered the form, this re-checks only the fields that are
 * showing a message:
 *
 * - with a `schema`, through {@link retranslateSchemaErrors}, which is how the auth forms validate;
 * - without one, through the form's own `rules`, which hold `t(...)` and so have just been rebuilt
 *   in the new language.
 *
 * Fields with no message stay quiet. Switching language must not surface errors the person has not
 * yet triggered. A message the rules no longer produce is the server's (`applyApiError` put it
 * there), so it is put back as it was rather than cleared: it has no key to re-translate, but losing
 * it would make a rejected value look accepted.
 */
export function useRetranslateFormErrors(
  form: FormInstance,
  { schema, enabled = true }: RetranslateOptions = {},
): void {
  const { t, i18n } = useTranslation();
  const language = i18n.language;
  const previous = useRef(language);

  useEffect(() => {
    if (previous.current === language) {
      return;
    }
    previous.current = language;
    if (!enabled) {
      return;
    }

    const before = form.getFieldsError().filter((field) => field.errors.length > 0);
    if (before.length === 0) {
      return;
    }
    const showing = before.map((field) => field.name);

    if (schema === undefined) {
      const restore = () => {
        const kept = keptServerErrors(before, form.getFieldsError(showing));
        if (kept.length > 0) form.setFields(kept);
      };
      // Rejects when the fields are still invalid, which is the expected outcome here: the form has
      // already re-placed the messages, in the new language, by then.
      form.validateFields(showing).then(restore, restore);
    } else {
      retranslateSchemaErrors(
        schema,
        form.getFieldsValue(),
        showing.map((name) => String(name[0])),
        form,
        t,
      );
    }
  }, [enabled, form, language, schema, t]);
}
