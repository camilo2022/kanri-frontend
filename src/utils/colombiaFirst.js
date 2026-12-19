export const colombiaFirst = (countries) => [
  ...countries.filter((country) => country.label === 'COLOMBIA'),
  ...countries.filter((country) => country.label !== 'COLOMBIA'),
]
