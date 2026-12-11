const { db } = require('./database');

const SPEAKING_SEEDS = [
  {
    id: 'spk-1',
    title: 'Office Announcement — Schedule Change',
    category: 'TOEIC Speaking',
    level: 'A2-B1',
    targetText: 'Good morning everyone. Please note that our weekly marketing meeting has been rescheduled to Thursday afternoon at two thirty in Conference Room B.',
    translationVi: 'Chào buổi sáng mọi người. Xin lưu ý cuộc họp tiếp thị hàng tuần của chúng ta đã được đổi sang chiều thứ Năm lúc 2 giờ 30 tại Phòng họp B.',
    tipsVi: 'Chú ý nhấn trọng âm từ "rescheduled", âm đuôi /s/ trong "Conference" và đọc rõ thời gian "two thirty".',
  },
  {
    id: 'spk-2',
    title: 'HR Onboarding Welcome',
    category: 'HR & Recruitment',
    level: 'B1',
    targetText: 'Welcome to the team! During your first week, you will attend three orientation sessions and meet with your supervisor to review your quarterly goals.',
    translationVi: 'Chào mừng bạn gia nhập nhóm! Trong tuần đầu tiên, bạn sẽ tham dự ba buổi định hướng và gặp quản lý trực tiếp để rà soát mục tiêu quý.',
    tipsVi: 'Đọc nối nhẹ "Welcome to the team", phát âm rõ âm /θ/ trong "three" và trọng âm từ "orientation".',
  },
  {
    id: 'spk-3',
    title: 'Customer Service — Order Delay Apology',
    category: 'Customer Service',
    level: 'B1-B2',
    targetText: 'Thank you for contacting our support desk. We sincerely apologize for the delay in your shipment, and we have upgraded your delivery to express shipping at no extra cost.',
    translationVi: 'Cảm ơn bạn đã liên hệ bộ phận hỗ trợ. Chúng tôi thành thật xin lỗi vì sự chậm trễ của đơn hàng và đã nâng cấp lên giao hàng nhanh miễn phí.',
    tipsVi: 'Nhấn mạnh giọng lịch sự ở "sincerely apologize" và ngắt nhịp nhẹ trước liên từ "and".',
  },
  {
    id: 'spk-4',
    title: 'Daily Conversation — Coffee Catch-up',
    category: 'Daily English',
    level: 'A2',
    targetText: 'Hey, do you have a few minutes after lunch? I would love to get your feedback on the presentation slides before I send them to the client.',
    translationVi: 'Này, bạn có rảnh vài phút sau bữa trưa không? Mình rất muốn nghe góp ý của bạn về slide thuyết trình trước khi gửi cho khách hàng.',
    tipsVi: 'Lên giọng nhẹ ở câu hỏi Yes/No ("after lunch?") và phát âm rõ âm cuối /t/ trong "client".',
  },
  {
    id: 'spk-5',
    title: 'Job Interview — Strengths & Experience',
    category: 'Interview',
    level: 'B2',
    targetText: 'Over the past three years, I have focused on building scalable backend services and collaborating closely with product designers to improve customer satisfaction.',
    translationVi: 'Trong ba năm qua, tôi tập trung xây dựng các dịch vụ backend dễ mở rộng và hợp tác chặt chẽ với nhóm thiết kế sản phẩm để nâng cao sự hài lòng của khách hàng.',
    tipsVi: 'Phát âm rõ đuôi -ed trong "focused" (/t/) và nhịp đều cụm "scalable backend services".',
  },
];

const READING_SEEDS = [
  {
    id: 'rd-1',
    title: 'Internal Memo: Flexible Hybrid Work Policy',
    category: 'TOEIC Part 7 — Memo',
    level: 'B1',
    content: `TO: All Staff Members
FROM: Human Resources Department
DATE: October 12
SUBJECT: Updated Hybrid Work Guidelines

Starting November 1, Horizon Logistics will adopt a permanent hybrid work schedule for all corporate office employees. Under the updated policy, team members may work remotely up to two days per week, provided that Tuesdays and Wednesdays remain in-office collaboration days.

Employees who wish to adjust their remote schedule must submit a brief plan through the internal HR portal by the last Friday of each month. Additionally, the company will provide a one-time reimbursement of up to $300 for ergonomic home-office equipment such as monitors, keyboards, or desk lamps. Receipts must be uploaded to the accounting system within thirty days of purchase.

If you have questions regarding eligibility or equipment reimbursement, please contact Mei Lin at extension 412.`,
    questions: [
      {
        id: 'q1',
        type: 'mcq',
        question: 'Which days are employees required to work in the office?',
        options: [
          'Mondays and Fridays',
          'Tuesdays and Wednesdays',
          'Wednesdays and Thursdays',
          'Every weekday except Friday',
        ],
        correctOption: 1,
        explanationVi: 'Đoạn 1 nêu rõ: "provided that Tuesdays and Wednesdays remain in-office collaboration days."',
      },
      {
        id: 'q2',
        type: 'mcq',
        question: 'What is the maximum home-office equipment reimbursement offered?',
        options: ['$150', '$250', '$300', '$500'],
        correctOption: 2,
        explanationVi: 'Đoạn 2 ghi: "a one-time reimbursement of up to $300 for ergonomic home-office equipment".',
      },
      {
        id: 'q3',
        type: 'short',
        question: 'What must employees do within 30 days of purchasing home-office equipment? (Trả lời bằng tiếng Anh hoặc tiếng Việt)',
        referenceAnswer: 'They must upload their receipts to the accounting system within thirty days of purchase.',
        explanationVi: 'Nhân viên phải tải hóa đơn (receipts) lên hệ thống kế toán trong vòng 30 ngày kể từ ngày mua.',
      },
    ],
  },
  {
    id: 'rd-2',
    title: 'Customer Support Update: New Automated Packaging Line',
    category: 'Business News',
    level: 'B2',
    content: `GreenBox Packaging announced on Tuesday that it has completed the installation of a fully automated sorting line at its Da Nang distribution center. The upgrade, which took four months to implement, increases daily order capacity by 45 percent while cutting packaging material waste nearly in half.

According to Operations Director Minh Tran, the biggest challenge was retraining warehouse staff without interrupting ongoing shipments. Instead of halting operations, the team ran parallel shifts over six weekends so workers could practice operating the optical scanners safely.

Customers placing bulk orders before 3:00 PM will now qualify for same-day dispatch across central Vietnam, reducing average delivery times from three business days to just twenty-four hours.`,
    questions: [
      {
        id: 'q1',
        type: 'mcq',
        question: 'How much did the automated line increase daily order capacity?',
        options: ['By 24 percent', 'By 30 percent', 'By 45 percent', 'By 50 percent'],
        correctOption: 2,
        explanationVi: 'Đoạn 1 ghi: "increases daily order capacity by 45 percent".',
      },
      {
        id: 'q2',
        type: 'mcq',
        question: 'How did GreenBox retrain staff without stopping shipments?',
        options: [
          'By hiring temporary overseas contractors',
          'By closing the warehouse for one month',
          'By running parallel shifts over six weekends',
          'By moving all orders to another city',
        ],
        correctOption: 2,
        explanationVi: 'Đoạn 2 nêu: "the team ran parallel shifts over six weekends".',
      },
      {
        id: 'q3',
        type: 'short',
        question: 'Who qualifies for same-day dispatch now?',
        referenceAnswer: 'Customers who place bulk orders before 3:00 PM qualify for same-day dispatch across central Vietnam.',
        explanationVi: 'Khách hàng đặt đơn số lượng lớn (bulk orders) trước 3:00 chiều sẽ được xuất kho trong ngày.',
      },
    ],
  },
  {
    id: 'rd-3',
    title: 'Why Active Listening Improves Language Fluency',
    category: 'Learning Science',
    level: 'B1',
    content: `Many English learners spend hours passively playing podcasts in the background, hoping new vocabulary will absorb naturally. While passive exposure helps familiarize your ear with rhythm and intonation, linguistic studies show that active listening produces far faster gains in comprehension and speaking accuracy.

Active listening involves breaking audio into short, manageable segments, replaying tricky phrases, and testing your recall through dictation and translation. When you force your brain to predict missing words and verify meaning immediately, you strengthen neural connections between sound, spelling, and semantics.

Even fifteen minutes of focused segment-by-segment practice each day typically outperforms two hours of distracted background listening.`,
    questions: [
      {
        id: 'q1',
        type: 'mcq',
        question: 'According to the passage, what is the main benefit of passive exposure?',
        options: [
          'It instantly improves grammar writing',
          'It familiarizes your ear with rhythm and intonation',
          'It eliminates the need for vocabulary study',
          'It guarantees fluent pronunciation',
        ],
        correctOption: 1,
        explanationVi: 'Đoạn 1: "passive exposure helps familiarize your ear with rhythm and intonation".',
      },
      {
        id: 'q2',
        type: 'short',
        question: 'Why is 15 minutes of active segment practice so effective?',
        referenceAnswer: 'Because breaking audio into short segments, predicting missing words, and checking meaning immediately strengthens connections between sound, spelling, and semantics.',
        explanationVi: 'Vì việc tách đoạn ngắn, điền từ và đối chiếu nghĩa ngay lập tức củng cố liên kết giữa âm thanh, chính tả và ngữ nghĩa.',
      },
    ],
  },
];

const WRITING_SEEDS = [
  {
    id: 'wr-1',
    title: 'Respond to a Client Request (Business Email)',
    category: 'TOEIC Writing — Email',
    level: 'B1',
    instruction:
      'A client emailed asking to reschedule tomorrow’s product demo and requested pricing details for 50 user licenses. Write a polite, clear reply proposing two alternative times and explaining that you have attached the pricing quotation.',
    minWords: 70,
    sampleOutlineVi:
      '1. Chào hỏi & cảm ơn email. 2. Xác nhận đồng ý đổi lịch và đề xuất 2 khung giờ mới. 3. Thông báo đã đính kèm bảng giá cho 50 tài khoản. 4. Kết thư chuyên nghiệp.',
  },
  {
    id: 'wr-2',
    title: 'Remote Work vs. Office Collaboration',
    category: 'Opinion Essay',
    level: 'B2',
    instruction:
      'Some companies require employees to return to the office full-time, while others embrace hybrid or remote work. Which model do you think is more effective for software and business teams? Give reasons and specific examples to support your opinion.',
    minWords: 120,
    sampleOutlineVi:
      '1. Mở bài nêu quan điểm rõ ràng. 2. Luận điểm 1 (năng suất/tập trung) + ví dụ. 3. Luận điểm 2 (giao tiếp/văn hóa nhóm) + cách cân bằng. 4. Kết bài tóm gọn.',
  },
  {
    id: 'wr-3',
    title: 'Describe Your English Learning Routine',
    category: 'Personal Reflection',
    level: 'A2-B1',
    instruction:
      'Write a short paragraph describing how you currently practice English listening, vocabulary, and speaking each week, and explain which skill you want to improve most in the next three months.',
    minWords: 65,
    sampleOutlineVi:
      '1. Giới thiệu thói quen học hàng ngày/tuần. 2. Kể cách học từ vựng và luyện nghe tách đoạn. 3. Nêu kỹ năng muốn cải thiện nhất và mục tiêu 3 tháng tới.',
  },
  {
    id: 'wr-4',
    title: 'Onboarding Feedback to HR Manager',
    category: 'TOEIC Writing — Workplace',
    level: 'B1-B2',
    instruction:
      'You recently finished your first month at a new company. Write an email to the HR Manager sharing two things you appreciated about the onboarding process and one constructive suggestion for future new hires.',
    minWords: 85,
    sampleOutlineVi:
      '1. Cảm ơn HR đã hỗ trợ tháng đầu tiên. 2. Nêu 2 điểm tích cực (tài liệu rõ ràng, mentor tận tình). 3. Đề xuất 1 cải tiến cụ thể (thêm checklist kỹ thuật tuần 1). 4. Lời chào kết.',
  },
];

function seedIfEmpty() {
  const now = new Date().toISOString();

  const spkCount = db.prepare('SELECT COUNT(*) AS cnt FROM speaking_prompts').get()?.cnt || 0;
  if (spkCount === 0) {
    const stmt = db.prepare(`
      INSERT INTO speaking_prompts (id, title, category, level, target_text, translation_vi, tips_vi, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const s of SPEAKING_SEEDS) {
      stmt.run(s.id, s.title, s.category, s.level, s.targetText, s.translationVi, s.tipsVi, now);
    }
  }

  const rdCount = db.prepare('SELECT COUNT(*) AS cnt FROM reading_passages').get()?.cnt || 0;
  if (rdCount === 0) {
    const stmt = db.prepare(`
      INSERT INTO reading_passages (id, title, category, level, content, questions_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    for (const r of READING_SEEDS) {
      stmt.run(r.id, r.title, r.category, r.level, r.content, JSON.stringify(r.questions), now);
    }
  }

  const wrCount = db.prepare('SELECT COUNT(*) AS cnt FROM writing_prompts').get()?.cnt || 0;
  if (wrCount === 0) {
    const stmt = db.prepare(`
      INSERT INTO writing_prompts (id, title, category, level, instruction, min_words, sample_outline_vi, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const w of WRITING_SEEDS) {
      stmt.run(w.id, w.title, w.category, w.level, w.instruction, w.minWords, w.sampleOutlineVi, now);
    }
  }
}

module.exports = { seedIfEmpty };
