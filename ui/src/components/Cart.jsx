import { formatPrice } from '../utils/format'

function Cart({ items, onUpdateQuantity, onOrder, isSubmitting }) {
  const totalPrice = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
  const isEmpty = items.length === 0

  return (
    <section className="cart">
      <h2 className="cart__title">장바구니</h2>
      <div className="cart__content">
        <div className="cart__list">
          {isEmpty ? (
            <p className="cart__empty">장바구니가 비어 있습니다. 메뉴를 담아 주세요.</p>
          ) : (
            <ul>
              {items.map((item) => (
                <li key={item.key} className="cart__item">
                  <span className="cart__item-name">
                    {item.menu.name}
                    {item.options.length > 0 && (
                      <span className="cart__item-options">
                        ({item.options.map((option) => option.name).join(', ')})
                      </span>
                    )}
                  </span>
                  <div className="cart__quantity-controls">
                    <button
                      type="button"
                      className="cart__quantity-button"
                      aria-label={`${item.menu.name} 수량 감소`}
                      onClick={() => onUpdateQuantity(item.key, -1)}
                    >
                      -
                    </button>
                    <span className="cart__item-quantity">{item.quantity}</span>
                    <button
                      type="button"
                      className="cart__quantity-button"
                      aria-label={`${item.menu.name} 수량 증가`}
                      onClick={() => onUpdateQuantity(item.key, 1)}
                    >
                      +
                    </button>
                  </div>
                  <span className="cart__item-price">
                    {formatPrice(item.unitPrice * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="cart__summary">
          <p className="cart__total">
            총 금액 <strong>{formatPrice(totalPrice)}</strong>
          </p>
          <button
            type="button"
            className="button button--primary"
            onClick={onOrder}
            disabled={isEmpty || isSubmitting}
          >
            {isSubmitting ? '주문 중...' : '주문하기'}
          </button>
        </div>
      </div>
    </section>
  )
}

export default Cart
