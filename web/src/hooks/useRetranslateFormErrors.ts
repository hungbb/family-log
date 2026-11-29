import type { FormInstance } from 'antd';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { ZodType } from 'zod';

import { retranslateSchemaErrors } from '../lib/apiErrors';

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
 * yet triggered.
 */
export function useRetranslateFormErrors(form: FormInstance, schema?: ZodType): void {
  const { t, i18n } = useTranslation();
  const language = i18n.language;
  const previous = useRef(language);

  useEffect(() => {
    if (previous.current === language) {
      return;
    }
    previous.current = language;

    const showing = form
      .getFieldsError()
      .filter((field) => field.errors.length > 0)
      .map((field) => field.name);
    if (showing.length === 0) {
      return;
    }

    if (schema === undefined) {
      // Rejects when the fields are still invalid, which is the expected outcome here: the form has
      // already re-placed the messages, in the new language, by then.
      form.validateFields(showing).catch(() => undefined);
    } else {
      retranslateSchemaErrors(
        schema,
        form.getFieldsValue(),
        showing.map((name) => String(name[0])),
        form,
        t,
      );
    }
  }, [form, language, schema, t]);
}
