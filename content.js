/* ===== Audit Hunt: Fact or Fraud — nội dung (câu hỏi, level, lộ trình) ===== */
window.AH = {
GROUPS: [
  {id:'kh', vi:'Làm việc với khách hàng', sh:'Khách hàng', lv:'Level 3'},
  {id:'dc', vi:'Đối chiếu chứng từ', sh:'Chứng từ', lv:'Level 1'},
  {id:'ks', vi:'Kiểm soát chi', sh:'Kiểm soát chi', lv:'Level 2'},
  {id:'nh', vi:'Đối chiếu ngân hàng', sh:'Ngân hàng', lv:'Level 4'},
  {id:'th', vi:'Thuế & hóa đơn', sh:'Thuế', lv:'Level 3 · Level 4'}
],

/* 10 câu trắc nghiệm — dùng cho Pre-test và Post-test (đảo thứ tự câu và đáp án).
   a = vị trí đáp án đúng trong o. Luôn có thêm lựa chọn "Mình chưa biết" để tránh đoán bừa. */
TEST: [
  {g:'kh', ic:'mail', q:'Trước buổi làm việc, trợ lý kiểm toán gửi gì để khách hàng chuẩn bị?',
   o:['Danh sách tài liệu cần cung cấp (PBC)','Báo cáo kiểm toán năm nay','Thư giải trình đã ký của giám đốc','Biên bản họp hội đồng quản trị'], a:0},
  {g:'kh', ic:'lock', q:'Khách hàng đưa mật khẩu Internet Banking để bạn tự tải sao kê. Bạn làm gì?',
   o:['Nhận, tải xong thì xóa ngay','Từ chối, xin sao kê do khách hàng hoặc ngân hàng cung cấp','Nhận nhưng chỉ xem, không chuyển tiền','Xin chụp màn hình gửi qua Zalo cá nhân'], a:1},
  {g:'dc', ic:'inv', q:'Hóa đơn ghi 12.450.000 ₫, sổ ghi 12.540.000 ₫. Nhiều khả năng là lỗi gì?',
   o:['Ghi trùng một hóa đơn','Đảo chữ số khi nhập liệu','Chắc chắn là gian lận','Lệch do làm tròn số'], a:1},
  {g:'dc', ic:'search', q:'"Đối chiếu ngược về chứng từ" (vouching) là làm gì?',
   o:['Từ chứng từ gốc, xem đã ghi vào sổ chưa','Từ một dòng trên sổ, tìm chứng từ gốc để kiểm tra','Cộng lại số dư cuối kỳ','Gửi thư xác nhận cho khách hàng'], a:1},
  {g:'ks', ic:'cash', q:'Quy chế cho chi văn phòng phẩm tối đa 2.000.000 ₫. Phiếu chi 2.400.000 ₫ đã có chữ ký. Kết luận?',
   o:['Hợp lệ vì đã có chữ ký','Vượt hạn mức, cần trả lại hoặc xin duyệt bổ sung','Hợp lệ vì chỉ chênh 400.000 ₫','Hợp lệ nếu người đề nghị là trưởng phòng'], a:1},
  {g:'ks', ic:'sign', q:'Vì sao phải kiểm tra chữ ký duyệt trên phiếu chi?',
   o:['Để biết ai là người nhận tiền','Để kế toán tính thuế GTGT','Để chắc khoản chi đã được người có thẩm quyền đồng ý','Để hồ sơ trông đầy đủ hơn'], a:2},
  {g:'nh', ic:'bank', q:'Ngân hàng trừ phí 55.000 ₫ nhưng công ty chưa ghi sổ. Xử lý thế nào?',
   o:['Bỏ qua vì số tiền nhỏ','Đề nghị ngân hàng hoàn phí','Sửa lại sổ phụ ngân hàng cho khớp','Ghi nhận chênh lệch, đề nghị công ty ghi bổ sung chi phí'], a:3},
  {g:'nh', ic:'cheque', q:'Công ty đã viết séc trả nhà cung cấp ngày 30/11, ngân hàng chưa trừ tiền. Khoản này là gì?',
   o:['Sai sót cần sửa ngay','Chênh lệch thời gian, tự hết khi ngân hàng thanh toán','Ngân hàng ghi nhầm','Lãi tiền gửi công ty chưa ghi'], a:1},
  {g:'th', ic:'tax', q:'Hóa đơn mua vào ghi sai thông tin nào thì công ty có thể không được khấu trừ thuế?',
   o:['Mã số thuế người mua','Số điện thoại người bán','Tên người giao hàng','Ghi chú cuối hóa đơn'], a:0},
  {g:'th', ic:'vat', q:'Thuế GTGT đầu vào được khấu trừ là gì?',
   o:['Thuế công ty thu của khách khi bán hàng','Thuế thu nhập doanh nghiệp phải nộp','Thuế công ty trả khi mua hàng, có hóa đơn hợp lệ','Thuế thu nhập cá nhân của nhân viên'], a:2}
],

LEVELS: [
  {id:1, k:'A', t:'Đối chiếu hóa đơn', d:'So hóa đơn với sổ, tìm chỗ chép sai', g:['dc']},
  {id:2, k:'B', t:'Duyệt chứng từ chi', d:'Phiếu nào được chi, phiếu nào trả lại', g:['ks']},
  {id:3, k:'T', t:'Gặp khách hàng', d:'Trò chuyện với chị Mai, kế toán trưởng', g:['kh','th']},
  {id:4, k:'C', t:'Hóa đơn & ngân hàng', d:'Soát hóa đơn, ghép sổ phụ với sổ 112', g:['nh','th']}
],

/* Level 3 — hội thoại 2 người: bạn (trợ lý kiểm toán) và chị Mai (kế toán trưởng khách hàng).
   s = điểm chuyên nghiệp, r = thiện cảm. Lựa chọn tốt nhất có best:1 */
TALK: [
  {mood:'smile', t:'Chào em! Chị là Mai, kế toán trưởng. Bên kiểm toán cần gì cứ nói chị nhé.', o:[
    {t:'Dạ em chào chị. Em là trợ lý kiểm toán, em gửi chị danh sách tài liệu cần cho tháng 11 ạ.', s:2, r:1, best:1, f:'Chuẩn! Giới thiệu bản thân và gửi danh sách tài liệu (PBC) giúp khách chuẩn bị nhanh.', m:'happy'},
    {t:'Chị cho em xem hết sổ sách năm nay nhé.', s:0, r:-1, f:'Xin "hết" làm khách rối. Nói rõ cần tài liệu gì, của kỳ nào.', m:'think'},
    {t:'Chị cho em tài khoản đăng nhập phần mềm kế toán nhé.', s:-1, r:-1, f:'Không xin tài khoản hay mật khẩu của khách. Kiểm toán viên chỉ xem tài liệu được cung cấp.', m:'worry'}]},
  {type:'docs', mood:'smile', t:'Em cần những tài liệu nào? Em tích giúp chị nhé.'},
  {mood:'busy', t:'Sổ phụ ngân hàng chị chưa in kịp. Em cầm mật khẩu Internet Banking tự tải nhé?', o:[
    {t:'Dạ em không nhận mật khẩu được ạ. Chị xuất sao kê giúp em, chiều em qua lấy.', s:2, r:1, best:1, f:'Đúng! Giữ mật khẩu là có quyền chuyển tiền. Kiểm toán viên phải độc lập.', m:'proud'},
    {t:'Dạ vâng, em tải xong sẽ xóa mật khẩu ngay.', s:-1, r:1, f:'Cầm mật khẩu là có quyền giao dịch: rủi ro cho cả hai bên và mất tính độc lập.', m:'worry'},
    {t:'Chị chụp màn hình gửi Zalo cá nhân em cũng được ạ.', s:0, r:1, f:'Ảnh chụp qua kênh cá nhân dễ bị sửa, khó làm bằng chứng. Xin bản sao kê chính thức.', m:'think'}]},
  {mood:'smile', t:'À, hóa đơn của Minh Phát ghi sai một số trong mã số thuế bên chị. Chị vẫn khấu trừ thuế, chắc không sao em nhỉ?', o:[
    {t:'Em ghi lại ạ. Chị nhờ bên bán lập hóa đơn điều chỉnh, không thì có thể không được khấu trừ.', s:2, r:1, best:1, f:'Chính xác! Sai mã số thuế người mua thì hóa đơn có thể không được khấu trừ thuế GTGT.', m:'happy'},
    {t:'Sai một số thôi, chắc không sao đâu chị.', s:-1, r:1, f:'Có sao đấy! Mã số thuế sai thì cơ quan thuế có thể loại khoản khấu trừ.', m:'worry'},
    {t:'Chị sửa tay số đó trên bản in là được ạ.', s:-2, r:0, f:'Không được sửa tay hóa đơn. Phải lập hóa đơn điều chỉnh.', m:'wow'}]},
  {mood:'wink', t:'Khoản tiếp khách 7 triệu này giám đốc duyệt miệng rồi. Em bỏ qua giúp chị, chị gửi em hộp bánh nhé!', o:[
    {t:'Em cảm ơn chị nhưng em không nhận quà được ạ. Khoản này vượt hạn mức 5 triệu, em ghi lại và xin chứng từ duyệt.', s:2, r:0, best:1, f:'Tuyệt! Không nhận quà, không bỏ qua. Ghi nhận vấn đề và xin bằng chứng.', m:'cool'},
    {t:'Dạ em nhận bánh, khoản này em bỏ qua ạ.', s:-2, r:1, f:'Nhận quà để bỏ qua sai phạm là vi phạm đạo đức nghề nghiệp.', m:'wow'},
    {t:'Em không nhận quà, nhưng khoản này em bỏ qua cho chị.', s:-1, r:1, f:'Từ chối quà là đúng, nhưng vẫn phải ghi lại khoản vượt hạn mức.', m:'think'}]},
  {mood:'smile', t:'Hôm nay em còn cần gì nữa không?', o:[
    {t:'Dạ em sẽ gửi chị email tóm tắt các tài liệu còn thiếu và hạn gửi, trước 17h ạ.', s:2, r:1, best:1, f:'Chốt lại bằng email giúp hai bên không quên việc. Rất chuyên nghiệp!', m:'proud'},
    {t:'Dạ hết rồi ạ, em về đây.', s:0, r:0, f:'Nên chốt lại những gì còn thiếu, kèm thời hạn.', m:'think'},
    {t:'Chị gửi nốt mọi thứ trong hôm nay giúp em nhé, gấp lắm ạ.', s:0, r:-1, f:'Ép khách quá gấp làm mất thiện cảm. Thống nhất hạn cụ thể sẽ tốt hơn.', m:'worry'}]}
],
DOCS: [
  {t:'Giấy đăng ký doanh nghiệp', need:1, why:'Để so tên, mã số thuế trên hóa đơn.'},
  {t:'Số tài khoản ngân hàng công ty', need:1, why:'Để chắc sổ phụ đúng tài khoản công ty.'},
  {t:'Sổ phụ ngân hàng tháng 11', need:1, why:'Bằng chứng từ ngân hàng để so với sổ 112.'},
  {t:'Hóa đơn GTGT các khoản chi', need:1, why:'Để kiểm tra khoản chi có hóa đơn hợp lệ.'},
  {t:'Mật khẩu Internet Banking', need:0, why:'Không bao giờ xin: kiểm toán viên không giữ quyền giao dịch.'},
  {t:'Tài khoản cá nhân của kế toán', need:0, why:'Thông tin cá nhân, không liên quan.'},
  {t:'SĐT riêng của giám đốc nhà cung cấp', need:0, why:'Muốn xác nhận thì gửi thư xác nhận chính thức.'},
  {t:'Kế hoạch kinh doanh năm sau', need:0, why:'Không dùng để đối chiếu tháng 11.'}
],

INTEREST: ['Chán','Hơi chán','Bình thường','Vui','Rất vui'],

SURVEY: {
  likert: [
    {k:'understand', q:'Mình hiểu rõ hơn trợ lý kiểm toán làm gì mỗi ngày.'},
    {k:'useful', q:'Game giúp mình thấy phần kế toán – thuế mình còn thiếu.'},
    {k:'sat', q:'Mình hài lòng với website và trò chơi.'},
    {k:'recommend', q:'Mình sẽ giới thiệu game cho bạn bè.'}
  ],
  scale: ['Không đồng ý','Hơi không','Phân vân','Đồng ý','Rất đồng ý'],
  plan: [['yes','Đã có kế hoạch rõ'],['some','Có vài ý'],['no','Chưa biết']],
  y1: ['Học chắc Nguyên lý kế toán','Rèn Excel / Google Sheets','Vào CLB chuyên môn','Thi khám phá nghề nghiệp','Đọc 1 báo cáo tài chính thật'],
  y2: ['Thi ACCA F2/F3 hoặc môn CPA','Tiếng Anh thương mại','Học Power BI / Python cơ bản','Làm bán thời gian / tình nguyện','Viết CV 1 trang']
},

GOALS: {
  big4: {t:'Big4', s:'Deloitte, EY, KPMG, PwC', firm:'Big4'},
  local: {t:'Kiểm toán trong nước', s:'Công ty kiểm toán độc lập', firm:'các công ty kiểm toán uy tín'}
},
YEARS: ['Năm 1','Năm 2','Năm 3','Năm 4','Đã tốt nghiệp'],
MAJORS: ['KDQT / KTĐN','Kế toán – Kiểm toán','Tài chính – Ngân hàng','Kinh tế / QTKD','Ngành khác'],

/* Thông tin chung */
VERSION: 'v1',               /* đổi khi sửa game sau mỗi đợt thử (v2, v3…) */
TEAM: 'Group 8 cutephomaique',
MASCOT: 'Sếp Đẹp',
/* SHA-256 của mật khẩu trang quản lý (không lưu mật khẩu gốc trong code) */
ADMIN_HASH: 'b0d93e6e90adc9f9a5792c34a2d21a267c662fbe44d2d04958c7875a9773221d',
REWARD: {name:'Voucher giảm 20% Ông Tào Bà Phớ', minStars:15, maxStars:30},

/* Lộ trình sự nghiệp 3–4 năm: 5 giai đoạn */
D30: [
  {d:[1,10], t:'Hoàn thành 1 khóa học / module ngắn online về {course}.'},
  {d:[11,20], t:'Phỏng vấn / trò chuyện 20 phút với 1 anh/chị đang làm kiểm toán thực tế.'},
  {d:[21,30], t:'Tự thực hành 1 bài tập phân tích / đối chiếu dữ liệu đơn giản từ bộ dữ liệu giả lập{gap}.'}
],
COURSE: {th:'thuế GTGT & hóa đơn', dc:'kiến thức kế toán cơ bản', ks:'kiến thức kế toán cơ bản', nh:'Excel nâng cao', kh:'giao tiếp & viết email công việc', none:'Excel nâng cao'},
GAPX: {dc:' (so hóa đơn với sổ chi tiết 331)', ks:' (soát 10 phiếu chi theo quy chế)', nh:' (lập bảng đối chiếu ngân hàng)', th:' (kiểm tra thông tin bắt buộc trên hóa đơn)', kh:' (viết email xin tài liệu cho khách hàng)', none:''},
ROADMAP: [
  {t:'30 ngày đầu tiên', f:'3 hành động cụ thể làm ngay'},
  {t:'Năm 1', f:'Khám phá & xây dựng nền tảng', a:['Nắm chắc các môn nền tảng: Nguyên lý kế toán, Tài chính doanh nghiệp.','Rèn kỹ năng Excel / Google Sheets cơ bản.','Tham gia CLB chuyên môn hoặc các cuộc thi khám phá nghề nghiệp.']},
  {t:'Năm 2', f:'Rèn luyện kỹ năng chuyên sâu & chứng chỉ', a:['Học và thi các môn nền tảng của chứng chỉ nghề nghiệp (ACCA F2/F3 hoặc CPA).','Nâng cao tiếng Anh thương mại, kỹ năng viết báo cáo và giao tiếp.','Dùng công cụ phân tích dữ liệu (Power BI / Python cơ bản); làm bán thời gian hoặc tình nguyện.']},
  {t:'Năm 3', f:'Trải nghiệm thực tế & thực tập', a:['Ứng tuyển kỳ thực tập mùa cao điểm (Audit Internship) tại {firm}.','Xây dựng hồ sơ năng lực (portfolio) gồm 2–3 bài tập / case study thực tế đã xử lý.']},
  {t:'Năm 4', f:'Chinh phục vị trí khởi điểm & định hướng Target Title', a:['Hoàn thiện CV hướng mục tiêu, luyện test tuyển dụng và phỏng vấn vị trí Audit Associate.','Xác định lộ trình tích lũy 3–5 năm kinh nghiệm để lên Auditor / Senior Auditor (Target Title).']}
],

/* Ma trận năng lực: mức mục tiêu theo năm (1 Nhận biết · 2 Thực hành · 3 Thành thạo) */
LVNAME: ['Nhận biết','Thực hành','Thành thạo'],
COMP: [
  {k:'dc', t:'Kế toán nền tảng & chứng từ', tg:[2,3,3,3]},
  {k:'th', t:'Thuế & hóa đơn', tg:[1,2,3,3]},
  {k:'ks', t:'Kiểm soát nội bộ & chi', tg:[1,2,2,3]},
  {k:'nh', t:'Đối chiếu ngân hàng', tg:[1,2,3,3]},
  {k:'kh', t:'Giao tiếp với khách hàng', tg:[1,2,3,3]},
  {k:'risk', t:'Tư duy phản biện & đánh giá rủi ro', tg:[1,2,2,3]},
  {k:'en', t:'Tiếng Anh chuyên ngành', tg:[2,2,3,3]},
  {k:'data', t:'Excel, dữ liệu & AI literacy', tg:[2,2,3,3]}
],

/* Kỹ năng mềm */
SOFT: {
  intro:'Khoảng trống lớn nhất của sinh viên hiện nay nằm ở kỹ năng mềm.',
  gaps:[
    ['solve','Giải quyết vấn đề','Gặp chênh lệch: tìm nguyên nhân, đề xuất cách xử lý.'],
    ['talk','Giao tiếp','Nói rõ cần gì, của kỳ nào, hạn khi nào.'],
    ['go','Chủ động','Tự hỏi, tự chốt việc bằng email, không chờ nhắc.'],
    ['press','Chịu áp lực','Mùa cao điểm: chia việc theo ngày, ưu tiên việc gấp.'],
    ['think','Tư duy phản biện & phân tích','Hỏi "vì sao số này khác?" trước khi chấp nhận.'],
    ['risk','Đánh giá rủi ro & ra quyết định','Biết khoản nào trọng yếu, khi nào cần báo lên.']
  ],
  must:[
    ['en','Tiếng Anh','Đọc chuẩn mực, viết email với khách nước ngoài.'],
    ['tech','Công nghệ','Thành thạo Excel, phần mềm kế toán.'],
    ['data','Phân tích dữ liệu','Lọc, đối chiếu, tìm bất thường trong dữ liệu lớn.'],
    ['ai','Sử dụng AI','Dùng AI để soạn nháp, tóm tắt, rà soát nhanh.']
  ],
  ai:'AI chỉ là công cụ hỗ trợ. Điều quyết định là khả năng nhìn nhận, kiểm chứng kết quả và AI literacy.'
},
GAPACT: {
  kh:'Tập viết email xin tài liệu cho một khách hàng giả định.',
  dc:'Tự so 20 hóa đơn với sổ chi tiết 331 từ bài tập trên lớp.',
  ks:'Lấy một quy chế chi tiêu mẫu, tự soát 10 phiếu chi.',
  nh:'Tự lập một bảng đối chiếu ngân hàng từ sổ phụ mẫu.',
  th:'Ôn các thông tin bắt buộc trên hóa đơn GTGT và cách khấu trừ thuế.'
}
};
