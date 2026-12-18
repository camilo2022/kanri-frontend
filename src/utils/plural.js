export const plural = (total, singular, plural_form) =>
  Number(total) === 1 ? singular : plural_form
