// Helper nhỏ cho route: bắt lỗi async và tạo lỗi HTTP có status.

export function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

export function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

/** Làm tròn thập phân (avg_rating 2 số, tỉ lệ 1 số...) */
export function roundTo(value, digits = 2) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

/** Thời gian hiện tại dạng 'YYYY-MM-DDTHH:mm:ss' theo giờ máy. */
export function localIsoSeconds(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  );
}
