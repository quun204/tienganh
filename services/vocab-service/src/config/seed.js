const crypto = require('node:crypto');
const { db } = require('./database');

const SEED_DECKS = [
  {
    id: 'deck-toeic-hr',
    name: 'TOEIC — HR & Recruitment',
    description: 'Từ vựng cốt lõi về tuyển dụng, phỏng vấn và hội nhập nhân sự (Onboarding).',
    category: 'TOEIC',
    color: '#2563eb',
    words: [
      { word: 'candidate', phonetic: '/ˈkæn.dɪ.deɪt/', partOfSpeech: 'n.', meaningVi: 'ứng viên', exampleEn: 'Three qualified candidates were invited for the final interview.', exampleVi: 'Ba ứng viên đủ tiêu chuẩn đã được mời phỏng vấn vòng cuối.' },
      { word: 'recruitment', phonetic: '/rɪˈkruːt.mənt/', partOfSpeech: 'n.', meaningVi: 'sự tuyển dụng', exampleEn: 'The HR department launched a new recruitment campaign.', exampleVi: 'Phòng nhân sự đã khởi động chiến dịch tuyển dụng mới.' },
      { word: 'onboarding', phonetic: '/ˈɒn.bɔː.dɪŋ/', partOfSpeech: 'n.', meaningVi: 'quy trình hội nhập nhân viên mới', exampleEn: 'All new hires must complete the onboarding orientation this week.', exampleVi: 'Tất cả nhân viên mới phải hoàn thành buổi định hướng hội nhập tuần này.' },
      { word: 'qualification', phonetic: '/ˌkwɒl.ɪ.fɪˈkeɪ.ʃən/', partOfSpeech: 'n.', meaningVi: 'trình độ chuyên môn, bằng cấp', exampleEn: 'Applicants should list their relevant qualifications on the resume.', exampleVi: 'Ứng viên nên liệt kê các bằng cấp liên quan trên sơ yếu lý lịch.' },
      { word: 'probation', phonetic: '/prəˈbeɪ.ʃən/', partOfSpeech: 'n.', meaningVi: 'thời gian thử việc', exampleEn: 'New employees undergo a two-month probation period.', exampleVi: 'Nhân viên mới trải qua giai đoạn thử việc hai tháng.' },
      { word: 'eligible', phonetic: '/ˈel.ɪ.dʒə.bəl/', partOfSpeech: 'adj.', meaningVi: 'đủ điều kiện, thích hợp', exampleEn: 'Full-time staff are eligible for health insurance benefits.', exampleVi: 'Nhân viên toàn thời gian đủ điều kiện hưởng bảo hiểm y tế.' },
      { word: 'supervisor', phonetic: '/ˈsuː.pə.vaɪ.zər/', partOfSpeech: 'n.', meaningVi: 'người giám sát, quản lý trực tiếp', exampleEn: 'Please submit your leave request to your supervisor.', exampleVi: 'Vui lòng gửi đơn xin nghỉ phép cho người giám sát của bạn.' },
      { word: 'compensation', phonetic: '/ˌkɒm.penˈseɪ.ʃən/', partOfSpeech: 'n.', meaningVi: 'tiền bồi thường, đãi ngộ lương thưởng', exampleEn: 'The company offers a competitive compensation package.', exampleVi: 'Công ty đưa ra gói đãi ngộ cạnh tranh.' },
    ],
  },
  {
    id: 'deck-toeic-office',
    name: 'TOEIC — Office, Logistics & Accounting',
    description: 'Từ vựng văn phòng, quản lý lịch trình, vận chuyển và kế toán doanh nghiệp.',
    category: 'Business',
    color: '#0d9488',
    words: [
      { word: 'itinerary', phonetic: '/aɪˈtɪn.ər.ər.i/', partOfSpeech: 'n.', meaningVi: 'lịch trình chuyến đi', exampleEn: 'Ms. Park reviewed the travel itinerary before boarding.', exampleVi: 'Cô Park đã xem lại lịch trình công tác trước khi lên máy bay.' },
      { word: 'reimburse', phonetic: '/ˌriː.ɪmˈbɜːs/', partOfSpeech: 'v.', meaningVi: 'hoàn trả chi phí', exampleEn: 'The company will reimburse all approved business expenses.', exampleVi: 'Công ty sẽ hoàn trả tất cả các chi phí công tác đã được duyệt.' },
      { word: 'shipment', phonetic: '/ˈʃɪp.mənt/', partOfSpeech: 'n.', meaningVi: 'lô hàng, sự vận chuyển hàng', exampleEn: 'The shipment arrived two days ahead of schedule.', exampleVi: 'Lô hàng đã đến sớm hơn lịch trình hai ngày.' },
      { word: 'inventory', phonetic: '/ˈɪn.vən.tər.i/', partOfSpeech: 'n.', meaningVi: 'hàng tồn kho, kiểm kê', exampleEn: 'We conduct an inventory audit at the end of every quarter.', exampleVi: 'Chúng tôi thực hiện kiểm kê tồn kho vào cuối mỗi quý.' },
      { word: 'invoice', phonetic: '/ˈɪn.vɔɪs/', partOfSpeech: 'n.', meaningVi: 'hóa đơn', exampleEn: 'Kindly process the attached invoice within thirty days.', exampleVi: 'Vui lòng xử lý hóa đơn đính kèm trong vòng ba mươi ngày.' },
      { word: 'reschedule', phonetic: '/ˌriːˈʃed.juːl/', partOfSpeech: 'v.', meaningVi: 'đổi lịch, sắp xếp lại lịch', exampleEn: 'We had to reschedule the board meeting due to flight delays.', exampleVi: 'Chúng tôi phải đổi lịch họp hội đồng quản trị do chuyến bay bị hoãn.' },
      { word: 'deadline', phonetic: '/ˈded.laɪn/', partOfSpeech: 'n.', meaningVi: 'hạn chót', exampleEn: 'The design team worked overtime to meet the strict deadline.', exampleVi: 'Nhóm thiết kế đã làm thêm giờ để kịp hạn chót nghiêm ngặt.' },
      { word: 'budget', phonetic: '/ˈbʌdʒ.ɪt/', partOfSpeech: 'n.', meaningVi: 'ngân sách', exampleEn: 'Marketing stayed well under its annual budget.', exampleVi: 'Bộ phận tiếp thị chi tiêu thấp hơn nhiều so với ngân sách năm.' },
    ],
  },
  {
    id: 'deck-saved-listening',
    name: 'Từ vựng lưu từ bài Nghe & Đọc',
    description: 'Bộ từ mặc định chứa các từ bạn bấm lưu trực tiếp trong quá trình luyện Nghe và Đọc.',
    category: 'Personal',
    color: '#7c3aed',
    words: [
      { word: 'implement', phonetic: '/ˈɪm.plɪ.ment/', partOfSpeech: 'v.', meaningVi: 'triển khai, thực hiện', exampleEn: 'We plan to implement the new feedback workflow next month.', exampleVi: 'Chúng tôi dự định triển khai quy trình phản hồi mới vào tháng sau.' },
      { word: 'clarify', phonetic: '/ˈklær.ɪ.faɪ/', partOfSpeech: 'v.', meaningVi: 'làm rõ, giải thích rõ', exampleEn: 'Could you clarify the delivery requirements for this order?', exampleVi: 'Bạn có thể làm rõ yêu cầu giao hàng cho đơn này không?' },
      { word: 'collaborate', phonetic: '/kəˈlæb.ə.reɪt/', partOfSpeech: 'v.', meaningVi: 'hợp tác, cộng tác', exampleEn: 'Engineers and designers collaborate closely on every sprint.', exampleVi: 'Kỹ sư và nhà thiết kế hợp tác chặt chẽ trong mỗi giai đoạn.' },
      { word: 'reliable', phonetic: '/rɪˈlaɪ.ə.bəl/', partOfSpeech: 'adj.', meaningVi: 'đáng tin cậy', exampleEn: 'We need a reliable supplier for our packaging materials.', exampleVi: 'Chúng tôi cần một nhà cung cấp đáng tin cậy cho vật liệu đóng gói.' },
    ],
  },
];

function seedIfEmpty() {
  const existing = db.prepare('SELECT COUNT(*) AS cnt FROM vocab_decks').get();
  if (existing && existing.cnt > 0) return;

  const now = new Date().toISOString();
  const insertDeck = db.prepare(`
    INSERT INTO vocab_decks (id, name, description, category, color, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const insertWord = db.prepare(`
    INSERT INTO vocab_words (
      id, deck_id, word, phonetic, part_of_speech, meaning_vi,
      example_en, example_vi, source, next_review_at, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'seed', ?, ?)
  `);

  for (const deck of SEED_DECKS) {
    insertDeck.run(deck.id, deck.name, deck.description, deck.category, deck.color, now);
    for (const w of deck.words) {
      insertWord.run(
        crypto.randomUUID(),
        deck.id,
        w.word,
        w.phonetic,
        w.partOfSpeech,
        w.meaningVi,
        w.exampleEn,
        w.exampleVi,
        now,
        now
      );
    }
  }
}

module.exports = { seedIfEmpty };
