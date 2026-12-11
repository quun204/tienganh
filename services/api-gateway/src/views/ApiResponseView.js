class ApiResponseView {
  static ok(res, data, meta = {}, statusCode = 200) {
    return res.status(statusCode).json({
      success: true,
      service: 'api-gateway',
      data,
      meta,
    });
  }

  static error(res, message, statusCode = 500, details = {}) {
    return res.status(statusCode).json({
      success: false,
      service: 'api-gateway',
      error: message,
      details,
    });
  }
}

module.exports = ApiResponseView;
