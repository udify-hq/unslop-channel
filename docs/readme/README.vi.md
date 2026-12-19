# Unslop: Kiểm tra kênh AI

[English](../../README.md)

[![Available in the Chrome Web Store](https://img.shields.io/chrome-web-store/v/eahlahhpecnhpkpndoepdiffhmiondaj?style=flat-square&label=Chrome%20Web%20Store)](https://chromewebstore.google.com/detail/unslop-channel-check/eahlahhpecnhpkpndoepdiffhmiondaj) [![npm version](https://img.shields.io/npm/v/unslop-channel?style=flat-square)](https://www.npmjs.com/package/unslop-channel) [![npm downloads](https://img.shields.io/npm/dm/unslop-channel?style=flat-square)](https://www.npmjs.com/package/unslop-channel) [![CI](https://img.shields.io/github/actions/workflow/status/udify-hq/unslop-channel/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/udify-hq/unslop-channel/actions/workflows/ci.yml) [![license](https://img.shields.io/badge/license-Apache--2.0-blue?style=flat-square)](../../LICENSE) [![unslop-channel MCP server – quality and maintenance score on Glama](https://glama.ai/mcp/servers/udify-hq/unslop-channel/badges/score.svg)](https://glama.ai/mcp/servers/udify-hq/unslop-channel)

**Biết ngay video nào có thể khiến kênh YouTube của bạn bị tắt kiếm tiền, và nên sửa gì trước.**

Công cụ kiểm tra miễn phí cho kênh faceless và kênh có dùng AI. Một cú bấm, không cần đăng ký. Unslop đọc các trang YouTube công khai, và kết quả nằm lại trên máy bạn.

**[➜ Thêm vào Chrome, miễn phí](https://chromewebstore.google.com/detail/unslop-channel-check/eahlahhpecnhpkpndoepdiffhmiondaj)** · Dùng được cả trên Edge · [Firefox](../extension.md#firefox)

[![Unslop kiểm tra một kênh hư cấu: bấm Kiểm tra kênh này trên trang kênh, side panel hiện Cần sửa, Sửa trước: Kịch bản lặp lại, cùng hai video dùng chung kịch bản](https://raw.githubusercontent.com/udify-hq/unslop-channel/main/assets/demo.vi.gif)](https://chromewebstore.google.com/detail/unslop-channel-check/eahlahhpecnhpkpndoepdiffhmiondaj)

## YouTube không cấm AI. YouTube tắt kiếm tiền vì nội dung lặp lại, và không nói video nào.

YouTube cho phép giọng AI, hình ảnh AI, avatar AI và kênh faceless. Thứ YouTube không trả tiền là nội dung trông như sản xuất hàng loạt: cùng một kịch bản chỉ đổi chủ đề, một kiểu tiêu đề dùng đi dùng lại, clip dùng lại mà không thêm gì của mình. Khi bị tắt kiếm tiền, YouTube hiếm khi nói video nào là nguyên nhân.

Unslop nói cho bạn biết. Nó đối chiếu kênh của bạn với chính sách YouTube công bố, và chỉ ra đúng những video cần xem lại.

## Bạn nhận được gì

- **Kênh của bạn đang ở đâu, nói bằng lời thường.** *Chưa thấy lỗi*, *Cần sửa* hoặc *Chưa đủ dữ liệu*, mỗi vấn đề được ghi Rủi ro cao hoặc Rủi ro thấp.
- **Đúng những video đứng sau mỗi cảnh báo.** Không phải "nội dung của bạn bị lặp lại", mà là *"Top 10 Facts About Mars" và "Top 7 Facts About Venus" trùng 100% câu chữ.*
- **Ba việc quan trọng nhất cần sửa,** theo thứ tự, kèm những video nên bắt đầu.
- **Video nên xem trước.** Khi kênh cần sửa, tối đa 5 video bị các phát hiện chỉ tới nhiều nhất, mỗi video ghi rõ lỗi gì và nên làm gì.
- **Kiểm tra video tiếp theo trước khi đăng.** Đưa vào một kịch bản hay bản nháp để xem nó có lặp lại video cũ của bạn hoặc của đối thủ không (qua AI agent hoặc dòng lệnh).
- **Tiếng Việt hoặc tiếng Anh,** kết quả như nhau ở cả hai.

![Ba side panel của Unslop bằng tiếng Việt: Cần sửa trên một kênh hư cấu dùng khuôn mẫu, Chưa thấy lỗi trên một kênh hư cấu làm nội dung riêng, và kết quả Cần sửa ở chế độ tối](https://raw.githubusercontent.com/udify-hq/unslop-channel/main/assets/extension-states.vi.png)

## Bắt đầu trong 30 giây

**1. Trên trình duyệt (dễ nhất).** [Thêm Unslop vào Chrome](https://chromewebstore.google.com/detail/unslop-channel-check/eahlahhpecnhpkpndoepdiffhmiondaj), mở một kênh YouTube bất kỳ và bấm **Check this channel** (khi trình duyệt dùng tiếng Việt, nút là **Kiểm tra kênh này**). Dùng được cả trên Edge; Firefox cài từ file zip ([hướng dẫn](../extension.md)). Bấm **VI** ở đầu báo cáo để xem bằng tiếng Việt; panel sẽ nhớ lựa chọn này.

**2. Nhờ AI agent** (nếu bạn dùng Claude Code, Codex hay Cursor). Dán câu này vào Claude Code, Codex, Cursor hoặc agent bất kỳ:

```text
Install the channel-check and video-gate skills from https://github.com/udify-hq/unslop-channel, then check my channel @yourchannel and reply in Vietnamese.
```

**3. Trong terminal** (cho developer). Một lệnh, báo cáo tự mở trong trình duyệt:

```bash
npx unslop-channel check @yourchannel --lang vi
npx unslop-channel check kich-ban.docx --lang vi    # kiểm tra bản nháp trước khi đăng
```

## Unslop kiểm tra gì

Sáu chính sách YouTube nêu ra khi một kênh mất kiếm tiền, mỗi mục có link tới chính sách gốc:

| Chính sách YouTube | Không sao | Có vấn đề |
|---|---|---|
| [Nội dung lặp lại](https://support.google.com/youtube/answer/1311392) | Intro và outro chung, một series mà mỗi tập có trọng tâm riêng | Cùng kịch bản hoặc cùng khuôn tiêu đề, chỉ đổi chủ đề |
| [Nội dung dùng lại](https://support.google.com/youtube/answer/1311392) | Review, reaction có lời bình của bạn | Clip ghép lại, đọc nguyên bài viết của người khác |
| [Nội dung gây khó chịu](https://support.google.com/youtube/answer/1311392) | Dùng AI minh hoạ câu chuyện bạn tự viết | Clip giật gân, công thức thao túng cảm xúc |
| [Nhân vật AI về chủ đề nhạy cảm](https://support.google.com/youtube/answer/1311392) | Avatar AI dẫn chương trình nấu ăn, lịch sử | "Bác sĩ" hay "chuyên gia tài chính" AI đóng vai chuyên gia thật |
| [Công khai nội dung AI](https://support.google.com/youtube/answer/14328491) | AI giúp viết kịch bản, tiêu đề, thumbnail | Nội dung tổng hợp trông như thật mà không gắn nhãn |
| [Spam](https://support.google.com/youtube/answer/2801973) | Đăng đều đặn video tự làm | Đăng hàng loạt tự động, nội dung cào từ nơi khác |

[Cách từng mục được kiểm tra (tiếng Anh) →](../how-it-works.md)

## Vì sao creator tin được

- **Miễn phí và riêng tư.** Chạy trên máy bạn. Không tài khoản, không theo dõi, không cần cài đặt gì thêm. [Dữ liệu của bạn →](../your-data.md)
- **Không phải máy dò AI.** Giọng AI, hình ảnh AI hay avatar AI không bao giờ bị coi là lỗi. Chính sách nói về nội dung, không phải công cụ.
- **Nói thẳng khi không có gì sai.** Nếu không quy tắc nào báo lỗi, báo cáo ghi *Chưa thấy lỗi* và dừng ở đó, không bịa thêm việc cần sửa.
- **Đo bằng code, không đoán.** Mọi kết quả do code tính và trích ra đúng những video đã đếm. Cùng dữ liệu thì luôn ra cùng kết quả.
- **Kiểm chứng bằng chính ví dụ của YouTube.** Mọi ví dụ YouTube nói là được phép đều phải ra kết quả sạch trước khi phát hành bản mới. Đã chạy thử trên kênh thật.

## Câu hỏi thường gặp

<details>
<summary><strong>Dùng Unslop có chắc chắn được bật kiếm tiền không?</strong></summary>

Không. Chỉ YouTube quyết định việc kiếm tiền, và *Chưa thấy lỗi* nghĩa là không quy tắc nào được kiểm tra báo lỗi, không phải lời bảo đảm. Unslop cho bạn thấy kênh khớp với chính sách YouTube công bố đến đâu và nên bắt đầu sửa từ chỗ nào.

</details>

<details>
<summary><strong>Dùng giọng AI hay ảnh AI có bị gắn cờ không?</strong></summary>

Không. YouTube cho phép cả hai, nên Unslop cũng vậy. Unslop xem video có lặp lại, dùng lại hay gây hiểu nhầm không, bất kể ai hay công cụ nào làm ra.

</details>

<details>
<summary><strong>Kênh tôi đã bị tắt kiếm tiền, hoặc đang chờ đăng ký. Có giúp được không?</strong></summary>

Có, cả hai trường hợp. Unslop chỉ ra những video nên sửa hoặc gỡ trước khi bạn đăng ký lại hay kháng nghị, và *Chưa đủ dữ liệu* cho biết khi kênh còn quá ít video (dưới 5) hoặc transcript để đánh giá.

</details>

<details>
<summary><strong>Có kiểm tra Shorts không?</strong></summary>

Mặc định Unslop kiểm tra video dài và cho biết đã bỏ qua bao nhiêu Shorts. Với dòng lệnh, có thể bật kiểm tra cả Shorts ([cách làm, tiếng Anh](../cli.md#channel-check)).

</details>

<details>
<summary><strong>Có cần API key hay tài khoản không?</strong></summary>

Không. Unslop đọc các trang công khai. API key miễn phí của YouTube Data API là tùy chọn: có key thì danh sách video lấy từ API chính thức thay vì trang công khai ([cách làm, tiếng Anh](../cli.md#channel-check)).

</details>

<details>
<summary><strong>Dữ liệu kênh của tôi có bị gửi đi đâu không?</strong></summary>

Không. Phần kiểm tra chạy trên máy bạn và chỉ gửi yêu cầu tới YouTube và API YouTube của Google. Không có gì được tải lên cho chúng tôi hay bất kỳ ai. Chi tiết trong [Dữ liệu của bạn](../your-data.md) và [chính sách quyền riêng tư của tiện ích](../../PRIVACY.md) (tiếng Anh).

</details>

<details>
<summary><strong>Unslop có làm video hay viết lại kịch bản để lách YouTube không?</strong></summary>

Không. Mọi gợi ý sửa đều thêm giá trị thật: một nguồn, một góc nhìn mới, cảnh quay của chính bạn, một lời công khai trung thực. Unslop không bao giờ gợi ý cách né kiểm duyệt.

</details>

## Cho agent và developer

<details>
<summary><strong>Claude Code, Codex, Cursor, MCP</strong></summary>

Claude Code:

```text
/plugin marketplace add udify-hq/unslop-channel
/plugin install unslop-channel@unslop
```

Agent đọc được Agent Skills (Codex, Grok, Cursor, Gemini CLI và các agent khác):

```bash
npx skills@latest add udify-hq/unslop-channel
```

Mọi MCP client:

```json
{
  "mcpServers": {
    "unslop-channel": { "command": "npx", "args": ["-y", "unslop-channel", "mcp"] }
  }
}
```

Các tool: `audit_channel`, `check_video_draft`, `compare_scripts`, `explain_signal`, đều chỉ đọc. Truyền `lang: vi` để nhận báo cáo tiếng Việt. Hướng dẫn đầy đủ: [docs/agents.md](../agents.md).

</details>

Tài liệu chi tiết (tiếng Anh):

- [Hướng dẫn dòng lệnh](../cli.md): mọi tùy chọn, kiểm tra bản nháp, mã thoát cho CI
- [Cách Unslop hoạt động](../how-it-works.md): các mục kiểm tra, cách tránh báo nhầm, hiệu chỉnh
- [Bản đồ chính sách](../policy-map.md): mỗi mục kiểm tra ứng với chính sách YouTube nào
- [Lộ trình](../../ROADMAP.md) · [Đóng góp](../../CONTRIBUTING.md)

Thấy Unslop báo sai? [Báo cho chúng tôi](https://github.com/udify-hq/unslop-channel/issues/new?template=wrong-call.md). Mỗi lần báo sai được xác nhận sẽ thành một ca kiểm thử.

Mã nguồn: [Apache-2.0](../../LICENSE). Bộ tiêu chí trong `skills/*/references/`: CC BY 4.0. Không liên kết, không được YouTube hay Google bảo trợ hoặc tài trợ. Các kênh, video và nguồn ví dụ trong repo này đều là hư cấu.
