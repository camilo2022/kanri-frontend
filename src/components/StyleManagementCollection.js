import { components } from 'react-select'

export const thStyle = {
  backgroundColor: 'var(--kanri-gray-50)',
  color: 'var(--kanri-gray-700)',
  fontSize: '.78rem',
  fontWeight: 700,
  padding: '14px 12px',
  borderBottom: '1px solid var(--kanri-gray-200)',
  borderRight: '1px solid var(--kanri-gray-200)',
  verticalAlign: 'middle',
}

export const thStyleSpc = {
  backgroundColor: 'var(--kanri-gray-50)',
  color: 'var(--kanri-gray-700)',
  fontSize: '.78rem',
  fontWeight: 700,
  padding: '14px 12px',
  borderBottom: '1px solid var(--kanri-gray-200)',
  verticalAlign: 'middle',
}

export const thStyleSpcf = {
  backgroundColor: 'var(--kanri-gray-50)',
  color: 'var(--kanri-gray-700)',
  fontSize: '.78rem',
  fontWeight: 700,
  padding: '14px 12px',
  borderRight: '1px solid var(--kanri-gray-200)',
  verticalAlign: 'middle',
}

export const thStyleSpecific = {
  backgroundColor: 'var(--kanri-gray-50)',
  color: 'var(--kanri-gray-700)',
  fontSize: '.78rem',
  fontWeight: 700,
  padding: '14px 12px',
  borderTop: '1px solid var(--kanri-gray-200)',
  borderRight: '1px solid var(--kanri-gray-200)',
  verticalAlign: 'middle',
}

export const thStyleGroup = {
  backgroundColor: 'var(--kanri-gray-50)',
  color: 'var(--kanri-gray-700)',
  fontSize: '.78rem',
  fontWeight: 700,
  padding: '5px 8px',
  borderBottom: '1px solid var(--kanri-gray-200)',
  borderRight: '1px solid var(--kanri-gray-200)',
  verticalAlign: 'middle',
}

export const tdStyle = {
  padding: '12px',
  fontSize: '.82rem',
  color: 'var(--kanri-gray-900)',
  borderBottom: '1px solid var(--kanri-gray-100)',
  borderRight: '1px solid var(--kanri-gray-100)',
  verticalAlign: 'middle',
}

export const tableSelectStyles = {
  control: (provided, state) => ({
    ...provided,
    color: 'var(--kanri-gray-900)',
    minHeight: '32px',
    height: '32px',
    width: '137px',
    backgroundColor: 'transparent',
    border: state.isFocused ? '1px solid var(--kanri-gray-300)' : '1px solid transparent',
    boxShadow: 'none',
    borderRadius: '6px',
    transition: 'all .18s ease',
    cursor: 'pointer',
    '&:hover': {
      backgroundColor: 'var(--kanri-gray-50)',
      border: '1px solid var(--kanri-gray-200)',
    },
  }),
  valueContainer: (provided) => ({
    ...provided,
    height: '32px',
    padding: '0 8px',
  }),
  input: (provided) => ({
    ...provided,
    margin: 0,
    padding: 0,
    fontSize: '.82rem',
    color: 'var(--kanri-gray-700)',
    fontFamily: 'Inter, sans-serif',
    maxWidth: '100%',
    gridTemplateColumns: '0 minmax(0, 1fr)',
  }),
  singleValue: (provided) => ({
    ...provided,
    fontSize: '.82rem',
    fontWeight: 500,
    color: 'var(--kanri-gray-700)',
    fontFamily: 'Inter, sans-serif',
  }),
  placeholder: (provided) => ({
    ...provided,
    fontSize: '.82rem',
    color: 'var(--kanri-gray-400)',
  }),
  indicatorsContainer: (provided) => ({
    ...provided,
    height: '32px',
    opacity: 0,
    transition: 'opacity .18s ease',
  }),
  dropdownIndicator: (provided) => ({
    ...provided,
    padding: '0 6px',
    color: 'var(--kanri-gray-500)',
  }),
  indicatorSeparator: () => ({
    display: 'none',
  }),
  menu: (provided) => ({
    ...provided,
    backgroundColor: 'var(--kanri-surface)',
    borderRadius: '10px',
    overflow: 'hidden',
    border: '1px solid var(--kanri-gray-200)',
    boxShadow: '0 10px 25px rgba(15,23,42,.08)',
    zIndex: 20,
  }),
  menuList: (provided) => ({
    ...provided,
    padding: '4px',
  }),
  option: (provided, state) => ({
    ...provided,
    backgroundColor: state.isSelected
      ? 'var(--kanri-info-soft)'
      : state.isFocused
        ? 'var(--kanri-gray-50)'
        : 'var(--kanri-surface)',
    color: state.isSelected ? 'var(--kanri-navy-text)' : 'var(--kanri-gray-700)',
    fontSize: '.82rem',
    fontWeight: state.isSelected ? 600 : 500,
    borderRadius: '8px',
    cursor: 'pointer',
  }),
}

export const tableSelectStylesCorrect = {
  control: (provided, state) => ({
    ...provided,
    color: 'var(--kanri-gray-900)',
    minHeight: '32px',
    height: '32px',
    with: '80px',
    backgroundColor: 'transparent',
    border: state.isFocused ? '1px solid var(--kanri-gray-300)' : '1px solid transparent',
    boxShadow: 'none',
    borderRadius: '6px',
    transition: 'all .18s ease',
    cursor: 'pointer',
    '&:hover': {
      backgroundColor: 'var(--kanri-gray-50)',
      border: '1px solid var(--kanri-gray-200)',
    },
  }),
  valueContainer: (provided) => ({
    ...provided,
    height: '32px',
    padding: '0 8px',
  }),
  input: (provided) => ({
    ...provided,
    margin: 0,
    padding: 0,
    fontSize: '.82rem',
    color: 'var(--kanri-gray-700)',
    fontFamily: 'Inter, sans-serif',
    maxWidth: '100%',
    gridTemplateColumns: '0 minmax(0, 1fr)',
  }),
  singleValue: (provided) => ({
    ...provided,
    fontSize: '.82rem',
    fontWeight: 500,
    color: 'var(--kanri-gray-700)',
    fontFamily: 'Inter, sans-serif',
  }),
  placeholder: (provided) => ({
    ...provided,
    fontSize: '.82rem',
    color: 'var(--kanri-gray-400)',
  }),
  indicatorsContainer: () => ({
    display: 'none',
  }),
  indicatorSeparator: () => ({
    display: 'none',
  }),
  menu: (provided) => ({
    ...provided,
    backgroundColor: 'var(--kanri-surface)',
    borderRadius: '10px',
    overflow: 'hidden',
    border: '1px solid var(--kanri-gray-200)',
    boxShadow: '0 10px 25px rgba(15,23,42,.08)',
    zIndex: 20,
  }),
  menuList: (provided) => ({
    ...provided,
    padding: '4px',
  }),
  option: (provided, state) => ({
    ...provided,
    backgroundColor: state.isSelected
      ? 'var(--kanri-info-soft)'
      : state.isFocused
        ? 'var(--kanri-gray-50)'
        : 'var(--kanri-surface)',
    color: state.isSelected ? 'var(--kanri-navy-text)' : 'var(--kanri-gray-700)',
    fontSize: '.82rem',
    fontWeight: state.isSelected ? 600 : 500,
    borderRadius: '8px',
    cursor: 'pointer',
  }),
}

export const selectStyles = {
  control: (provided, state) => ({
    ...provided,
    color: 'var(--kanri-gray-900)',
    minHeight: '38px',
    height: '38px',
    borderRadius: '10px',
    background: 'var(--kanri-surface)',
    border: state.isFocused
      ? '1px solid var(--kanri-navy-text)'
      : '1px solid var(--kanri-gray-200)',
    boxShadow: state.isFocused ? '0 0 0 3px rgba(36, 36, 127, 0.12)' : 'none',
    transition: 'all 0.2s ease',
    '&:hover': {
      borderColor: 'var(--kanri-navy-text)',
    },
  }),
  valueContainer: (provided) => ({
    ...provided,
    padding: '0 12px',
    height: '36px',
    flexWrap: 'nowrap',
    alignItems: 'center',
  }),
  input: (provided) => ({
    ...provided,
    color: 'var(--kanri-gray-900)',
    margin: '0px',
    fontFamily: 'Montserrat, sans-serif',
    maxWidth: '100%',
    gridTemplateColumns: '0 minmax(0, 1fr)',
  }),
  indicatorsContainer: (provided) => ({
    ...provided,
    height: '36px',
  }),
  dropdownIndicator: (provided, state) => ({
    ...provided,
    color: state.isFocused ? 'var(--kanri-navy-text)' : 'var(--kanri-gray-400)',
    padding: '0 8px',
    '&:hover': {
      color: 'var(--kanri-navy-text)',
    },
  }),
  indicatorSeparator: () => ({
    display: 'none',
  }),
  placeholder: (provided) => ({
    ...provided,
    color: 'var(--kanri-gray-400)',
    fontSize: '0.9rem',
    fontWeight: '500',
    fontFamily: 'Montserrat, sans-serif',
  }),
  singleValue: (provided) => ({
    ...provided,
    fontSize: '0.92rem',
    fontWeight: '600',
    color: 'var(--kanri-gray-900)',
    fontFamily: 'Montserrat, sans-serif',
  }),
  menu: (provided) => ({
    ...provided,
    borderRadius: '12px',
    overflow: 'hidden',
    marginTop: '8px',
    border: '1px solid var(--kanri-gray-100)',
    boxShadow: '0 12px 30px rgba(15, 23, 42, 0.08)',
    backgroundColor: 'var(--kanri-surface)',
  }),
  menuList: (provided) => ({
    ...provided,
    padding: '6px',
  }),
  option: (provided, state) => ({
    ...provided,
    background: state.isSelected
      ? 'var(--kanri-navy)'
      : state.isFocused
        ? 'var(--kanri-info-soft)'
        : 'transparent',
    color: state.isSelected ? '#fff' : 'var(--kanri-gray-600)',
    padding: '10px 14px',
    fontSize: '0.9rem',
    fontWeight: state.isSelected ? '600' : '500',
    borderRadius: '8px',
    cursor: 'pointer',
    fontFamily: 'Montserrat, sans-serif',
    transition: 'all 0.15s ease',
    '&:active': {
      background: 'var(--kanri-navy)',
    },
  }),
}

export const statusStyles = {
  Pendiente: {
    backgroundColor: 'var(--kanri-warning-soft)',
    borderLeft: '3px solid #D97706',
  },
  'En revision': {
    backgroundColor: 'var(--kanri-info-soft)',
    borderLeft: '3px solid #2563EB',
  },
  Aprobado: {
    backgroundColor: 'var(--kanri-success-soft)',
    borderLeft: '3px solid #16A34A',
  },
  Cancelado: {
    backgroundColor: 'var(--kanri-danger-soft)',
    borderLeft: '3px solid #DC2626',
  },
}

export const processStatusStyles = {
  Pendiente: {
    backgroundColor: 'var(--kanri-warning-soft)',
    borderLeft: '3px solid #D97706',
  },
  'En revision': {
    backgroundColor: 'var(--kanri-info-soft)',
    borderLeft: '3px solid #2563EB',
  },
  Aprobado: {
    backgroundColor: 'var(--kanri-success-soft)',
    borderLeft: '3px solid #16A34A',
  },
}

export const optionsProcess = [
  { label: 'PENDIENTE', value: 'Pendiente' },
  { label: 'EN REVISIÓN', value: 'En revision' },
]

export const optionsStatus = [
  { label: 'PENDIENTE', value: 'Pendiente', data: 'Pendiente' },
  { label: 'EN REVISIÓN', value: 'En revision', data: 'En revision' },
  { label: 'APROBADO', value: 'Aprobado', data: 'Aprobado' },
  { label: 'CANCELADO', value: 'Cancelado', data: 'Cancelado' },
]

export const getProcessClass = (status) => {
  switch (status) {
    case 'Aprobado':
      return 'process-approved'

    case 'En revision':
      return 'process-rejected'

    default:
      return 'process-pending'
  }
}

export const getStatusBadgeClass = (status) => {
  switch (status) {
    case 'Aprobado':
      return 'badge-status-approved-aux'

    case 'Cancelado':
      return 'badge-status-cancelled-aux'

    case 'En revision':
      return 'badge-status-review-aux'

    default:
      return 'badge-status-pending-aux'
  }
}

export const getStatusClass = (status) => {
  switch (status) {
    case 'Aprobado':
      return 'status-approved'

    case 'Cancelado':
      return 'status-rechazed'

    case 'En revision':
      return 'status-rejected'

    default:
      return 'status-pending'
  }
}

export const checkSelectComponents = {
  Option: ({ children, isSelected, isFocused, innerProps }) => (
    <div {...innerProps} className={`check-select-option${isFocused ? ' is-focused' : ''}`}>
      <span className={`check-select-box${isSelected ? ' is-checked' : ''}`}>
        {isSelected && '✓'}
      </span>
      <span>{children}</span>
    </div>
  ),
  MultiValue: ({ children, index, getValue }) => (
    <span className="check-select-value">
      {children}
      {index < getValue().length - 1 ? ', ' : ''}
    </span>
  ),
  MultiValueContainer: ({ children }) => children,
  MultiValueRemove: () => null,
  ValueContainer: ({ children, ...props }) =>
    props.hasValue ? (
      <components.ValueContainer {...props}>
        <span className="check-select-values">{children[0]}</span>
        {children.slice(1)}
      </components.ValueContainer>
    ) : (
      <components.ValueContainer {...props}>{children}</components.ValueContainer>
    ),
}

export const getSelectStyles = ({ isInvalid = false, isValid = false, isMulti = false } = {}) => ({
  control: (base, state) => ({
    ...base,
    backgroundColor: 'var(--kanri-surface)',
    borderColor: isInvalid
      ? 'var(--kanri-danger)'
      : isValid
        ? 'var(--kanri-success)'
        : state.isFocused
          ? 'var(--kanri-blue)'
          : 'var(--kanri-field-border)',
    boxShadow: state.isFocused ? '0 0 0 0.2rem rgba(13, 110, 253, 0.25)' : 'none',
    borderRadius: '0.375rem',
    '&:hover': {
      borderColor: 'var(--kanri-blue)',
      boxShadow: '0 0 0 0.2rem rgba(13, 110, 253, 0.25)',
    },
    cursor: 'pointer',
    color: 'var(--kanri-gray-900)',
    ...(isMulti && { minHeight: '38px', maxHeight: '38px', overflow: 'hidden' }),
  }),

  valueContainer: (base) => ({
    ...base,
    ...(isMulti && { flexWrap: 'nowrap', overflowX: 'auto' }),
  }),

  multiValue: (base) => ({
    ...base,
    minWidth: 'max-content',
  }),

  multiValueLabel: (base) => ({
    ...base,
    whiteSpace: 'nowrap',
  }),

  indicatorsContainer: (base) => ({
    ...base,
    ...(isMulti && { height: '38px' }),
  }),

  placeholder: (base) => ({
    ...base,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  }),

  input: (base) => ({
    ...base,
    color: 'var(--kanri-gray-900)',
  }),

  singleValue: (base) => ({
    ...base,
    color: 'var(--kanri-gray-900)',
  }),

  menuPortal: (base) => ({
    ...base,
    zIndex: 9999,
    fontFamily: 'Montserrat, sans-serif',
  }),

  menu: (base) => ({
    ...base,
    backgroundColor: 'var(--kanri-surface)',
    zIndex: 9999,
    borderRadius: '0.375rem',
    overflow: 'hidden',
  }),

  menuList: (base) => ({
    ...base,
    padding: 0,
  }),

  option: (base, state) => ({
    ...base,
    backgroundColor: state.isFocused ? 'var(--kanri-gray-100)' : 'var(--kanri-surface)',
    color: state.isSelected ? 'var(--kanri-blue-dark)' : 'var(--kanri-gray-900)',
    fontWeight: state.isSelected ? 'bold' : 'normal',
    borderRadius: 0,
  }),
})

export const getPhonePrefixStyles = ({ isInvalid = false } = {}) => {
  const base = getSelectStyles()
  return {
    ...base,
    control: (styles) => ({
      ...styles,
      minHeight: '38px',
      backgroundColor: 'var(--cui-tertiary-bg)',
      borderColor: isInvalid ? 'var(--kanri-danger)' : 'var(--kanri-field-border)',
      borderRadius: '0.375rem 0 0 0.375rem',
      boxShadow: 'none',
      cursor: 'pointer',
      '&:hover': {
        borderColor: isInvalid ? 'var(--kanri-danger)' : 'var(--kanri-field-border)',
      },
    }),
    valueContainer: (styles) => ({
      ...styles,
      padding: '0 0.75rem',
      justifyContent: 'center',
    }),
    singleValue: (styles) => ({
      ...styles,
      margin: 0,
      color: 'var(--cui-body-color)',
    }),
    placeholder: (styles) => ({
      ...styles,
      margin: 0,
      color: 'var(--cui-body-color)',
    }),
    dropdownIndicator: () => ({ display: 'none' }),
    indicatorSeparator: () => ({ display: 'none' }),
    menu: (styles) => ({
      ...base.menu(styles),
      width: 'max-content',
      minWidth: '100%',
    }),
  }
}

export const getSelectStylesInsert = ({ isInvalid = false, isValid = false } = {}) => ({
  dropdownIndicator: (base, state) => ({
    ...base,
    display: !state.isFocused && 'none',
  }),
  indicatorSeparator: (state) => ({
    display: !state.isFocused && 'none',
  }),
  control: (base, state) => ({
    ...base,
    fontSize: '0.82rem ',
    border: 'none',
    borderRadius: '0.375rem',
    cursor: 'pointer',
    color: 'var(--kanri-gray-900)',
    borderColor: state.isFocused
      ? isInvalid
        ? 'var(--kanri-danger)'
        : isValid
          ? 'var(--kanri-success)'
          : 'var(--kanri-blue)'
      : 'transparent',
    boxShadow: state.isFocused
      ? isInvalid
        ? '0 0 0 0.2rem rgba(253, 21, 13, 0.25)'
        : isValid
          ? '0 0 0 0.2rem rgba(25, 135, 84, 0.25)'
          : '0 0 0 2px rgba(36, 36, 127, 0.1)'
      : 'none',

    backgroundColor: state.isFocused
      ? isInvalid
        ? '0 0 0 0.2rem rgba(253, 21, 13, 0.25)'
        : isValid
          ? '0 0 0 0.2rem rgba(25, 135, 84, 0.25)'
          : 'var(--kanri-gray-50)'
      : 'transparent',
    ...(state.isDisabled && { backgroundColor: 'transparent', opacity: 1 }),
  }),

  menuPortal: (base) => ({
    ...base,
    zIndex: 9999,
    fontFamily: 'Inter, sans-serif',
    fontSize: '0.82rem ',
  }),

  menu: (base) => ({
    ...base,
    backgroundColor: 'var(--kanri-surface)',
    zIndex: 9999,
    borderRadius: '0.375rem',
    overflow: 'hidden',
  }),

  menuList: (base) => ({
    ...base,
    padding: 0,
  }),

  option: (base, state) => ({
    ...base,
    backgroundColor: state.isFocused ? 'var(--kanri-gray-100)' : 'var(--kanri-surface)',
    color: state.isSelected ? 'var(--kanri-blue-dark)' : 'var(--kanri-gray-900)',
    fontWeight: state.isSelected ? 'bold' : 'normal',
    borderRadius: 0,
  }),

  singleValue: (base, state) => ({
    ...base,
    color: 'var(--kanri-gray-900)',
  }),
})

export const getSelectStylesInsertUniq = ({ isInvalid = false, isValid = false } = {}) => ({
  dropdownIndicator: (base, state) => ({
    ...base,
    padding: '0 6px',
    display: !state.isFocused && 'none',
  }),
  indicatorSeparator: (state) => ({
    display: !state.isFocused && 'none',
  }),
  control: (base, state) => ({
    ...base,
    fontSize: '0.82rem ',
    border: 'none',
    display: 'flex',
    minHeight: '30px',
    alignItems: 'center',
    borderRadius: '0.375rem',
    cursor: 'pointer',
    color: 'var(--kanri-gray-900)',
    borderColor: state.isFocused
      ? isInvalid
        ? 'var(--kanri-danger)'
        : isValid
          ? 'var(--kanri-success)'
          : 'var(--kanri-blue)'
      : 'transparent',
    boxShadow: state.isFocused
      ? isInvalid
        ? '0 0 0 0.2rem rgba(253, 21, 13, 0.25)'
        : isValid
          ? '0 0 0 0.2rem rgba(25, 135, 84, 0.25)'
          : '0 0 0 2px rgba(36, 36, 127, 0.1)'
      : 'none',

    backgroundColor: state.isFocused
      ? isInvalid
        ? '0 0 0 0.2rem rgba(253, 21, 13, 0.25)'
        : isValid
          ? '0 0 0 0.2rem rgba(25, 135, 84, 0.25)'
          : 'var(--kanri-gray-50)'
      : 'none',
  }),

  menuPortal: (base) => ({
    ...base,
    zIndex: 9999,
    fontFamily: 'Inter, sans-serif',
    fontSize: '0.82rem ',
  }),

  menu: (base) => ({
    ...base,
    backgroundColor: 'var(--kanri-surface)',
    zIndex: 9999,
    borderRadius: '0.375rem',
    overflow: 'hidden',
  }),

  menuList: (base) => ({
    ...base,
    padding: 0,
  }),

  option: (base, state) => ({
    ...base,
    backgroundColor: state.isFocused ? 'var(--kanri-gray-100)' : 'var(--kanri-surface)',
    color: state.isSelected ? 'var(--kanri-blue-dark)' : 'var(--kanri-gray-900)',
    fontWeight: state.isSelected ? 'bold' : 'normal',
    borderRadius: 0,
  }),

  singleValue: (base, state) => ({
    ...base,
    margin: 0,
    color: 'var(--kanri-gray-900)',
  }),

  valueContainer: (base) => ({
    ...base,
    padding: '0 8px',
  }),

  input: (base) => ({
    ...base,
    color: 'var(--kanri-gray-900)',
    margin: 0,
    padding: 0,
  }),
})

export const getSelectStylesInsertSpec = ({ isInvalid = false, isValid = false } = {}) => ({
  dropdownIndicator: (base, state) => ({
    ...base,
    display: !state.isFocused && 'none',
  }),
  indicatorSeparator: (state) => ({
    display: !state.isFocused && 'none',
  }),
  control: (base, state) => ({
    ...base,
    fontSize: '0.82rem ',
    border: 'none',
    borderRadius: '0.375rem',
    cursor: 'pointer',
    color: 'rgba(37, 42.92, 54.02, 0.681)',
    borderColor: state.isFocused
      ? isInvalid
        ? 'var(--kanri-danger)'
        : isValid
          ? 'var(--kanri-success)'
          : 'var(--kanri-blue)'
      : 'transparent',
    boxShadow: state.isFocused
      ? isInvalid
        ? '0 0 0 0.2rem rgba(253, 21, 13, 0.25)'
        : isValid
          ? '0 0 0 0.2rem rgba(25, 135, 84, 0.25)'
          : '0 0 0 2px rgba(36, 36, 127, 0.1)'
      : 'none',

    backgroundColor: state.isFocused
      ? isInvalid
        ? '0 0 0 0.2rem rgba(253, 21, 13, 0.25)'
        : isValid
          ? '0 0 0 0.2rem rgba(25, 135, 84, 0.25)'
          : 'var(--kanri-gray-50)'
      : 'none',
  }),

  menuPortal: (base) => ({
    ...base,
    zIndex: 9999,
    fontFamily: 'Inter, sans-serif',
    fontSize: '0.82rem ',
  }),

  menu: (base) => ({
    ...base,
    backgroundColor: 'var(--kanri-surface)',
    zIndex: 9999,
    borderRadius: '0.375rem',
    overflow: 'hidden',
  }),

  menuList: (base) => ({
    ...base,
    padding: 0,
  }),

  option: (base, state) => ({
    ...base,
    backgroundColor: state.isFocused ? 'var(--kanri-gray-100)' : 'var(--kanri-surface)',
    color: state.isSelected ? 'var(--kanri-blue-dark)' : 'var(--kanri-gray-900)',
    fontWeight: state.isSelected ? 'bold' : 'normal',
    borderRadius: 0,
  }),

  singleValue: (base, state) => ({
    ...base,
    color: 'rgba(37, 42.92, 54.02, 0.681)',
  }),
})
