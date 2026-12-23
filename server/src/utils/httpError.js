export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export function parseId(value) {
  const id = Number(value)
  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpError(400, '올바르지 않은 ID입니다.')
  }
  return id
}
