import { memberPhoto } from '../shared/form-rules.js'

export function sendMemberPhoto(res, data) {
  if (!memberPhoto.types.includes(data?.photo_type) || !data?.photo_data?.startsWith('\\x')) {
    return res.status(404).end()
  }
  return res.type(data.photo_type).send(Buffer.from(data.photo_data.slice(2), 'hex'))
}
