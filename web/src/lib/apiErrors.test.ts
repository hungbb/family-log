import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { recordingForm } from '@/test/recordingForm.ts';
import { translator } from '@/test/translator.ts';

import { keptServerErrors, retranslateSchemaErrors, validateWithSchema } from './apiErrors';

const t = translator('vi');

/** A schema shaped like the application's: every rule produces an i18n key. */
const keyed = z.object({
  email: z
    .string({ error: 'auth.validation.emailRequired' })
    .min(1, { message: 'auth.validation.emailRequired' }),
  password: z
    .string({ error: 'auth.validation.passwordRequired' })
    .min(8, { message: 'auth.validation.passwordTooShort' }),
});

describe('validateWithSchema', () => {
  it('translates each key and puts it on the field it belongs to', () => {
    const { form, placed } = recordingForm();

    const parsed = validateWithSchema(keyed, {}, form, t);

    expect(parsed).toBeNull();
    expect(placed).toEqual({
      email: ['Hãy nhập email.'],
      password: ['Hãy nhập mật khẩu.'],
    });
  });

  it('fills the bound of a length rule from the schema', () => {
    const { form, placed } = recordingForm();

    validateWithSchema(keyed, { email: 'be@giaky.test', password: 'ngắn' }, form, t);

    expect(placed).toEqual({ password: ['Mật khẩu phải có ít nhất 8 ký tự.'] });
  });

  it("falls back to a translated sentence when a rule has no key, never to Zod's own text", () => {
    const { form, placed } = recordingForm();
    const unkeyed = z.object({ code: z.string() });

    validateWithSchema(unkeyed, {}, form, t);

    expect(placed).toEqual({ code: [t('errors.validationFailed')] });
  });

  it('returns the parsed values and touches nothing when the form is valid', () => {
    const { form, placed } = recordingForm();

    const parsed = validateWithSchema(
      keyed,
      { email: 'be@giaky.test', password: 'mật-khẩu-đủ-dài' },
      form,
      t,
    );

    expect(parsed).toEqual({ email: 'be@giaky.test', password: 'mật-khẩu-đủ-dài' });
    expect(placed).toEqual({});
  });
});

describe('retranslateSchemaErrors', () => {
  const en = translator('en');

  it('re-places the messages of fields already in error, in the new language', () => {
    const { form, placed } = recordingForm();

    retranslateSchemaErrors(keyed, {}, ['email', 'password'], form, en);

    expect(placed).toEqual({
      email: [en('auth.validation.emailRequired')],
      password: [en('auth.validation.passwordRequired')],
    });
    expect(placed['email']).not.toEqual([t('auth.validation.emailRequired')]);
  });

  it('does not surface an error on a field the person has not been told about', () => {
    const { form, placed } = recordingForm();

    retranslateSchemaErrors(keyed, {}, ['email'], form, en);

    expect(Object.keys(placed)).toEqual(['email']);
  });

  it('leaves a field alone once the schema accepts it, so a server message is not wiped', () => {
    const { form, placed } = recordingForm();

    retranslateSchemaErrors(
      keyed,
      { email: 'be@giaky.test', password: 'mật-khẩu-đủ-dài' },
      ['email'],
      form,
      en,
    );

    expect(placed).toEqual({});
  });
});

describe('keptServerErrors', () => {
  it('puts back a message the rules no longer produce, which is the server one', () => {
    const before = [{ name: ['name'], errors: ['Name is already taken'] }];
    const after = [{ name: ['name'], errors: [] }];

    expect(keptServerErrors(before, after)).toEqual(before);
  });

  it('keeps the rules’ re-translated message where the field still fails', () => {
    const before = [{ name: ['name'], errors: ['Nhập tên dòng họ.'] }];
    const after = [{ name: ['name'], errors: ['Enter the clan name.'] }];

    expect(keptServerErrors(before, after)).toEqual([]);
  });

  it('matches fields by their whole name path', () => {
    const before = [
      { name: ['a', 0], errors: ['server'] },
      { name: ['a', 1], errors: ['server'] },
    ];
    const after = [
      { name: ['a', 0], errors: ['still failing'] },
      { name: ['a', 1], errors: [] },
    ];

    expect(keptServerErrors(before, after)).toEqual([{ name: ['a', 1], errors: ['server'] }]);
  });
});
