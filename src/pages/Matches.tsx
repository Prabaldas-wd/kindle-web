import { Link } from 'react-router-dom'
import { Avatar } from '../components/Avatar'
import { useGetMatchesQuery } from '../services/api'
import { parseError } from '../utils/errors'

export default function Matches() {
  const { data: matches, error, isLoading } = useGetMatchesQuery()

  if (isLoading) return <p>Loading…</p>
  if (error) return <p className="banner error">{parseError(error).message}</p>
  if (!matches?.length) {
    return (
      <div className="card center">
        <h2>No matches yet</h2>
        <p className="muted">When you and someone else both swipe right, you'll be able to chat here.</p>
        <Link to="/">Go swiping</Link>
      </div>
    )
  }

  return (
    <div>
      <h2>Matches</h2>
      <ul className="matches">
        {matches.map((m) => (
          <li key={m.id}>
            <Link to={`/matches/${m.id}`} className={m.unread_count ? 'unread' : ''}>
              <Avatar src={m.other.photo} name={m.other.first_name} />
              <div className="grow">
                <strong>{m.other.first_name}{m.other.age != null && `, ${m.other.age}`}</strong>
                <p className="preview">{m.last_message ? m.last_message.body : 'You matched! Say hi 👋'}</p>
              </div>
              {m.unread_count > 0 && <span className="count">{m.unread_count}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
