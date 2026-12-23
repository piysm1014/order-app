import { formatOrderDate, formatPrice } from '../utils/format'

function getStockStatus(count) {
  if (count === 0) return { label: '품절', className: 'is-soldout' }
  if (count < 5) return { label: '주의', className: 'is-warning' }
  return { label: '정상', className: 'is-normal' }
}

function formatOrderItems(items) {
  return items
    .map((item) => {
      const optionText =
        item.options && item.options.length > 0
          ? ` (${item.options.map((option) => option.name).join(', ')})`
          : ''
      return `${item.name}${optionText} x ${item.quantity}`
    })
    .join(', ')
}

function AdminPage({ menus, orders, onUpdateStock, onAdvanceOrderStatus }) {
  const totalCount = orders.length
  const receivedCount = orders.filter((order) => order.status === '주문 접수').length
  const makingCount = orders.filter((order) => order.status === '제조 중').length
  const completedCount = orders.filter((order) => order.status === '제조 완료').length

  const summaryItems = [
    { label: '총 주문', count: totalCount },
    { label: '주문 접수', count: receivedCount },
    { label: '제조 중', count: makingCount },
    { label: '제조 완료', count: completedCount },
  ]

  return (
    <main className="admin-page">
      <section className="admin-card">
        <h2 className="admin-card__title">관리자 대시보드</h2>
        <div className="dashboard-summary">
          {summaryItems.map((item, index) => (
            <div key={item.label} className="dashboard-summary__item">
              {index > 0 && <span className="dashboard-summary__divider">/</span>}
              <span className="dashboard-summary__label">{item.label}</span>
              <strong className="dashboard-summary__count">{item.count}</strong>
            </div>
          ))}
        </div>
      </section>

      <section className="admin-card">
        <h2 className="admin-card__title">재고 현황</h2>
        <div className="stock-grid">
          {menus.map((menu) => {
            const status = getStockStatus(menu.stock)
            return (
              <article key={menu.id} className="stock-card">
                <div className="stock-card__header">
                  <h3 className="stock-card__name">{menu.name}</h3>
                  <span className={`stock-badge ${status.className}`}>{status.label}</span>
                </div>
                <p className="stock-card__count">{menu.stock}개</p>
                <div className="stock-card__controls">
                  <button
                    type="button"
                    className="stock-card__button"
                    aria-label={`${menu.name} 재고 증가`}
                    onClick={() => onUpdateStock(menu.id, 1)}
                  >
                    +
                  </button>
                  <button
                    type="button"
                    className="stock-card__button"
                    aria-label={`${menu.name} 재고 감소`}
                    onClick={() => onUpdateStock(menu.id, -1)}
                    disabled={menu.stock === 0}
                  >
                    -
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      </section>

      <section className="admin-card">
        <h2 className="admin-card__title">주문 현황</h2>
        {orders.length === 0 ? (
          <p className="admin-empty">접수된 주문이 없습니다.</p>
        ) : (
          <ul className="order-list">
            {orders.map((order) => (
              <li key={order.id} className="order-row">
                <span className="order-row__time">{formatOrderDate(order.orderedAt)}</span>
                <span className="order-row__items">{formatOrderItems(order.items)}</span>
                <span className="order-row__price">{formatPrice(order.totalPrice)}</span>
                <div className="order-row__action">
                  {order.status === '주문 접수' && (
                    <button
                      type="button"
                      className="button button--primary order-row__button"
                      onClick={() => onAdvanceOrderStatus(order.id)}
                    >
                      제조 시작
                    </button>
                  )}
                  {order.status === '제조 중' && (
                    <button
                      type="button"
                      className="button button--outline order-row__button"
                      onClick={() => onAdvanceOrderStatus(order.id)}
                    >
                      제조 완료
                    </button>
                  )}
                  {order.status === '제조 완료' && (
                    <span className="order-status-done">제조 완료</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}

export default AdminPage
