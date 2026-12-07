import Swal from 'sweetalert2'
import DOMPurify from 'dompurify'

const FIELDS = ['title', 'html', 'footer']

const clean = (value) => (typeof value === 'string' ? DOMPurify.sanitize(value) : value)

const fire = Swal.fire

Swal.fire = function safeFire(...args) {
  if (args[0] && typeof args[0] === 'object' && !(args[0] instanceof Node)) {
    const options = { ...args[0] }
    FIELDS.forEach((field) => {
      if (typeof options[field] === 'string') options[field] = clean(options[field])
    })
    return fire.apply(this, [options, ...args.slice(1)])
  }

  return fire.apply(
    this,
    args.map((arg, index) => (index < 2 ? clean(arg) : arg)),
  )
}
