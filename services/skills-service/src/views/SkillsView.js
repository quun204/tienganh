class SkillsView {
  static ok(res, data, statusCode = 200) {
    return res.status(statusCode).json({
      success: true,
      service: 'skills-service',
      data,
    });
  }

  static error(res, message, statusCode = 400) {
    return res.status(statusCode).json({
      success: false,
      service: 'skills-service',
      error: message,
    });
  }
}

module.exports = SkillsView;
