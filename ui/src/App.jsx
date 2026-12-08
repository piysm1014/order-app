import { useState } from 'react'
import './App.css'

const OPTIONS = [
  { id: 'shot', name: '샷 추가', price: 500 },
  { id: 'syrup', name: '시럽 추가', price: 0 },
]

const MENUS = [
  {
    id: 'americano-ice',
    name: '아메리카노(ICE)',
    price: 4000,
    description: '간단한 설명',
    image: '/menus/americano-ice.svg',
  },
  {
    id: 'americano-hot',
    name: '아메리카노(HOT)',
    price: 4000,
    description: '간단한 설명',
    image: '/menus/americano-hot.svg',
  },
  {
    id: 'latte',
    name: '카페라떼',
    price: 5000,
    description: '간단한 설명',
    image: '/menus/latte.svg',
  },
]

function formatPrice(value) {
  return `${value.toLocaleString('ko-KR')}원`
}

function optionKey(optionIds) {
  return [...optionIds].sort().join(',')
}

function itemLabel(item) {
  const optionText = item.options.map((option) => option.name).join(', ')
  const name = optionText ? `${item.name} (${optionText})` : item.name
  return `${name} x ${item.quantity}`
}

function App() {
  const [selectedOptions, setSelectedOptions] = useState(() =>
    Object.fromEntries(MENUS.map((menu) => [menu.id, []])),
  )
  const [cart, setCart] = useState([])

  function toggleOption(menuId, optionId) {
    setSelectedOptions((current) => {
      const selected = current[menuId]
      const next = selected.includes(optionId)
        ? selected.filter((id) => id !== optionId)
        : [...selected, optionId]
      return { ...current, [menuId]: next }
    })
  }

  function addToCart(menu) {
    const optionIds = selectedOptions[menu.id]
    const options = OPTIONS.filter((option) => optionIds.includes(option.id))
    const key = `${menu.id}:${optionKey(optionIds)}`
    const unitPrice =
      menu.price + options.reduce((sum, option) => sum + option.price, 0)

    setCart((current) => {
      const existing = current.find((item) => item.key === key)
      if (existing) {
        return current.map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + 1 } : item,
        )
      }
      return [
        ...current,
        {
          key,
          name: menu.name,
          options,
          quantity: 1,
          unitPrice,
        },
      ]
    })
  }

  function placeOrder() {
    if (cart.length === 0) return
    setCart([])
  }

  const total = cart.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  )

  return (
    <div className="app">
      <header className="header">
        <p className="brand">COZY</p>
        <nav className="nav" aria-label="화면 이동">
          <button type="button" className="nav-button is-active" aria-current="page">
            주문하기
          </button>
          <button type="button" className="nav-button">
            관리자
          </button>
        </nav>
      </header>

      <main>
        <section className="menu-list" aria-label="메뉴">
          {MENUS.map((menu) => (
            <article key={menu.id} className="menu-card">
              <img className="menu-image" src={menu.image} alt={menu.name} />
              <h2 className="menu-name">{menu.name}</h2>
              <p className="menu-price">{formatPrice(menu.price)}</p>
              <p className="menu-description">{menu.description}</p>
              <div className="menu-options">
                {OPTIONS.map((option) => (
                  <label key={option.id}>
                    <input
                      type="checkbox"
                      checked={selectedOptions[menu.id].includes(option.id)}
                      onChange={() => toggleOption(menu.id, option.id)}
                    />
                    {`${option.name} (+${option.price.toLocaleString('ko-KR')}원)`}
                  </label>
                ))}
              </div>
              <button
                type="button"
                className="action-button"
                onClick={() => addToCart(menu)}
              >
                담기
              </button>
            </article>
          ))}
        </section>

        <section className="cart" aria-label="장바구니">
          <h2>장바구니</h2>
          <div className="cart-body">
            <div className="cart-orders">
              <ul className="cart-items">
                {cart.map((item) => (
                  <li key={item.key}>
                    <span className="cart-item-name">{itemLabel(item)}</span>
                    <span className="cart-item-price">
                      {formatPrice(item.unitPrice * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="cart-summary">
              <p className="cart-total">
                <span>총 금액</span>
                <strong>{formatPrice(total)}</strong>
              </p>
              <button
                type="button"
                className="action-button"
                disabled={cart.length === 0}
                onClick={placeOrder}
              >
                주문하기
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

export default App
