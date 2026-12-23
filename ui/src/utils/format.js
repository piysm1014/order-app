export function formatPrice(value) {
  return `${value.toLocaleString('ko-KR')}원`
}

export function formatOrderDate(value) {
  const date = new Date(value)
  const month = date.getMonth() + 1
  const day = date.getDate()
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${month}월 ${day}일 ${hours}:${minutes}`
}
