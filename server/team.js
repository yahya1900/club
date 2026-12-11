import { Router } from 'express'
import { sendMemberPhoto } from './member-photo.js'
import { logServiceError } from './security.js'

// The public gallery includes only the member records selected for the site.
const publicMemberIds = ['fc739d24-abb7-4d37-bec2-fa9f547ea72d']
const unavailable = 'L’équipe est temporairement indisponible.'

export function createTeamRouter(supabase, memberIds = publicMemberIds) {
  const router = Router()

  router.get('/', async (req, res) => {
    if (!memberIds.length) return res.json({ members: [] })
    if (!supabase) return res.status(503).json({ message: unavailable })

    const { data, error } = await supabase.from('bde_members').select('id,name,committee,bde_role,photo_type')
      .in('id', memberIds).eq('status', 'accepted').order('name').order('id').abortSignal(AbortSignal.timeout(12_000))
    if (error) {
      logServiceError('load public team', error)
      return res.status(503).json({ message: unavailable })
    }

    const members = data.map(({ id, name, committee, bde_role, photo_type }) => ({
      id, name, role: bde_role || committee, photo: photo_type ? `/api/team/${id}/photo` : null,
    }))
    return res.json({ members })
  })

  router.get('/:id/photo', async (req, res) => {
    const { id } = req.params
    if (!memberIds.includes(id)) return res.status(404).end()
    if (!supabase) return res.status(503).end()

    const { data, error } = await supabase.from('bde_members').select('photo_type,photo_data')
      .eq('id', id).eq('status', 'accepted').maybeSingle().abortSignal(AbortSignal.timeout(12_000))
    if (error) {
      logServiceError('load public team photo', error)
      return res.status(503).end()
    }
    return sendMemberPhoto(res, data)
  })

  return router
}
