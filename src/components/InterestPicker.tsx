import type { Interest } from '../types/api'

export function InterestPicker({
  all, selected, max, onChange,
}: {
  all: Interest[]
  selected: string[]
  max: number
  onChange: (names: string[]) => void
}) {
  function toggle(name: string) {
    if (selected.includes(name)) onChange(selected.filter((n) => n !== name))
    else if (selected.length < max) onChange([...selected, name])
  }
  return (
    <div>
      <div className="chips">
        {all.map((i) => {
          const on = selected.includes(i.name)
          return (
            <button
              type="button"
              key={i.id}
              className={`chip${on ? ' on' : ''}`}
              aria-pressed={on}
              disabled={!on && selected.length >= max}
              onClick={() => toggle(i.name)}
            >
              {i.emoji} {i.name}
            </button>
          )
        })}
      </div>
      <p className="hint">{selected.length}/{max} selected</p>
    </div>
  )
}
