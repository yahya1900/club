import { useEffect, useState } from 'react'

export const adminPaths = {
  dashboard: '/admin',
  directory: '/admin/membres',
  add: '/admin/membres/ajouter',
  pending: '/admin/membres/a-valider',
  accounts: '/admin/comptes',
}

export const memberEditPath = (id) => `${adminPaths.directory}/${id}/modifier`

export const requestError = 'Connexion au serveur impossible. Réessayez dans quelques instants.'

export async function adminRequest(path, { body, signal, method = 'POST' } = {}) {
  const response = await fetch(`/api/admin${path}`, {
    signal,
    ...(body && { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  })
  const data = await response.json().catch(() => null)
  if (!response.ok || !data) {
    throw Object.assign(new Error(data?.message ?? requestError), { status: response.status, fields: data?.errors })
  }
  return data
}

export function adminError(error) {
  return Object.values(error.fields ?? {})[0] ?? (error.status ? error.message : requestError)
}

export function useAdminQuery(path, onExpired) {
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    adminRequest(path, { signal: controller.signal }).then((data) => {
      if (!controller.signal.aborted) setResult({ path, version, data })
    }).catch((error) => {
      if (controller.signal.aborted) return
      if (error.status === 401) return onExpired()
      setResult({ path, version, error: adminError(error) })
    })
    return () => controller.abort()
  }, [path, version, onExpired])

  const current = result?.path === path && result.version === version ? result : null
  return { data: current?.data, error: current?.error, reload: () => setVersion((value) => value + 1) }
}
