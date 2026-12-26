import { useRef } from 'react'
import {
  useDeletePhotoMutation, useGetMyPhotosQuery, useReorderPhotosMutation, useUploadPhotoMutation,
} from '../services/api'
import { parseError } from '../utils/errors'

export function PhotoManager({ minPhotos, maxPhotos }: { minPhotos: number; maxPhotos: number }) {
  const { data: photos = [] } = useGetMyPhotosQuery()
  const [upload, { isLoading: uploading, error: uploadError }] = useUploadPhotoMutation()
  const [remove, { error: removeError }] = useDeletePhotoMutation()
  const [reorder, { error: reorderError }] = useReorderPhotosMutation()
  const input = useRef<HTMLInputElement>(null)
  const { message } = parseError(uploadError ?? removeError ?? reorderError)

  async function onPick(files: FileList | null) {
    const file = files?.[0]
    if (file) await upload(file)
    if (input.current) input.current.value = ''
  }

  function makeMain(id: string) {
    reorder([id, ...photos.filter((p) => p.id !== id).map((p) => p.id)])
  }

  return (
    <section>
      <h3>Photos <span className="muted">({photos.length}/{maxPhotos})</span></h3>
      {photos.length < minPhotos && (
        <p className="hint">Add at least {minPhotos} photos so your profile is shown to others.</p>
      )}
      <div className="photos">
        {photos.map((p, i) => (
          <figure key={p.id}>
            <img src={p.image} alt={`Photo ${i + 1}`} />
            {i === 0 && <span className="badge">Main</span>}
            <figcaption>
              {i !== 0 && <button type="button" className="link" onClick={() => makeMain(p.id)}>Make main</button>}
              <button type="button" className="link danger" onClick={() => remove(p.id)}>Delete</button>
            </figcaption>
          </figure>
        ))}
        {photos.length < maxPhotos && (
          <button type="button" className="add-photo" disabled={uploading} onClick={() => input.current?.click()}>
            {uploading ? 'Uploading…' : '+ Add photo'}
          </button>
        )}
      </div>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => onPick(e.target.files)} />
      {message && <p className="banner error" role="alert">{message}</p>}
    </section>
  )
}
