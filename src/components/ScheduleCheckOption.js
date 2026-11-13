const ScheduleCheckOption = ({
  children,
  isSelected,
  isDisabled,
  innerProps,
  innerRef,
  selectProps,
}) => (
  <div
    ref={innerRef}
    {...innerProps}
    className={`schedule-check-option text-kanri-body fs-sm ${isDisabled ? 'schedule-check-option-disabled' : ''}`}
    title={
      isDisabled
        ? (selectProps?.disabledTitle ??
          'No se puede retirar: ya se empezó a trabajar o no tienes permiso')
        : undefined
    }
  >
    <span className={`schedule-check ${isSelected ? 'schedule-check-on' : ''}`}>
      {isSelected && '✓'}
    </span>
    <span>{children}</span>
  </div>
)

export default ScheduleCheckOption
