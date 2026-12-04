/** Homepage sections linked from the public navigation and footer. */
export const navSections = [
  { section: 'product', labelKey: 'nav.product' },
  { section: 'features', labelKey: 'nav.features' },
  { section: 'about', labelKey: 'nav.about' },
] as const;

export interface PublicAction {
  to: string;
  label: string;
  primary?: boolean;
}
