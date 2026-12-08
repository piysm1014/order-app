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

const ORDER_STATUS = {
  received: '주문 접수',
  making: '제조 중',
  done: '제조 완료',
}

function formatPrice(value) {
  return `${value.toLocaleString('ko-KR')}원`
}

function formatDateTime(date) {
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${date.getMonth() + 1}월 ${date.getDate()}일 ${hours}:${minutes}`
}

function optionKey(optionIds) {
  return [...optionIds].sort().join(',')
}

function itemName(item) {
  const optionText = item.options.map((option) => option.name).join(', ')
  return optionText ? `${item.name} (${optionText})` : item.name
}

function itemLabel(item) {
  return `${itemName(item)} x ${item.quantity}`
}

function menuIdOf(item) {
  return item.menuId ?? item.key.split(':')[0]
}

function reservedCount(cart, menuId) {
  return cart
    .filter((item) => menuIdOf(item) === menuId)
    .reduce((sum, item) => sum + item.quantity, 0)
}

function stockState(count) {
  if (count === 0) return '품절'
  if (count < 5) return '주의'
  return '정상'
}

function nextStatus(status) {
  if (status === ORDER_STATUS.received) return ORDER_STATUS.making
  if (status === ORDER_STATUS.making) return ORDER_STATUS.done
  return status
}

function statusActionLabel(status) {
  if (status === ORDER_STATUS.received) return '제조 시작'
  if (status === ORDER_STATUS.making) return '제조 완료'
  return '제조 완료'
}

function Header({ screen, onChangeScreen }) {
  return (
    <header className="header">
      <p className="brand">COZY</p>
      <nav className="nav" aria-label="화면 이동">
        <button
          type="button"
          className="nav-button"
          aria-current={screen === 'order' ? 'page' : undefined}
          onClick={() => onChangeScreen('order')}
        >
          주문하기
        </button>
        <button
          type="button"
          className="nav-button"
          aria-current={screen === 'admin' ? 'page' : undefined}
          onClick={() => onChangeScreen('admin')}
        >
          관리자
        </button>
      </nav>
    </header>
  )
}

function OrderPage({
  selectedOptions,
  onToggleOption,
  onAddToCart,
  onChangeQuantity,
  cart,
  stocks,
  total,
  notice,
  onPlaceOrder,
}) {
  return (
    <main>
      <section className="menu-list" aria-label="메뉴">
        {MENUS.map((menu) => {
          const state = stockState(stocks[menu.id])
          const soldOut = stocks[menu.id] === 0
          const canAdd = stocks[menu.id] - reservedCount(cart, menu.id) > 0
          return (
            <article key={menu.id} className="menu-card">
              <img className="menu-image" src={menu.image} alt={menu.name} />
              <h2 className="menu-name">{menu.name}</h2>
              <p className="menu-price">{formatPrice(menu.price)}</p>
              <p className="menu-description">{menu.description}</p>
              <p className="stock-state" data-state={state}>
                {state}
              </p>
              <div className="menu-options">
                {OPTIONS.map((option) => (
                  <label key={option.id}>
                    <input
                      type="checkbox"
                      checked={selectedOptions[menu.id].includes(option.id)}
                      onChange={() => onToggleOption(menu.id, option.id)}
                    />
                    {`${option.name} (+${option.price.toLocaleString('ko-KR')}원)`}
                  </label>
                ))}
              </div>
              <button
                type="button"
                className="action-button"
                disabled={!canAdd}
                onClick={() => onAddToCart(menu)}
              >
                {soldOut ? '품절' : '담기'}
              </button>
            </article>
          )
        })}
      </section>

      <section className="cart" aria-label="장바구니">
        <h2>장바구니</h2>
        {notice ? (
          <p className="order-notice" data-type={notice.type} role="status">
            {notice.message}
          </p>
        ) : null}
        <div className="cart-body">
          <div className="cart-orders">
            <ul className="cart-items">
              {cart.map((item) => {
                const name = itemName(item)
                const canIncrease =
                  stocks[menuIdOf(item)] - reservedCount(cart, menuIdOf(item)) > 0
                return (
                  <li key={item.key}>
                    <span className="cart-item-name">{name}</span>
                    <div className="cart-qty">
                      <button
                        type="button"
                        aria-label={`${name} 수량 줄이기`}
                        onClick={() => onChangeQuantity(item.key, -1)}
                      >
                        -
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        type="button"
                        aria-label={`${name} 수량 늘리기`}
                        disabled={!canIncrease}
                        onClick={() => onChangeQuantity(item.key, 1)}
                      >
                        +
                      </button>
                    </div>
                    <span className="cart-item-price">
                      {formatPrice(item.unitPrice * item.quantity)}
                    </span>
                  </li>
                )
              })}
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
              onClick={onPlaceOrder}
            >
              주문하기
            </button>
          </div>
        </div>
      </section>
    </main>
  )
}

function AdminPage({ orders, stocks, onChangeStock, onAdvanceOrder }) {
  const dashboard = [
    { label: '총 주문', value: orders.length },
    {
      label: '주문 접수',
      value: orders.filter((order) => order.status === ORDER_STATUS.received)
        .length,
    },
    {
      label: '제조 중',
      value: orders.filter((order) => order.status === ORDER_STATUS.making)
        .length,
    },
    {
      label: '제조 완료',
      value: orders.filter((order) => order.status === ORDER_STATUS.done)
        .length,
    },
  ]

  return (
    <main className="admin">
      <section className="panel" aria-label="관리자 대시보드">
        <h2>관리자 대시보드</h2>
        <div className="dashboard-list">
          {dashboard.map((item) => (
            <article key={item.label} className="dashboard-item">
              <p className="dashboard-label">{item.label}</p>
              <p className="dashboard-value">{item.value}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="panel" aria-label="재고 현황">
        <h2>재고 현황</h2>
        <div className="stock-list">
          {MENUS.map((menu) => {
            const count = stocks[menu.id]
            const state = stockState(count)
            return (
              <article key={menu.id} className="stock-card">
                <h3 className="stock-name">{menu.name}</h3>
                <div className="stock-info">
                  <p className="stock-count">{count}개</p>
                  <p className="stock-state" data-state={state}>
                    {state}
                  </p>
                </div>
                <div className="stock-controls">
                  <button
                    type="button"
                    className="stock-button"
                    aria-label={`${menu.name} 재고 늘리기`}
                    onClick={() => onChangeStock(menu.id, 1)}
                  >
                    +
                  </button>
                  <button
                    type="button"
                    className="stock-button"
                    aria-label={`${menu.name} 재고 줄이기`}
                    disabled={count === 0}
                    onClick={() => onChangeStock(menu.id, -1)}
                  >
                    -
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      </section>

      <section className="panel" aria-label="주문 현황">
        <h2>주문 현황</h2>
        <ul className="order-list">
          {orders.map((order) => (
            <li key={order.id} className="order-row">
              <span className="order-time">{formatDateTime(order.orderedAt)}</span>
              <div className="order-menu">
                {order.items.map((item) => (
                  <p key={itemLabel(item)}>{itemLabel(item)}</p>
                ))}
              </div>
              <span className="order-price">{formatPrice(order.total)}</span>
              <span className="order-status">{order.status}</span>
              <button
                type="button"
                className="action-button"
                disabled={order.status === ORDER_STATUS.done}
                onClick={() => onAdvanceOrder(order.id)}
              >
                {statusActionLabel(order.status)}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}

function App() {
  const [screen, setScreen] = useState('order')
  const [selectedOptions, setSelectedOptions] = useState(() =>
    Object.fromEntries(MENUS.map((menu) => [menu.id, []])),
  )
  const [cart, setCart] = useState([])
  const [orders, setOrders] = useState([])
  const [stocks, setStocks] = useState(() =>
    Object.fromEntries(MENUS.map((menu) => [menu.id, 10])),
  )
  const [notice, setNotice] = useState(null)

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

    setNotice(null)
    setCart((current) => {
      if (stocks[menu.id] - reservedCount(current, menu.id) < 1) return current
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
          menuId: menu.id,
          name: menu.name,
          options,
          quantity: 1,
          unitPrice,
        },
      ]
    })
  }

  function changeQuantity(key, delta) {
    setNotice(null)
    setCart((current) =>
      current.flatMap((item) => {
        if (item.key !== key) return [item]
        const nextQuantity = item.quantity + delta
        if (nextQuantity <= 0) return []
        if (
          delta > 0 &&
          stocks[menuIdOf(item)] - reservedCount(current, menuIdOf(item)) < 1
        ) {
          return [item]
        }
        return [{ ...item, quantity: nextQuantity }]
      }),
    )
  }

  function placeOrder() {
    if (cart.length === 0) return
    const shortage = MENUS.some(
      (menu) => reservedCount(cart, menu.id) > stocks[menu.id],
    )
    if (shortage) {
      setNotice({
        type: 'error',
        message: '재고가 부족해 주문할 수 없습니다.',
      })
      return
    }

    const items = cart.map((item) => ({
      name: item.name,
      options: item.options,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
    }))
    const orderTotal = items.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0,
    )
    setStocks((current) => {
      const next = { ...current }
      for (const menu of MENUS) {
        next[menu.id] -= reservedCount(cart, menu.id)
      }
      return next
    })
    setOrders((current) => [
      ...current,
      {
        id: crypto.randomUUID(),
        orderedAt: new Date(),
        items,
        total: orderTotal,
        status: ORDER_STATUS.received,
      },
    ])
    setCart([])
    setNotice({ type: 'success', message: '주문이 접수되었습니다.' })
  }

  function changeStock(menuId, delta) {
    setStocks((current) => {
      const next = current[menuId] + delta
      if (next < 0) return current
      return { ...current, [menuId]: next }
    })
  }

  function advanceOrder(orderId) {
    setOrders((current) =>
      current.map((order) =>
        order.id === orderId
          ? { ...order, status: nextStatus(order.status) }
          : order,
      ),
    )
  }

  const total = cart.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  )

  return (
    <div className="app">
      <Header screen={screen} onChangeScreen={setScreen} />
      {screen === 'order' ? (
        <OrderPage
          selectedOptions={selectedOptions}
          onToggleOption={toggleOption}
          onAddToCart={addToCart}
          onChangeQuantity={changeQuantity}
          cart={cart}
          stocks={stocks}
          total={total}
          notice={notice}
          onPlaceOrder={placeOrder}
        />
      ) : (
        <AdminPage
          orders={orders}
          stocks={stocks}
          onChangeStock={changeStock}
          onAdvanceOrder={advanceOrder}
        />
      )}
    </div>
  )
}

export default App
