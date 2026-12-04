import enAccount from '../locales/en/account.json' with { type: 'json' };
import enAuth from '../locales/en/auth.json' with { type: 'json' };
import enCommon from '../locales/en/common.json' with { type: 'json' };
import enErrors from '../locales/en/errors.json' with { type: 'json' };
import enGlucose from '../locales/en/glucose.json' with { type: 'json' };
import enLanding from '../locales/en/landing.json' with { type: 'json' };
import enNavigation from '../locales/en/navigation.json' with { type: 'json' };
import enShell from '../locales/en/shell.json' with { type: 'json' };
import enStatus from '../locales/en/status.json' with { type: 'json' };
import enValidation from '../locales/en/validation.json' with { type: 'json' };
import elAccount from '../locales/el/account.json' with { type: 'json' };
import elAuth from '../locales/el/auth.json' with { type: 'json' };
import elCommon from '../locales/el/common.json' with { type: 'json' };
import elErrors from '../locales/el/errors.json' with { type: 'json' };
import elGlucose from '../locales/el/glucose.json' with { type: 'json' };
import elLanding from '../locales/el/landing.json' with { type: 'json' };
import elNavigation from '../locales/el/navigation.json' with { type: 'json' };
import elShell from '../locales/el/shell.json' with { type: 'json' };
import elStatus from '../locales/el/status.json' with { type: 'json' };
import elValidation from '../locales/el/validation.json' with { type: 'json' };

/** Translation resources, organized by feature namespace. English is the reference language. */
export const resources = {
  en: {
    account: enAccount,
    auth: enAuth,
    common: enCommon,
    errors: enErrors,
    glucose: enGlucose,
    landing: enLanding,
    navigation: enNavigation,
    shell: enShell,
    status: enStatus,
    validation: enValidation,
  },
  el: {
    account: elAccount,
    auth: elAuth,
    common: elCommon,
    errors: elErrors,
    glucose: elGlucose,
    landing: elLanding,
    navigation: elNavigation,
    shell: elShell,
    status: elStatus,
    validation: elValidation,
  },
} as const;

export type Namespace = keyof (typeof resources)['en'];
export const namespaces = Object.keys(resources.en) as Namespace[];
export const defaultNamespace: Namespace = 'common';
