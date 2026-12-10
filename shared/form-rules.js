import { committees, wholeBde } from './committees.js'

const email = { type: 'email', max: 254, required: 'Veuillez saisir une adresse e-mail valide.' }

export const adminPassword = { min: 8, maxBytes: 72 }
export const memberPhoto = { maxBytes: 2 * 1024 * 1024, types: ['image/jpeg', 'image/png', 'image/webp'] }

export const rules = {
  adminAccount: { email },
  contact: {
    name: { max: 120, required: 'Veuillez saisir votre nom.' },
    email,
    subject: { max: 200, required: 'Veuillez indiquer l’objet de votre message.' },
    message: { max: 5000, required: 'Veuillez écrire votre message.' },
  },
  partnership: {
    organization: { max: 160, required: 'Veuillez indiquer le nom de votre organisation.' },
    name: { max: 120, required: 'Veuillez indiquer votre nom.' },
    email,
    committee: { options: [wholeBde, ...committees.map(({ name }) => name)], required: 'Veuillez choisir un comité dans la liste.' },
    proposal: { max: 5000, required: 'Veuillez décrire votre proposition.' },
  },
  member: {
    name: { max: 120, required: 'Veuillez saisir le nom du membre.' },
    email,
    committee: { options: [wholeBde, ...committees.map(({ name }) => name)], required: 'Veuillez choisir un comité.' },
    status: { options: ['pending', 'accepted'], required: 'Veuillez choisir un statut.' },
    description: { max: 1000, optional: true, required: 'Veuillez saisir une description valide.' },
  },
}

export function validateSubmission(type, payload) {
  const data = {}
  const errors = {}

  for (const [key, rule] of Object.entries(rules[type])) {
    const raw = payload?.[key]
    const value = typeof raw === 'string' ? raw.trim() : ''
    if (rule.optional && (raw == null || (typeof raw === 'string' && !value))) continue
    if (!value || (rule.options && !rule.options.includes(value))) {
      errors[key] = rule.required
    } else if (rule.max && value.length > rule.max) {
      errors[key] = `Veuillez saisir ${rule.max} caractères au maximum.`
    } else if (rule.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      errors[key] = rule.required
    } else {
      data[key] = value
    }
  }

  return { data, errors }
}
