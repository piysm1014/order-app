const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}/api${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined,
  })
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(data?.message || '서버와 통신하는 중 오류가 발생했습니다.')
  }
  return data
}

export function fetchMenus() {
  return request('/menus')
}

export function updateMenuStock(menuId, delta) {
  return request(`/menus/${menuId}/stock`, { method: 'PATCH', body: { delta } })
}

export function fetchOrders() {
  return request('/orders')
}

export function createOrder(items) {
  return request('/orders', { method: 'POST', body: { items } })
}

export function advanceOrderStatus(orderId) {
  return request(`/orders/${orderId}/status`, { method: 'PATCH' })
}
