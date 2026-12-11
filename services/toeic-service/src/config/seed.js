const { db } = require('./database');

const SVG_MEETING = `<svg viewBox="0 0 640 340" xmlns="http://www.w3.org/2000/svg">
  <rect width="640" height="340" fill="#eef2ff"/>
  <rect x="0" y="255" width="640" height="85" fill="#cbd5e1"/>
  <rect x="330" y="38" width="250" height="150" rx="8" fill="#ffffff" stroke="#64748b" stroke-width="4"/>
  <polyline points="355,155 405,120 460,132 520,76 555,66" fill="none" stroke="#2563eb" stroke-width="5" stroke-linecap="round"/>
  <rect x="365" y="138" width="20" height="30" fill="#93c5fd"/>
  <rect x="405" y="112" width="20" height="56" fill="#60a5fa"/>
  <rect x="445" y="122" width="20" height="46" fill="#3b82f6"/>
  <rect x="485" y="88" width="20" height="80" fill="#1d4ed8"/>
  <!-- Presenter woman pointing at board -->
  <circle cx="290" cy="108" r="24" fill="#f5d0b5"/>
  <path d="M266,105 Q290,72 314,105 Q314,90 290,82 Q266,90 266,105Z" fill="#334155"/>
  <rect x="268" y="134" width="44" height="78" rx="12" fill="#1d4ed8"/>
  <line x1="306" y1="150" x2="388" y2="115" stroke="#f5d0b5" stroke-width="9" stroke-linecap="round"/>
  <rect x="274" y="212" width="13" height="65" fill="#1e293b"/>
  <rect x="293" y="212" width="13" height="65" fill="#1e293b"/>
  <!-- Conference table & seated listeners -->
  <ellipse cx="165" cy="242" rx="130" ry="30" fill="#92400e"/>
  <rect x="110" y="216" width="52" height="30" rx="4" fill="#e2e8f0" stroke="#475569" stroke-width="2"/>
  <circle cx="95" cy="160" r="20" fill="#f5d0b5"/>
  <rect x="76" y="182" width="38" height="44" rx="10" fill="#0d9488"/>
  <circle cx="185" cy="162" r="20" fill="#eab38f"/>
  <rect x="166" y="184" width="38" height="42" rx="10" fill="#475569"/>
</svg>`;

const SVG_WAREHOUSE = `<svg viewBox="0 0 640 340" xmlns="http://www.w3.org/2000/svg">
  <rect width="640" height="340" fill="#f1f5f9"/>
  <rect x="0" y="265" width="640" height="75" fill="#cbd5e1"/>
  <!-- Tall industrial shelves -->
  <rect x="45" y="40" width="230" height="225" fill="none" stroke="#475569" stroke-width="6"/>
  <line x1="45" y1="115" x2="275" y2="115" stroke="#475569" stroke-width="5"/>
  <line x1="45" y1="190" x2="275" y2="190" stroke="#475569" stroke-width="5"/>
  <!-- Stacked cardboard boxes -->
  <rect x="60" y="65" width="60" height="48" fill="#d97706" stroke="#92400e" stroke-width="2"/>
  <rect x="130" y="72" width="68" height="41" fill="#f59e0b" stroke="#92400e" stroke-width="2"/>
  <rect x="206" y="60" width="56" height="53" fill="#b45309" stroke="#78350f" stroke-width="2"/>
  <rect x="65" y="135" width="75" height="53" fill="#f59e0b" stroke="#92400e" stroke-width="2"/>
  <rect x="150" y="142" width="65" height="46" fill="#d97706" stroke="#92400e" stroke-width="2"/>
  <rect x="60" y="210" width="85" height="52" fill="#b45309" stroke="#78350f" stroke-width="2"/>
  <rect x="158" y="205" width="90" height="57" fill="#d97706" stroke="#92400e" stroke-width="2"/>
  <!-- Worker holding clipboard -->
  <circle cx="400" cy="112" r="23" fill="#f5d0b5"/>
  <path d="M376,104 Q400,76 424,104Z" fill="#eab308"/>
  <rect x="377" y="138" width="46" height="74" rx="10" fill="#ea580c"/>
  <rect x="387" y="138" width="26" height="74" fill="#facc15"/>
  <rect x="382" y="212" width="16" height="65" fill="#1e3a8a"/>
  <rect x="403" y="212" width="16" height="65" fill="#1e3a8a"/>
  <rect x="342" y="158" width="28" height="36" rx="3" fill="#78350f"/>
  <rect x="346" y="164" width="20" height="26" fill="#ffffff"/>
  <line x1="378" y1="158" x2="364" y2="174" stroke="#f5d0b5" stroke-width="8" stroke-linecap="round"/>
</svg>`;

const SVG_CAFE = `<svg viewBox="0 0 640 340" xmlns="http://www.w3.org/2000/svg">
  <rect width="640" height="225" fill="#e0f2fe"/>
  <rect y="225" width="640" height="115" fill="#d6d3d1"/>
  <!-- Cafe storefront -->
  <rect x="30" y="45" width="580" height="180" fill="#fef3c7" stroke="#92400e" stroke-width="3"/>
  <rect x="65" y="75" width="140" height="115" fill="#bae6fd" stroke="#78350f" stroke-width="3"/>
  <rect x="245" y="75" width="150" height="150" fill="#92400e"/>
  <rect x="435" y="75" width="140" height="115" fill="#bae6fd" stroke="#78350f" stroke-width="3"/>
  <!-- Outdoor patio tables & empty chairs with umbrellas -->
  <line x1="175" y1="145" x2="175" y2="275" stroke="#475569" stroke-width="5"/>
  <path d="M95,155 Q175,92 255,155 Z" fill="#0d9488"/>
  <ellipse cx="175" cy="245" rx="52" ry="14" fill="#ffffff" stroke="#64748b" stroke-width="2"/>
  <rect x="108" y="242" width="26" height="40" fill="none" stroke="#334155" stroke-width="4"/>
  <rect x="216" y="242" width="26" height="40" fill="none" stroke="#334155" stroke-width="4"/>

  <line x1="465" y1="145" x2="465" y2="275" stroke="#475569" stroke-width="5"/>
  <path d="M385,155 Q465,92 545,155 Z" fill="#2563eb"/>
  <ellipse cx="465" cy="245" rx="52" ry="14" fill="#ffffff" stroke="#64748b" stroke-width="2"/>
  <rect x="398" y="242" width="26" height="40" fill="none" stroke="#334155" stroke-width="4"/>
  <rect x="506" y="242" width="26" height="40" fill="none" stroke="#334155" stroke-width="4"/>
</svg>`;

const SVG_RECEPTION = `<svg viewBox="0 0 640 340" xmlns="http://www.w3.org/2000/svg">
  <rect width="640" height="340" fill="#f8fafc"/>
  <rect y="260" width="640" height="80" fill="#e2e8f0"/>
  <rect x="180" y="45" width="280" height="60" rx="8" fill="#1e293b"/>
  <text x="320" y="83" text-anchor="middle" fill="#f8fafc" font-family="Arial" font-size="22" font-weight="bold">RECEPTION DESK</text>
  <!-- Receptionist behind counter -->
  <circle cx="255" cy="145" r="22" fill="#f5d0b5"/>
  <rect x="233" y="170" width="44" height="58" rx="10" fill="#7c3aed"/>
  <!-- Visitor standing in front -->
  <circle cx="430" cy="136" r="23" fill="#eab38f"/>
  <rect x="406" y="162" width="48" height="78" rx="10" fill="#334155"/>
  <rect x="412" y="240" width="15" height="55" fill="#0f172a"/>
  <rect x="433" y="240" width="15" height="55" fill="#0f172a"/>
  <!-- Counter desk -->
  <rect x="120" y="210" width="260" height="75" rx="6" fill="#0f766e"/>
  <rect x="150" y="185" width="46" height="25" fill="#334155"/>
  <!-- Document handed across counter -->
  <rect x="330" y="176" width="32" height="22" fill="#ffffff" stroke="#2563eb" stroke-width="2"/>
  <line x1="278" y1="186" x2="332" y2="186" stroke="#f5d0b5" stroke-width="8" stroke-linecap="round"/>
  <line x1="408" y1="184" x2="362" y2="186" stroke="#eab38f" stroke-width="8" stroke-linecap="round"/>
</svg>`;

const SEED_SETS = [
  // ================= PART 1: PHOTOGRAPHS =================
  {
    id: 'toeic-p1-1',
    part: 1,
    title: 'Part 1 · Đề 1 — Phòng họp & Trình bày biểu đồ',
    topic: 'Office & Meetings',
    difficulty: '500+',
    sceneSvg: SVG_MEETING,
    audioScript: [
      { speaker: 'Narrator', text: 'Look at the picture. Choose the statement that best describes what you see.', translationVi: 'Nhìn vào bức tranh và chọn câu mô tả chính xác nhất.' },
      { speaker: 'Option A', text: 'A. A woman is pointing at a chart on the wall.', translationVi: 'A. Một người phụ nữ đang chỉ vào biểu đồ trên tường.' },
      { speaker: 'Option B', text: 'B. All the seats around the conference table are unoccupied.', translationVi: 'B. Tất cả ghế quanh bàn họp đều đang trống.' },
      { speaker: 'Option C', text: 'C. The presenters are moving a whiteboard out of the room.', translationVi: 'C. Người thuyết trình đang di chuyển bảng trắng ra khỏi phòng.' },
      { speaker: 'Option D', text: 'D. People are shaking hands near the doorway.', translationVi: 'D. Mọi người đang bắt tay gần cửa ra vào.' },
    ],
    questions: [
      {
        id: 'p1-1-q1',
        number: 1,
        prompt: 'Nghe 4 câu mô tả (A, B, C, D) và chọn đáp án đúng với bức tranh:',
        options: ['(A)', '(B)', '(C)', '(D)'],
        correctIndex: 0,
        explanationVi: 'Đáp án A đúng: "A woman is pointing at a chart on the wall." (B sai vì có 2 người ngồi ở bàn; C & D mô tả hành động không có trong ảnh).',
      },
    ],
  },
  {
    id: 'toeic-p1-2',
    part: 1,
    title: 'Part 1 · Đề 2 — Kho hàng & Kiểm kê (Logistics)',
    topic: 'Warehouse & Logistics',
    difficulty: '650+',
    sceneSvg: SVG_WAREHOUSE,
    audioScript: [
      { speaker: 'Option A', text: 'A. Cardboard boxes have been stacked on metal shelves.', translationVi: 'A. Các thùng carton đã được xếp trên kệ kim loại.' },
      { speaker: 'Option B', text: 'B. A worker is loading luggage onto a delivery truck.', translationVi: 'B. Một công nhân đang chất hành lý lên xe tải giao hàng.' },
      { speaker: 'Option C', text: 'C. Several employees are sweeping the warehouse floor.', translationVi: 'C. Nhiều nhân viên đang quét sàn kho.' },
      { speaker: 'Option D', text: 'D. The storage shelves are completely empty.', translationVi: 'D. Các kệ chứa hàng hoàn toàn trống rỗng.' },
    ],
    questions: [
      {
        id: 'p1-2-q1',
        number: 2,
        prompt: 'Nghe 4 câu mô tả (A, B, C, D) và chọn đáp án đúng với bức tranh:',
        options: ['(A)', '(B)', '(C)', '(D)'],
        correctIndex: 0,
        explanationVi: 'Đáp án A đúng cấu trúc bị động trạng thái "have been stacked on shelves" (đã được xếp trên kệ). Lưu ý bẫy thì bị động hiện tại hoàn thành thường gặp ở Part 1!',
      },
    ],
  },
  {
    id: 'toeic-p1-3',
    part: 1,
    title: 'Part 1 · Đề 3 — Quán cà phê ngoài trời',
    topic: 'Public Spaces',
    difficulty: '650+',
    sceneSvg: SVG_CAFE,
    audioScript: [
      { speaker: 'Option A', text: 'A. Customers are dining at an outdoor patio.', translationVi: 'A. Khách hàng đang dùng bữa ở sân hiên ngoài trời.' },
      { speaker: 'Option B', text: 'B. Umbrellas have been set up over the outdoor tables.', translationVi: 'B. Những chiếc ô đã được dựng lên trên các bàn ngoài trời.' },
      { speaker: 'Option C', text: 'C. A waiter is folding tablecloths by the entrance.', translationVi: 'C. Một phục vụ đang gấp khăn trải bàn gần lối vào.' },
      { speaker: 'Option D', text: 'D. Chairs are being stacked against the glass window.', translationVi: 'D. Ghế đang được xếp chồng dựa vào cửa kính.' },
    ],
    questions: [
      {
        id: 'p1-3-q1',
        number: 3,
        prompt: 'Nghe 4 câu mô tả (A, B, C, D) và chọn đáp án đúng với bức tranh:',
        options: ['(A)', '(B)', '(C)', '(D)'],
        correctIndex: 1,
        explanationVi: 'Đáp án B đúng! Mẹo Part 1: Tranh KHÔNG CÓ NGƯỜI thì loại ngay các câu có "Customers / waiter / are being stacked" (thì tiếp diễn có tác nhân người).',
      },
    ],
  },
  {
    id: 'toeic-p1-4',
    part: 1,
    title: 'Part 1 · Đề 4 — Quầy lễ tân văn phòng',
    topic: 'Reception & Office',
    difficulty: '500+',
    sceneSvg: SVG_RECEPTION,
    audioScript: [
      { speaker: 'Option A', text: 'A. A visitor is signing a poster on the wall.', translationVi: 'A. Một vị khách đang ký tên lên áp phích trên tường.' },
      { speaker: 'Option B', text: 'B. The reception desk is unattended.', translationVi: 'B. Quầy lễ tân không có người trực.' },
      { speaker: 'Option C', text: 'C. A receptionist is handing a document across the counter.', translationVi: 'C. Một nhân viên lễ tân đang đưa tài liệu qua quầy.' },
      { speaker: 'Option D', text: 'D. Two people are carrying boxes up the stairs.', translationVi: 'D. Hai người đang khiêng thùng lên cầu thang.' },
    ],
    questions: [
      {
        id: 'p1-4-q1',
        number: 4,
        prompt: 'Nghe 4 câu mô tả (A, B, C, D) và chọn đáp án đúng với bức tranh:',
        options: ['(A)', '(B)', '(C)', '(D)'],
        correctIndex: 2,
        explanationVi: 'Đáp án C đúng: "handing a document across the counter" (trao tài liệu qua quầy). B sai vì có nhân viên lễ tân đang trực.',
      },
    ],
  },

  // ================= PART 2: QUESTION - RESPONSE =================
  {
    id: 'toeic-p2-1',
    part: 2,
    title: 'Part 2 · Bộ 1 — Câu hỏi Wh- & Bẫy đồng âm (5 câu)',
    topic: 'Wh-Questions & Workplace',
    difficulty: '650+',
    audioScript: [
      { speaker: 'Q7', text: 'Question 7: When will the new marketing interns start their orientation?', translationVi: 'Khi nào các thực tập sinh marketing mới bắt đầu buổi định hướng?' },
      { speaker: 'Q7-A', text: 'A. In the third-floor conference room.', translationVi: 'A. Ở phòng họp tầng 3. (Bẫy nơi chốn cho câu hỏi When)' },
      { speaker: 'Q7-B', text: 'B. Next Monday morning at nine.', translationVi: 'B. Sáng thứ Hai tuần tới lúc 9 giờ.' },
      { speaker: 'Q7-C', text: 'C. Yes, the orientation was very helpful.', translationVi: 'C. Vâng, buổi định hướng rất hữu ích. (Bẫy Yes/No cho câu hỏi Wh-)' },
      { speaker: 'Q8', text: 'Question 8: Who is responsible for approving travel expense reports?', translationVi: 'Ai chịu trách nhiệm duyệt báo cáo chi phí công tác?' },
      { speaker: 'Q8-A', text: 'A. The flight leaves at noon.', translationVi: 'A. Chuyến bay cất cánh lúc trưa.' },
      { speaker: 'Q8-B', text: 'B. About two hundred dollars.', translationVi: 'B. Khoảng hai trăm đô la.' },
      { speaker: 'Q8-C', text: 'C. Ms. Watanabe in the accounting department.', translationVi: 'C. Cô Watanabe ở phòng kế toán.' },
      { speaker: 'Q9', text: 'Question 9: Where should I store these extra printer cartridges?', translationVi: 'Tôi nên cất mấy hộp mực máy in dự phòng này ở đâu?' },
      { speaker: 'Q9-A', text: 'A. Put them in the supply closet next to the copy machine.', translationVi: 'A. Để chúng vào tủ văn phòng phẩm cạnh máy photocopy.' },
      { speaker: 'Q9-B', text: 'B. The store closes at seven o clock.', translationVi: 'B. Cửa hàng đóng cửa lúc 7 giờ. (Bẫy đồng âm store động từ / danh từ)' },
      { speaker: 'Q9-C', text: 'C. We printed fifty copies already.', translationVi: 'C. Chúng ta đã in 50 bản rồi.' },
      { speaker: 'Q10', text: 'Question 10: Why was the shipment from Busan delayed?', translationVi: 'Tại sao lô hàng từ Busan bị trễ?' },
      { speaker: 'Q10-A', text: 'A. Due to severe weather at the port.', translationVi: 'A. Do thời tiết xấu tại cảng.' },
      { speaker: 'Q10-B', text: 'B. By express air mail.', translationVi: 'B. Bằng đường hàng không chuyển phát nhanh.' },
      { speaker: 'Q10-C', text: 'C. It weighs around twelve kilograms.', translationVi: 'C. Nó nặng khoảng 12 kg.' },
      { speaker: 'Q11', text: 'Question 11: How long does it take to update the payroll software?', translationVi: 'Cập nhật phần mềm tính lương mất bao lâu?' },
      { speaker: 'Q11-A', text: 'A. Usually no more than twenty minutes.', translationVi: 'A. Thường không quá 20 phút.' },
      { speaker: 'Q11-B', text: 'B. Three meters long.', translationVi: 'B. Dài ba mét. (Bẫy nghĩa chiều dài cho How long hỏi thời gian)' },
      { speaker: 'Q11-C', text: 'C. You can pay by credit card.', translationVi: 'C. Bạn có thể trả bằng thẻ tín dụng.' },
    ],
    questions: [
      { id: 'p2-1-q7', number: 7, prompt: 'Question 7 (When...?) — Chọn câu hồi đáp phù hợp:', options: ['(A)', '(B)', '(C)'], correctIndex: 1, explanationVi: 'Câu hỏi When → trả lời mốc thời gian: "Next Monday morning at nine." (A là nơi chốn, C trả lời Yes/No sai dạng).' },
      { id: 'p2-1-q8', number: 8, prompt: 'Question 8 (Who...?) — Chọn câu hồi đáp phù hợp:', options: ['(A)', '(B)', '(C)'], correctIndex: 2, explanationVi: 'Câu hỏi Who → trả lời tên người / bộ phận: "Ms. Watanabe in the accounting department."' },
      { id: 'p2-1-q9', number: 9, prompt: 'Question 9 (Where...?) — Chọn câu hồi đáp phù hợp:', options: ['(A)', '(B)', '(C)'], correctIndex: 0, explanationVi: 'Câu hỏi Where → vị trí "in the supply closet". Chú ý bẫy lặp từ "store" (cất trữ vs cửa hàng) ở câu B.' },
      { id: 'p2-1-q10', number: 10, prompt: 'Question 10 (Why...?) — Chọn câu hồi đáp phù hợp:', options: ['(A)', '(B)', '(C)'], correctIndex: 0, explanationVi: 'Câu hỏi Why → lý do dùng "Due to severe weather at the port."' },
      { id: 'p2-1-q11', number: 11, prompt: 'Question 11 (How long...?) — Chọn câu hồi đáp phù hợp:', options: ['(A)', '(B)', '(C)'], correctIndex: 0, explanationVi: 'How long + take hỏi thời lượng → "Usually no more than twenty minutes." Bẫy B là "Three meters long".' },
    ],
  },
  {
    id: 'toeic-p2-2',
    part: 2,
    title: 'Part 2 · Bộ 2 — Câu hỏi Yes/No, Lựa chọn & Trả lời gián tiếp (5 câu)',
    topic: 'Indirect Answers (800+)',
    difficulty: '800+',
    audioScript: [
      { speaker: 'Q12', text: 'Question 12: Would you like to meet in the morning or after lunch?', translationVi: 'Bạn muốn họp vào buổi sáng hay sau bữa trưa?' },
      { speaker: 'Q12-A', text: 'A. Yes, I would love to.', translationVi: 'A. Vâng, tôi rất thích. (Sai: câu hỏi lựa chọn A or B không trả lời Yes/No)' },
      { speaker: 'Q12-B', text: 'B. Either time works for me.', translationVi: 'B. Giờ nào cũng tiện cho tôi.' },
      { speaker: 'Q12-C', text: 'C. At the cafeteria downstairs.', translationVi: 'C. Ở căng tin tầng dưới.' },
      { speaker: 'Q13', text: 'Question 13: Has the client signed the revised contract yet?', translationVi: 'Khách hàng đã ký hợp đồng sửa đổi chưa?' },
      { speaker: 'Q13-A', text: 'A. You had better check with David.', translationVi: 'A. Bạn nên hỏi lại David xem. (Câu trả lời gián tiếp kinh điển TOEIC!)' },
      { speaker: 'Q13-B', text: 'B. The design looks very modern.', translationVi: 'B. Thiết kế trông rất hiện đại. (Bẫy đồng âm signed / design)' },
      { speaker: 'Q13-C', text: 'C. On the bottom line.', translationVi: 'C. Ở dòng cuối cùng.' },
      { speaker: 'Q14', text: 'Question 14: Could you send me the quarterly budget spreadsheet?', translationVi: 'Bạn gửi giúp tôi bảng tính ngân sách quý được không?' },
      { speaker: 'Q14-A', text: 'A. I will email it to you right away.', translationVi: 'A. Tôi sẽ gửi email cho bạn ngay lập tức.' },
      { speaker: 'Q14-B', text: 'B. It was sent by courier yesterday.', translationVi: 'B. Nó được gửi chuyển phát nhanh hôm qua.' },
      { speaker: 'Q14-C', text: 'C. A quarter of the staff attended.', translationVi: 'C. Một phần tư nhân viên tham dự. (Bẫy lặp âm quarterly / quarter)' },
      { speaker: 'Q15', text: 'Question 15: The air conditioner in the lobby is broken again, isn’t it?', translationVi: 'Điều hòa ở sảnh lại hỏng nữa rồi phải không?' },
      { speaker: 'Q15-A', text: 'A. No, the technician fixed it this morning.', translationVi: 'A. Không, kỹ thuật viên đã sửa sáng nay rồi.' },
      { speaker: 'Q15-B', text: 'B. Please lock the front door.', translationVi: 'B. Vui lòng khóa cửa trước.' },
      { speaker: 'Q15-C', text: 'C. We broke the sales record.', translationVi: 'C. Chúng ta đã phá kỷ lục doanh số. (Bẫy broken / broke)' },
      { speaker: 'Q16', text: 'Question 16: Do you know if the shuttle bus stops near Central Station?', translationVi: 'Bạn có biết xe buýt trung chuyển có dừng gần Ga Trung tâm không?' },
      { speaker: 'Q16-A', text: 'A. I bought a monthly pass.', translationVi: 'A. Tôi đã mua vé tháng.' },
      { speaker: 'Q16-B', text: 'B. Let me look at the route map on my phone.', translationVi: 'B. Để tôi xem bản đồ tuyến trên điện thoại nhé.' },
      { speaker: 'Q16-C', text: 'C. The bus driver was very polite.', translationVi: 'C. Tài xế xe buýt rất lịch sự.' },
    ],
    questions: [
      { id: 'p2-2-q12', number: 12, prompt: 'Question 12 (Choice: morning or after lunch?)', options: ['(A)', '(B)', '(C)'], correctIndex: 1, explanationVi: 'Câu hỏi lựa chọn (or) không trả lời Yes/No; "Either time works for me" (giờ nào cũng được) là đáp án chuẩn.' },
      { id: 'p2-2-q13', number: 13, prompt: 'Question 13 (Has the client signed...?)', options: ['(A)', '(B)', '(C)'], correctIndex: 0, explanationVi: 'Câu trả lời gián tiếp "You had better check with David" rất hay ra ở mức 750+. B dính bẫy phát âm signed/design.' },
      { id: 'p2-2-q14', number: 14, prompt: 'Question 14 (Polite request: Could you send...?)', options: ['(A)', '(B)', '(C)'], correctIndex: 0, explanationVi: 'Đề nghị lịch sự Could you... → đồng ý thực hiện ngay: "I will email it to you right away."' },
      { id: 'p2-2-q15', number: 15, prompt: 'Question 15 (Tag question: ...broken again, isn’t it?)', options: ['(A)', '(B)', '(C)'], correctIndex: 0, explanationVi: 'A phản hồi trực tiếp: "No, the technician fixed it this morning." C bẫy từ broke/broken.' },
      { id: 'p2-2-q16', number: 16, prompt: 'Question 16 (Indirect question: Do you know if...?)', options: ['(A)', '(B)', '(C)'], correctIndex: 1, explanationVi: 'Đáp án gián tiếp tự nhiên: "Let me look at the route map on my phone."' },
    ],
  },

  // ================= PART 3: CONVERSATIONS =================
  {
    id: 'toeic-p3-1',
    part: 3,
    title: 'Part 3 · Hội thoại 1 — Thẻ nhân viên & Onboarding',
    topic: 'HR & Onboarding',
    difficulty: '650+',
    audioScript: [
      { speaker: 'Woman', text: 'Excuse me, I just started in the accounting department today, and my security badge is not opening the door to the fourth floor.', translationVi: 'Xin lỗi, tôi mới bắt đầu làm ở phòng kế toán hôm nay, nhưng thẻ an ninh của tôi không mở được cửa tầng 4.' },
      { speaker: 'Man', text: 'Welcome aboard! New employee badges sometimes take a few hours to sync with the building system. Let me check your name on our HR onboarding list.', translationVi: 'Chào mừng gia nhập! Thẻ nhân viên mới đôi khi mất vài giờ để đồng bộ với hệ thống tòa nhà. Để tôi kiểm tra tên bạn trên danh sách hội nhập nhân sự.' },
      { speaker: 'Woman', text: 'Thanks. It is Rachel Lin. I have a training session with my supervisor at eleven o clock.', translationVi: 'Cảm ơn. Tên tôi là Rachel Lin. Tôi có buổi đào tạo với quản lý lúc 11 giờ.' },
      { speaker: 'Man', text: 'I see your record here. I will activate your access immediately, and I can also issue you a temporary parking pass if you drove today.', translationVi: 'Tôi thấy hồ sơ của bạn đây rồi. Tôi sẽ kích hoạt quyền ra vào ngay lập tức, và cũng có thể cấp thẻ gửi xe tạm thời nếu hôm nay bạn lái xe.' },
    ],
    questions: [
      {
        id: 'p3-1-q32',
        number: 32,
        prompt: 'What problem does the woman mention?',
        options: [
          'She lost her employee handbook.',
          'Her security badge cannot unlock a floor door.',
          'She is late for a client interview.',
          'Her office computer will not turn on.',
        ],
        correctIndex: 1,
        explanationVi: 'Người phụ nữ nói: "my security badge is not opening the door to the fourth floor."',
      },
      {
        id: 'p3-1-q33',
        number: 33,
        prompt: 'What is scheduled for eleven o clock?',
        options: [
          'A team lunch',
          'A parking inspection',
          'A training session with her supervisor',
          'A software installation',
        ],
        correctIndex: 2,
        explanationVi: 'Cô ấy nói rõ: "I have a training session with my supervisor at eleven o clock."',
      },
      {
        id: 'p3-1-q34',
        number: 34,
        prompt: 'What else does the man offer to give the woman?',
        options: [
          'A temporary parking pass',
          'A map of the cafeteria',
          'A new laptop charger',
          'An extra office key',
        ],
        correctIndex: 0,
        explanationVi: 'Người đàn ông đề nghị ở cuối đoạn: "I can also issue you a temporary parking pass if you drove today."',
      },
    ],
  },
  {
    id: 'toeic-p3-2',
    part: 3,
    title: 'Part 3 · Hội thoại 2 — Đổi phòng họp (Có bảng biểu Graphic)',
    topic: 'Office Scheduling (Graphic)',
    difficulty: '800+',
    visualTable: {
      title: 'Conference Room Schedule — Thursday Afternoon',
      headers: ['Room', 'Capacity', '1:00–2:00 PM', '2:00–3:30 PM'],
      rows: [
        ['Oak Room', '10 people', 'Available', 'HR Interviews'],
        ['Maple Room', '25 people', 'Marketing Review', 'Available'],
        ['Cedar Room', '15 people', 'Projector Repair', 'Projector Repair'],
        ['Pine Room', '40 people', 'Board Meeting', 'Board Meeting'],
      ],
    },
    audioScript: [
      { speaker: 'Man', text: 'Hi Elena, we need to move our two o clock product demo because twenty-two clients confirmed attendance, and our original room is too small.', translationVi: 'Chào Elena, chúng ta cần đổi phòng cho buổi demo sản phẩm lúc 2 giờ vì 22 khách hàng xác nhận tham dự, còn phòng ban đầu quá nhỏ.' },
      { speaker: 'Woman', text: 'Let me check Thursday afternoon’s room schedule. Cedar Room is closed for projector repair, and Pine Room is booked by the board all afternoon.', translationVi: 'Để tôi xem lịch phòng chiều thứ Năm. Phòng Cedar đang đóng để sửa máy chiếu, còn phòng Pine bị hội đồng quản trị đặt cả chiều.' },
      { speaker: 'Man', text: 'What about the room that holds twenty-five people? Is it open at two o clock?', translationVi: 'Thế còn phòng chứa được 25 người thì sao? Lúc 2 giờ có trống không?' },
      { speaker: 'Woman', text: 'Yes! Marketing finishes right at two. I will reserve it for us now and ask facilities to bring extra bottled water.', translationVi: 'Có! Nhóm Marketing kết thúc đúng 2 giờ. Tôi sẽ đặt phòng đó ngay bây giờ và nhờ bộ phận cơ sở vật chất mang thêm nước đóng chai.' },
    ],
    questions: [
      {
        id: 'p3-2-q35',
        number: 35,
        prompt: 'Why do the speakers need to change rooms?',
        options: [
          'The air conditioning stopped working.',
          'More clients are attending than the original room can hold.',
          'The marketing team double-booked the room.',
          'The client asked to meet online instead.',
        ],
        correctIndex: 1,
        explanationVi: 'Người đàn ông nói: "twenty-two clients confirmed attendance, and our original room is too small."',
      },
      {
        id: 'p3-2-q36',
        number: 36,
        prompt: 'Look at the graphic. Which room will the speakers reserve?',
        options: ['Oak Room', 'Maple Room', 'Cedar Room', 'Pine Room'],
        correctIndex: 1,
        explanationVi: 'Đối chiếu bảng: Maple Room có sức chứa 25 người (đủ cho 22 khách) và trống (Available) khung 2:00–3:30 PM sau khi Marketing Review xong lúc 2:00.',
      },
      {
        id: 'p3-2-q37',
        number: 37,
        prompt: 'What will the woman ask facilities to provide?',
        options: ['Extra chairs', 'A replacement projector', 'Extra bottled water', 'Printed handouts'],
        correctIndex: 2,
        explanationVi: 'Câu cuối: "ask facilities to bring extra bottled water."',
      },
    ],
  },

  // ================= PART 4: SHORT TALKS =================
  {
    id: 'toeic-p4-1',
    part: 4,
    title: 'Part 4 · Bài nói 1 — Tin nhắn thoại về Hóa đơn (Voicemail)',
    topic: 'Accounting & Billing',
    difficulty: '650+',
    audioScript: [
      { speaker: 'Speaker', text: 'Hello, this is Marcus Chen calling from Apex Office Supplies for Ms. Alvarez. I am calling regarding invoice number four-zero-eight for your recent delivery of ergonomic desk chairs.', translationVi: 'Xin chào, tôi là Marcus Chen gọi từ Apex Office Supplies cho cô Alvarez. Tôi gọi về hóa đơn số 408 cho đợt giao ghế văn phòng công thái học gần đây.' },
      { speaker: 'Speaker', text: 'Our billing system accidentally charged your company for twelve chairs instead of the ten chairs you actually ordered and received. I have already canceled the original invoice and emailed you a corrected copy with the updated total.', translationVi: 'Hệ thống thanh toán của chúng tôi vô tình tính phí công ty cô 12 chiếc ghế thay vì 10 chiếc cô thực sự đặt và nhận. Tôi đã hủy hóa đơn cũ và gửi email bản chỉnh sửa với tổng tiền mới.' },
      { speaker: 'Speaker', text: 'Because of this mistake, we have also extended your payment deadline by two additional weeks to the end of next month. Please call me back at extension three-one-five if you have any questions.', translationVi: 'Vì sai sót này, chúng tôi cũng gia hạn hạn thanh toán thêm 2 tuần tới cuối tháng sau. Vui lòng gọi lại cho tôi ở số máy lẻ 315 nếu có bất kỳ câu hỏi nào.' },
    ],
    questions: [
      {
        id: 'p4-1-q71',
        number: 71,
        prompt: 'Why is the speaker calling Ms. Alvarez?',
        options: [
          'To confirm a delivery address',
          'To apologize for a billing error on an invoice',
          'To promote a new line of office desks',
          'To request an immediate overdue payment',
        ],
        correctIndex: 1,
        explanationVi: 'Người gọi báo lỗi tính sai số lượng ghế trên hóa đơn 408 (tính 12 thay vì 10 chiếc) và đã gửi lại hóa đơn đúng.',
      },
      {
        id: 'p4-1-q72',
        number: 72,
        prompt: 'How many chairs did Ms. Alvarez’s company actually receive?',
        options: ['Eight', 'Ten', 'Twelve', 'Fifteen'],
        correctIndex: 1,
        explanationVi: 'Bài nghe nêu rõ: "instead of the ten chairs you actually ordered and received."',
      },
      {
        id: 'p4-1-q73',
        number: 73,
        prompt: 'What compensation does Apex Office Supplies offer for the error?',
        options: [
          'Two free chairs',
          'A twenty percent discount',
          'A two-week extension on the payment deadline',
          'Free assembly service',
        ],
        correctIndex: 2,
        explanationVi: '"extended your payment deadline by two additional weeks to the end of next month."',
      },
    ],
  },
  {
    id: 'toeic-p4-2',
    part: 4,
    title: 'Part 4 · Bài nói 2 — Thông báo Hội nghị (Có sơ đồ tầng)',
    topic: 'Event Announcement (Graphic)',
    difficulty: '800+',
    visualTable: {
      title: 'TechConnect Annual Summit — Venue Directory',
      headers: ['Floor', 'Hall / Room', 'Event'],
      rows: [
        ['Floor 1', 'Grand Lobby', 'Registration & Coffee Bar'],
        ['Floor 2', 'Horizon Hall', 'Keynote Speech (9:30 AM)'],
        ['Floor 3', 'Studio A', 'AI Workshop (Moved!)'],
        ['Floor 4', 'Sky Terrace', 'Networking Lunch (12:30 PM)'],
      ],
    },
    audioScript: [
      { speaker: 'Speaker', text: 'Good morning, attendees, and welcome to the TechConnect Annual Summit. Before our opening keynote begins at nine-thirty, please take note of one quick room change.', translationVi: 'Chào buổi sáng các đại biểu, chào mừng đến với Hội nghị TechConnect thường niên. Trước khi bài phát biểu khai mạc bắt đầu lúc 9:30, xin lưu ý một thay đổi phòng nhanh.' },
      { speaker: 'Speaker', text: 'Because over one hundred guests signed up for the afternoon AI Workshop, we have moved it out of Studio A to a much larger space on the second floor, right where this morning’s keynote will take place.', translationVi: 'Vì hơn 100 khách đăng ký hội thảo AI buổi chiều, chúng tôi đã chuyển nó từ Studio A sang không gian lớn hơn nhiều ở tầng 2, ngay tại nơi diễn ra bài phát biểu khai mạc sáng nay.' },
      { speaker: 'Speaker', text: 'Also, please remember to pick up your printed meal voucher at the registration desk before heading up to the Sky Terrace for lunch at twelve-thirty.', translationVi: 'Ngoài ra, xin nhớ nhận phiếu ăn in sẵn tại bàn đăng ký trước khi lên Sky Terrace ăn trưa lúc 12:30.' },
    ],
    questions: [
      {
        id: 'p4-2-q74',
        number: 74,
        prompt: 'Why was the AI Workshop relocated?',
        options: [
          'The audio equipment in Studio A failed.',
          'More people registered than expected.',
          'The keynote speaker arrived late.',
          'Lunch is being served in Studio A.',
        ],
        correctIndex: 1,
        explanationVi: '"Because over one hundred guests signed up for the afternoon AI Workshop, we have moved it... to a much larger space."',
      },
      {
        id: 'p4-2-q75',
        number: 75,
        prompt: 'Look at the graphic. Where will the AI Workshop now be held?',
        options: ['Grand Lobby', 'Horizon Hall', 'Studio A', 'Sky Terrace'],
        correctIndex: 1,
        explanationVi: 'Bài nói cho biết hội thảo chuyển sang nơi tổ chức keynote tầng 2 → tra bảng là "Horizon Hall".',
      },
      {
        id: 'p4-2-q76',
        number: 76,
        prompt: 'What are attendees reminded to collect before lunch?',
        options: ['A conference tote bag', 'A printed meal voucher', 'A parking validation ticket', 'A workshop workbook'],
        correctIndex: 1,
        explanationVi: '"remember to pick up your printed meal voucher at the registration desk".',
      },
    ],
  },

  // ================= PART 5: INCOMPLETE SENTENCES =================
  {
    id: 'toeic-p5-1',
    part: 5,
    title: 'Part 5 · Bộ 1 — Từ loại (Noun / Verb / Adj / Adv) & Thì',
    topic: 'Grammar — Word Forms & Tenses',
    difficulty: '500+',
    questions: [
      {
        id: 'p5-1-q101',
        number: 101,
        prompt: 'All applicants must submit a completed application form along with proof of their academic _____.',
        options: ['qualify', 'qualified', 'qualifications', 'qualifying'],
        correctIndex: 2,
        grammarTag: 'Noun (Danh từ)',
        explanationVi: 'Sau tính từ sở hữu "their" + tính từ "academic" cần một danh từ → "qualifications" (bằng cấp/trình độ chuyên môn).',
      },
      {
        id: 'p5-1-q102',
        number: 102,
        prompt: 'The logistics manager reviewed the shipping schedule _____ to prevent delays during the holiday rush.',
        options: ['careful', 'carefully', 'carefulness', 'caring'],
        correctIndex: 1,
        grammarTag: 'Adverb (Trạng từ)',
        explanationVi: 'Cần trạng từ bổ nghĩa cho động từ "reviewed" (xem xét một cách cẩn thận) → "carefully".',
      },
      {
        id: 'p5-1-q103',
        number: 103,
        prompt: 'By the time the CEO arrives tomorrow morning, the IT staff _____ upgrading the main database server.',
        options: ['complete', 'completed', 'will have completed', 'are completing'],
        correctIndex: 2,
        grammarTag: 'Future Perfect (Tương lai hoàn thành)',
        explanationVi: 'Cấu trúc "By the time + S + V (hiện tại đơn), S + will have + V3/ed" diễn tả hành động hoàn tất trước một mốc tương lai.',
      },
      {
        id: 'p5-1-q104',
        number: 104,
        prompt: 'Ms. Park’s proposal offered a highly _____ solution for reducing packaging expenses.',
        options: ['innovate', 'innovation', 'innovative', 'innovatively'],
        correctIndex: 2,
        grammarTag: 'Adjective (Tính từ)',
        explanationVi: 'Cụm danh từ: "a + adv (highly) + ADJ + N (solution)" → cần tính từ "innovative" (sáng tạo, đổi mới).',
      },
      {
        id: 'p5-1-q105',
        number: 105,
        prompt: 'Since joining the marketing division in 2023, Mr. Pham _____ three award-winning digital campaigns.',
        options: ['leads', 'led', 'has led', 'will lead'],
        correctIndex: 2,
        grammarTag: 'Present Perfect (Hiện tại hoàn thành)',
        explanationVi: 'Dấu hiệu "Since + mốc thời gian quá khứ (2023)" → dùng thì Hiện tại hoàn thành "has led".',
      },
      {
        id: 'p5-1-q106',
        number: 106,
        prompt: 'Customer satisfaction ratings rose _____ after the support desk introduced 24-hour live chat.',
        options: ['significant', 'significance', 'significantly', 'signify'],
        correctIndex: 2,
        grammarTag: 'Adverb (Trạng từ)',
        explanationVi: 'Sau nội động từ "rose" (tăng lên) cần trạng từ chỉ mức độ → "significantly" (một cách đáng kể).',
      },
    ],
  },
  {
    id: 'toeic-p5-2',
    part: 5,
    title: 'Part 5 · Bộ 2 — Gerund/To-V, Bị động (Passive) & Giới từ',
    topic: 'Grammar — Gerund, Passive & Prepositions',
    difficulty: '650+',
    questions: [
      {
        id: 'p5-2-q107',
        number: 107,
        prompt: 'The human resources team is considering _____ an automated onboarding portal next quarter.',
        options: ['implement', 'to implement', 'implementing', 'implemented'],
        correctIndex: 2,
        grammarTag: 'Gerund (V-ing)',
        explanationVi: 'Động từ "consider + V-ing" (cân nhắc làm gì) → "implementing".',
      },
      {
        id: 'p5-2-q108',
        number: 108,
        prompt: 'All approved travel expenses will _____ directly to the employee’s bank account within ten business days.',
        options: ['reimburse', 'be reimbursed', 'reimbursing', 'have reimbursed'],
        correctIndex: 1,
        grammarTag: 'Passive Voice (Bị động)',
        explanationVi: 'Chủ ngữ vật "travel expenses" (chi phí công tác) phải ĐƯỢC hoàn trả → bị động tương lai đơn "will be reimbursed".',
      },
      {
        id: 'p5-2-q109',
        number: 109,
        prompt: 'Employees are reminded _____ their workstations before leaving the building at the end of the day.',
        options: ['lock', 'locking', 'to lock', 'locked'],
        correctIndex: 2,
        grammarTag: 'To-Infinitive',
        explanationVi: 'Cấu trúc "remind sb to V" (nhắc ai làm gì), ở thể bị động là "be reminded to V" → "to lock".',
      },
      {
        id: 'p5-2-q110',
        number: 110,
        prompt: '_____ the heavy snowfall, the regional sales conference proceeded on schedule.',
        options: ['Although', 'Despite', 'Because', 'However'],
        correctIndex: 1,
        grammarTag: 'Preposition vs Conjunction',
        explanationVi: 'Sau chỗ trống là cụm danh từ "the heavy snowfall" (không có động từ chia thì) và mang nghĩa tương phản → dùng giới từ "Despite".',
      },
      {
        id: 'p5-2-q111',
        number: 111,
        prompt: 'The revised safety handbook must be distributed _____ all warehouse technicians by Friday.',
        options: ['to', 'at', 'of', 'between'],
        correctIndex: 0,
        grammarTag: 'Preposition (Collocation)',
        explanationVi: 'Cụm cố định: "distribute sth to sb" (phân phát cái gì cho ai).',
      },
      {
        id: 'p5-2-q112',
        number: 112,
        prompt: 'Thank you for _____ us promptly about the damaged items in your recent shipment.',
        options: ['notify', 'notifying', 'notification', 'notified'],
        correctIndex: 1,
        grammarTag: 'Preposition + V-ing',
        explanationVi: 'Sau giới từ "for" + có tân ngữ "us" ngay phía sau → dùng danh động từ "notifying".',
      },
    ],
  },
  {
    id: 'toeic-p5-3',
    part: 5,
    title: 'Part 5 · Bộ 3 — Từ vựng kinh doanh (HR, Accounting, Marketing)',
    topic: 'Business Vocabulary (800+)',
    difficulty: '800+',
    questions: [
      {
        id: 'p5-3-q113',
        number: 113,
        prompt: 'Full-time staff members become _____ for annual tuition assistance after completing one year of service.',
        options: ['eligible', 'portable', 'durable', 'affordable'],
        correctIndex: 0,
        grammarTag: 'Vocabulary (HR)',
        explanationVi: '"be eligible for sth" = đủ điều kiện được hưởng cái gì (rất hay gặp trong TOEIC HR).',
      },
      {
        id: 'p5-3-q114',
        number: 114,
        prompt: 'Before launching the mobile app nationwide, the engineers ran an extensive trial to _____ any hidden bugs.',
        options: ['eliminate', 'accumulate', 'decorate', 'hesitate'],
        correctIndex: 0,
        grammarTag: 'Vocabulary (Tech/Operations)',
        explanationVi: '"eliminate" = loại bỏ (lỗi ẩn). accumulate (tích lũy), decorate (trang trí), hesitate (do dự).',
      },
      {
        id: 'p5-3-q115',
        number: 115,
        prompt: 'The accounting firm conducts an independent _____ of our financial records at the close of every fiscal year.',
        options: ['itinerary', 'audit', 'brochure', 'warranty'],
        correctIndex: 1,
        grammarTag: 'Vocabulary (Accounting)',
        explanationVi: '"conduct an audit" = tiến hành kiểm toán hồ sơ tài chính.',
      },
      {
        id: 'p5-3-q116',
        number: 116,
        prompt: 'Due to a sudden surge in online orders, the supplier requested a brief _____ of the delivery deadline.',
        options: ['extension', 'exhibition', 'permission', 'admission'],
        correctIndex: 0,
        grammarTag: 'Vocabulary (Logistics)',
        explanationVi: '"extension of the deadline" = sự gia hạn hạn chót.',
      },
      {
        id: 'p5-3-q117',
        number: 117,
        prompt: 'Ms. Morales was promoted to regional director in _____ of her exceptional leadership over the past five years.',
        options: ['recognition', 'subscription', 'prescription', 'interruption'],
        correctIndex: 0,
        grammarTag: 'Collocation (HR)',
        explanationVi: 'Cụm cố định TOEIC: "in recognition of" = nhằm ghi nhận / công nhận thành tích.',
      },
      {
        id: 'p5-3-q118',
        number: 118,
        prompt: 'To ensure accurate _____, every warehouse pallet is scanned twice before loading.',
        options: ['inventory', 'ingredient', 'inquiry', 'hospitality'],
        correctIndex: 0,
        grammarTag: 'Vocabulary (Warehouse)',
        explanationVi: '"accurate inventory" = kiểm kê hàng tồn kho chính xác.',
      },
    ],
  },

  // ================= PART 6: TEXT COMPLETION =================
  {
    id: 'toeic-p6-1',
    part: 6,
    title: 'Part 6 · Đoạn 1 — Thông báo phần mềm hoàn ứng (Internal Memo)',
    topic: 'Accounting & Office Policy',
    difficulty: '650+',
    passages: [
      {
        header: 'INTERNAL MEMORANDUM',
        title: 'Transition to CloudExpense Reimbursement Platform',
        body: `TO: All Corporate Employees
FROM: Accounting Department
DATE: April 14

Beginning May 1, our company will replace its paper-based expense forms with a new digital platform called CloudExpense. Under the updated workflow, staff members will simply take a photo of each receipt and upload it directly from their smartphone. This change is expected to [131] reimbursement processing times from three weeks to just five business days.

[132]. During these hands-on workshops, accounting specialists will walk you through creating an account, categorizing travel meals, and tracking approval status.

Please note that any paper receipts for April business travel must still be submitted under the old system [133] April 28. Any claims received after that date must be entered into CloudExpense instead.

We appreciate your [134] as we modernize our financial operations. If you encounter technical difficulties, contact the IT Help Desk at extension 204.`,
      },
    ],
    questions: [
      {
        id: 'p6-1-q131',
        number: 131,
        prompt: 'Chọn từ điền vào chỗ trống [131]:',
        options: ['shorten', 'lengthen', 'postpone', 'cancel'],
        correctIndex: 0,
        explanationVi: '"shorten ... from three weeks to just five business days" (rút ngắn thời gian xử lý từ 3 tuần xuống 5 ngày làm việc).',
      },
      {
        id: 'p6-1-q132',
        number: 132,
        prompt: 'Chọn câu điền vào chỗ trống [132] (Sentence Insertion):',
        options: [
          'The cafeteria menu will also be updated in May.',
          'Optional 30-minute training sessions will be held throughout next week.',
          'Paper receipts are no longer valid for tax audits.',
          'All employees must purchase a new company smartphone.',
        ],
        correctIndex: 1,
        explanationVi: 'Câu ngay sau [132] nhắc tới "During these hands-on workshops..." (Trong các buổi thực hành này) → câu [132] phải giới thiệu về các buổi đào tạo (training sessions).',
      },
      {
        id: 'p6-1-q133',
        number: 133,
        prompt: 'Chọn từ điền vào chỗ trống [133]:',
        options: ['until', 'by', 'during', 'since'],
        correctIndex: 1,
        explanationVi: '"submitted by April 28" = nộp chậm nhất là ngày 28/4 (hạn chót hoàn thành 1 hành động dùng "by", không dùng "until").',
      },
      {
        id: 'p6-1-q134',
        number: 134,
        prompt: 'Chọn từ điền vào chỗ trống [134]:',
        options: ['cooperate', 'cooperative', 'cooperation', 'cooperatively'],
        correctIndex: 2,
        grammarTag: 'Noun',
        explanationVi: 'Sau tính từ sở hữu "your" cần danh từ → "cooperation" (sự hợp tác).',
      },
    ],
  },
  {
    id: 'toeic-p6-2',
    part: 6,
    title: 'Part 6 · Đoạn 2 — Email ưu đãi khai trương lại cửa hàng',
    topic: 'Marketing & Customer Service',
    difficulty: '650+',
    passages: [
      {
        header: 'CUSTOMER NEWSLETTER',
        title: 'Grand Reopening of Harbor Bookshop',
        body: `Dear Valued Reader,

After two months of renovations, Harbor Bookshop is delighted to announce that our downtown branch will officially reopen this Saturday, June 6, at 9:00 AM. We have expanded our reading lounge and added a quiet study corner equipped with [135] power outlets and free Wi-Fi.

To celebrate our return, all loyalty members will receive a 20 percent discount on [136] purchases made throughout opening weekend. [137]. Simply present this email at the checkout counter to claim your complimentary beverage.

Moreover, local author Hannah Cho will visit the store on Sunday afternoon at 2:00 PM to read from her latest travel memoir and sign copies for guests. Seating for the reading is [138], so we encourage you to arrive at least fifteen minutes early.

Warm regards,
The Harbor Bookshop Team`,
      },
    ],
    questions: [
      {
        id: 'p6-2-q135',
        number: 135,
        prompt: 'Chọn từ điền vào chỗ trống [135]:',
        options: ['convenient', 'convenience', 'conveniently', 'convened'],
        correctIndex: 0,
        explanationVi: 'Trước cụm danh từ "power outlets" cần tính từ → "convenient" (tiện lợi).',
      },
      {
        id: 'p6-2-q136',
        number: 136,
        prompt: 'Chọn từ điền vào chỗ trống [136]:',
        options: ['entire', 'any', 'much', 'every'],
        correctIndex: 1,
        explanationVi: 'Danh từ số nhiều "purchases" → dùng "any" ("on any purchases" = bất kỳ đơn mua hàng nào). "every" đi với danh từ số ít.',
      },
      {
        id: 'p6-2-q137',
        number: 137,
        prompt: 'Chọn câu điền vào chỗ trống [137] (Sentence Insertion):',
        options: [
          'The bookshop was first founded in 1998.',
          'Our online store will remain closed for maintenance.',
          'In addition, the first fifty visitors each day will enjoy a free cup of specialty coffee.',
          'Customers are asked not to bring pets inside the lounge.',
        ],
        correctIndex: 2,
        explanationVi: 'Câu kế tiếp nói "claim your complimentary beverage" (nhận đồ uống miễn phí) → khớp hoàn hảo với "free cup of specialty coffee" ở câu C!',
      },
      {
        id: 'p6-2-q138',
        number: 138,
        prompt: 'Chọn từ điền vào chỗ trống [138]:',
        options: ['limited', 'unlimited', 'expired', 'crowding'],
        correctIndex: 0,
        explanationVi: '"Seating ... is limited, so we encourage you to arrive early" (chỗ ngồi có hạn nên hãy đến sớm).',
      },
    ],
  },

  // ================= PART 7: READING COMPREHENSION =================
  {
    id: 'toeic-p7-1',
    part: 7,
    title: 'Part 7 · Đoạn đơn — Tin nhắn nhóm (Text Message Chain)',
    topic: 'Marketing Launch Chat',
    difficulty: '650+',
    passages: [
      {
        header: 'TEAM CHAT — Q3 PRODUCT LAUNCH',
        title: 'Mobile App Campaign Coordination',
        body: `Linh Nguyen (9:14 AM): Hi everyone, the video agency just uploaded the final 30-second commercial for our SmartBudget app. Has anyone checked the Vietnamese and English subtitles yet?

Daniel Park (9:17 AM): I just watched the English version. The visuals look sharp, but the launch date on the closing screen still says October 10 instead of October 15.

Linh Nguyen (9:19 AM): Good catch! I will message the editor right away to fix that frame. Can they finish it before our press briefing tomorrow?

Sofia Mendez (9:22 AM): Yes, I spoke with their producer earlier. Minor text edits only take about two hours. Also, Linh, did the PR team approve the influencer budget?

Linh Nguyen (9:25 AM): Not yet. Mr. Sato asked for one more breakdown of expected clicks per channel before signing off, so I am sending him that table before lunch.`,
      },
    ],
    questions: [
      {
        id: 'p7-1-q151',
        number: 151,
        prompt: 'What error did Daniel Park discover in the commercial?',
        options: [
          'The audio volume is too quiet.',
          'The Vietnamese subtitles are missing.',
          'The launch date on the closing screen is incorrect.',
          'The app name is misspelled.',
        ],
        correctIndex: 2,
        explanationVi: 'Daniel nhắn lúc 9:17 AM: "the launch date on the closing screen still says October 10 instead of October 15."',
      },
      {
        id: 'p7-1-q152',
        number: 152,
        prompt: 'At 9:19 AM, what does Linh Nguyen mean when she writes, "Good catch!"?',
        options: [
          'She caught a train to the studio on time.',
          'She appreciates Daniel for spotting an important mistake.',
          'She likes the video agency’s catchy slogan.',
          'She agrees to postpone the press briefing.',
        ],
        correctIndex: 1,
        explanationVi: 'Thành ngữ công sở "Good catch!" = Phát hiện lỗi rất hay / Cảm ơn đã phát hiện kịp sai sót.',
      },
      {
        id: 'p7-1-q153',
        number: 153,
        prompt: 'What will Linh Nguyen do before lunch?',
        options: [
          'Edit the closing video frame herself',
          'Send Mr. Sato a channel click-estimate table',
          'Sign a contract with the video producer',
          'Host the press briefing',
        ],
        correctIndex: 1,
        explanationVi: 'Tin nhắn 9:25 AM: "Mr. Sato asked for one more breakdown of expected clicks per channel... so I am sending him that table before lunch."',
      },
    ],
  },
  {
    id: 'toeic-p7-2',
    part: 7,
    title: 'Part 7 · Đoạn kép (Double Passage) — Email đặt hàng & Biểu phí vận chuyển',
    topic: 'Logistics & Customer Orders (800+)',
    difficulty: '800+',
    passages: [
      {
        header: 'PASSAGE 1 — EMAIL',
        title: 'Corporate Order Inquiry #4821',
        body: `TO: orders@swiftpacklogistics.com
FROM: k.tran@veritasdesign.vn
DATE: November 4
SUBJECT: Delivery Quote for Trade Show Materials

Hello SwiftPack Team,

Our design studio is exhibiting at the Ho Chi Minh City Design Expo next week, and we need to ship six boxes of promotional brochures and display stands from our Da Nang warehouse to our exhibition booth. The total weight of the six boxes is 42 kilograms.

Because booth setup begins on Tuesday morning, November 10, the shipment must arrive no later than Monday afternoon, November 9. We plan to drop the boxes off at your Da Nang hub this Friday, November 6, before 11:00 AM.

Could you confirm which shipping tier meets our deadline and let us know whether our corporate member code (VDS-2026) waives the weekend handling surcharge?

Best regards,
Khoa Tran
Operations Lead, Veritas Design`,
      },
      {
        header: 'PASSAGE 2 — SHIPPING RATE SCHEDULE',
        title: 'SwiftPack Domestic Freight Rates (Da Nang → HCMC)',
        body: `SERVICE TIERS & TRANSIT TIMES:
• Economy Ground (3–4 business days): $28 base (up to 25 kg) + $1.00 per extra kg.
• Express Air (Next business day if dropped off before 2:00 PM): $55 base (up to 25 kg) + $1.50 per extra kg.
• Same-Day Priority (Same day if dropped off before 10:00 AM): $95 base (up to 25 kg) + $2.50 per extra kg.

NOTES & DISCOUNTS:
1. Business days are Monday through Saturday (Sundays excluded).
2. A $15 Weekend Handling Surcharge applies to any shipment moving on Saturday or Sunday.
3. Registered Corporate Members receive a 10% discount on base + weight fees AND full exemption from the Weekend Handling Surcharge.
4. All shipments over 40 kg include complimentary lift-gate unloading at exhibition venues.`,
      },
    ],
    questions: [
      {
        id: 'p7-2-q176',
        number: 176,
        prompt: 'What is the purpose of Khoa Tran’s email?',
        options: [
          'To complain about a damaged trade show booth',
          'To confirm a suitable shipping option and fee waiver',
          'To register for a new corporate membership',
          'To cancel an existing order #4821',
        ],
        correctIndex: 1,
        explanationVi: 'Khoa hỏi xác nhận gói vận chuyển kịp hạn (shipping tier meets our deadline) và hỏi mã thành viên doanh nghiệp có miễn phụ phí cuối tuần không.',
      },
      {
        id: 'p7-2-q177',
        number: 177,
        prompt: 'Which shipping tier is the most economical option guaranteed to arrive by Monday, November 9?',
        options: [
          'Economy Ground',
          'Express Air',
          'Same-Day Priority',
          'None of the tiers can arrive by Monday',
        ],
        correctIndex: 1,
        explanationVi: 'Gửi hàng Thứ Sáu 6/11 trước 11:00 AM: Economy mất 3–4 ngày làm việc (tới Thứ Ba/Tư 10–11/11 → trễ). Express Air (trước 2:00 PM → giao ngày làm việc kế tiếp là Thứ Bảy 7/11) vừa kịp hạn vừa rẻ hơn Same-Day Priority!',
      },
      {
        id: 'p7-2-q178',
        number: 178,
        prompt: 'Based on the schedule, what benefit will Veritas Design receive because their shipment weighs 42 kg?',
        options: [
          'A free upgrade to Same-Day Priority',
          'Complimentary lift-gate unloading at the exhibition venue',
          'A 20 percent bulk discount',
          'Free storage for one week',
        ],
        correctIndex: 1,
        explanationVi: 'Mục 4 đoạn 2: "All shipments over 40 kg include complimentary lift-gate unloading at exhibition venues." (42 kg > 40 kg).',
      },
      {
        id: 'p7-2-q179',
        number: 179,
        prompt: 'What is TRUE about Veritas Design’s weekend handling surcharge?',
        options: [
          'They must pay $15 because Saturday is included.',
          'It is fully waived because they are a registered Corporate Member.',
          'It only applies to shipments under 25 kg.',
          'They must pay half of the surcharge.',
        ],
        correctIndex: 1,
        explanationVi: 'Mục 3 đoạn 2: "Registered Corporate Members receive ... full exemption from the Weekend Handling Surcharge."',
      },
      {
        id: 'p7-2-q180',
        number: 180,
        prompt: 'In Passage 2, the word "waives" (used in Passage 1) is closest in meaning to which word in Note 3?',
        options: ['applies', 'exemption', 'unloading', 'transit'],
        correctIndex: 1,
        explanationVi: '"waives the surcharge" (miễn phụ phí) tương đồng nghĩa trực tiếp với "exemption from the surcharge" (được miễn trừ phụ phí).',
      },
    ],
  },
];

function seedIfEmpty() {
  const existing = db.prepare('SELECT COUNT(*) AS cnt FROM toeic_sets').get();
  if (existing && existing.cnt > 0) return;

  const now = new Date().toISOString();
  const stmt = db.prepare(`
    INSERT INTO toeic_sets (
      id, part, title, topic, difficulty, scene_svg, visual_table_json,
      audio_script_json, passages_json, questions_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const s of SEED_SETS) {
    stmt.run(
      s.id,
      s.part,
      s.title,
      s.topic || '',
      s.difficulty || '650+',
      s.sceneSvg || '',
      JSON.stringify(s.visualTable || null),
      JSON.stringify(s.audioScript || []),
      JSON.stringify(s.passages || []),
      JSON.stringify(s.questions || []),
      now
    );
  }
}

module.exports = { seedIfEmpty };
