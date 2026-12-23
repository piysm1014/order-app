import { useState } from 'react'
import { formatPrice } from '../utils/format'

function MenuCard({ menu, onAdd }) {
  const [selectedOptionIds, setSelectedOptionIds] = useState([])
  const [imageFailed, setImageFailed] = useState(false)
  const isSoldOut = menu.stock === 0

  const toggleOption = (optionId) => {
    setSelectedOptionIds((prev) =>
      prev.includes(optionId) ? prev.filter((id) => id !== optionId) : [...prev, optionId],
    )
  }

  const handleAdd = () => {
    const options = menu.options.filter((option) => selectedOptionIds.includes(option.id))
    onAdd(menu, options)
    setSelectedOptionIds([])
  }

  return (
    <article className={`menu-card ${isSoldOut ? 'is-soldout' : ''}`}>
      <div className="menu-card__image">
        {menu.image && !imageFailed ? (
          <img src={menu.image} alt={menu.name} onError={() => setImageFailed(true)} />
        ) : (
          <span aria-hidden="true">☕</span>
        )}
        {isSoldOut && <span className="menu-card__soldout">품절</span>}
      </div>
      <div className="menu-card__body">
        <h3 className="menu-card__name">{menu.name}</h3>
        <p className="menu-card__price">{formatPrice(menu.price)}</p>
        <p className="menu-card__description">{menu.description}</p>
        <ul className="menu-card__options">
          {menu.options.map((option) => (
            <li key={option.id}>
              <label>
                <input
                  type="checkbox"
                  checked={selectedOptionIds.includes(option.id)}
                  onChange={() => toggleOption(option.id)}
                  disabled={isSoldOut}
                />
                {option.name} (+{formatPrice(option.price)})
              </label>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="button button--outline"
          onClick={handleAdd}
          disabled={isSoldOut}
        >
          {isSoldOut ? '품절' : '담기'}
        </button>
      </div>
    </article>
  )
}

export default MenuCard
