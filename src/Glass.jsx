import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ChevronDown } from 'lucide-react'
import { Link } from 'react-router-dom'

function glassClass(variant, className) {
  return ['glass', `glass--${variant}`, className].filter(Boolean).join(' ')
}

export function GlassButton({ variant = 'soft', className, type = 'button', ...props }) {
  return <button type={type} className={glassClass(variant, className)} {...props} />
}

export function GlassLink({ variant = 'soft', className, href, as: Component = Link, ...props }) {
  const controlClass = glassClass(variant, className)
  return href ? <a href={href} className={controlClass} {...props} /> : <Component className={controlClass} {...props} />
}

export function GlassIcon({ icon: Icon, className }) {
  return <span className={['glass-icon', className].filter(Boolean).join(' ')} aria-hidden="true"><Icon /></span>
}

export function GlassIconButton({ icon: Icon, label, ...props }) {
  return <GlassButton {...props} className="glass-icon-button" aria-label={label}><Icon aria-hidden="true" /></GlassButton>
}

export function GlassSelect({ className, ...props }) {
  return (
    <span className="glass-select">
      <select className={glassClass('soft', className)} {...props} />
      <ChevronDown aria-hidden="true" />
    </span>
  )
}

export function Arrow({ back = false, direction }) {
  const Icon = direction === 'down' ? ArrowDown : direction === 'up' ? ArrowUp : back ? ArrowLeft : ArrowRight
  return <Icon className={direction ? undefined : 'arrow'} aria-hidden="true" />
}
