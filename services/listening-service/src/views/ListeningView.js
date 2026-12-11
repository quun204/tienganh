class ListeningView {
  static ok(res, data, meta = {}, statusCode = 200) {
    return res.status(statusCode).json({
      success: true,
      service: 'listening-service',
      data,
      meta,
    });
  }

  static error(res, message, statusCode = 400) {
    return res.status(statusCode).json({
      success: false,
      service: 'listening-service',
      error: message,
    });
  }

  static formatLesson(lesson, segments = null) {
    if (!lesson) return null;
    const base = {
      id: lesson.id,
      title: lesson.title,
      originalFilename: lesson.original_filename,
      mimeType: lesson.mime_type,
      fileSize: lesson.file_size,
      duration: lesson.duration,
      language: lesson.language,
      modelUsed: lesson.model_used,
      deviceUsed: lesson.device_used,
      fullTranscript: lesson.full_transcript,
      segmentCount: lesson.segment_count,
      masteredCount: lesson.mastered_count || 0,
      avgScore: lesson.avg_score || 0,
      audioUrl: `/api/listening/lessons/${lesson.id}/audio`,
      createdAt: lesson.created_at,
    };
    if (segments !== null) {
      base.segments = segments;
    }
    return base;
  }
}

module.exports = ListeningView;
