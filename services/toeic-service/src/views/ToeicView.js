class ToeicView {
  static ok(res, data, statusCode = 200) {
    return res.status(statusCode).json({
      success: true,
      service: 'toeic-service',
      data,
    });
  }

  static error(res, message, statusCode = 400) {
    return res.status(statusCode).json({
      success: false,
      service: 'toeic-service',
      error: message,
    });
  }
}

module.exports = ToeicView;
