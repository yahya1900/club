import { Router } from 'express'
import { sendMemberPhoto } from './member-photo.js'
import { logServiceError, uuid } from './security.js'

const unavailable = 'L’équipe est temporairement indisponible.'

export function createTeamRouter(supabase) {
  const router = Router()

  function publishedMembers(columns) {
    return supabase.from('bde_members').select(columns).eq('status', 'accepted').eq('is_public', true)
  }

  router.get('/', async (req, res) => {
    if (!supabase) return res.status(503).json({ message: unavailable })

    const { data, error } = await publishedMembers('id,name,committee,bde_role,description,photo_type')
      .order('name').order('id').abortSignal(AbortSignal.timeout(12_000))
    if (error) {
      logServiceError('load public team', error)
      return res.status(503).json({ message: unavailable })
    }
    return res.json({
      members: data.map(({ id, name, committee, bde_role, description, photo_type }) => ({
        id, name, committee, role: bde_role, description, photo: photo_type ? `/api/team/${id}/photo` : null,
      })),
    })
  })

  router.get('/:id/photo', async (req, res) => {
    const { id } = req.params
    if (!uuid.test(id)) return res.status(404).end()
    if (!supabase) return res.status(503).end()

    const { data, error } = await publishedMembers('photo_type,photo_data')
      .eq('id', id).maybeSingle().abortSignal(AbortSignal.timeout(12_000))
    if (error) {
      logServiceError('load public team photo', error)
      return res.status(503).end()
    }
    return sendMemberPhoto(res, data)
  })

  return router
}
