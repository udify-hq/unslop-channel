# Chrome Web Store listing: Unslop Channel Check

Everything to paste into the Chrome Web Store Developer Dashboard for version 0.6.16. The images in this folder are made from the built extension by `scripts/store-shots.mjs`; the reports in them come from the two fictional example channels in `examples/channels/`.

Package to upload: `unslop-channel-chromium.zip` from the [v0.6.16 release](https://github.com/udify-hq/unslop-channel/releases/tag/v0.6.16) (`manifest.json` at the zip root). 0.6.16 asks for no new permission.

## What's new in 0.6.16

The store has no release-notes field; paste this at the top of the description for a few weeks if you want users to see it.

```
New in 0.6.16
• Drama and story channels are no longer flagged as "posing as an expert" because a character in the story is a lawyer or a doctor.
```

```
Có gì mới ở 0.6.16
• Kênh phim truyện, kể chuyện không còn bị báo "tự nhận là chuyên gia" chỉ vì một nhân vật trong truyện là luật sư hay bác sĩ.
```

### 0.6.15

```
New in 0.6.15
• The full report's Download menu is at the top right, beside EN | VI.
• Shorts are no longer checked as long videos when YouTube's upload history could not be read.
• Clearer notes when a check is partial, and Download .md / .json from the panel follow the panel's language.
```

```
Có gì mới ở 0.6.15
• Nút Tải về của báo cáo đầy đủ nằm ở góc trên bên phải, cạnh EN | VI.
• Video Shorts không còn bị tính là video dài khi không đọc được lịch sử tải lên của YouTube.
• Ghi chú rõ hơn khi chỉ kiểm được một phần, và nút Tải về .md / .json ở bảng bên theo đúng ngôn ngữ đang chọn.
```

### 0.6.14

```
New in 0.6.14
• One Download menu for the report: .md, .json, .pdf and .html, in the panel and in the full report.
```

```
Có gì mới ở 0.6.14
• Một nút Tải về cho báo cáo: .md, .json, .pdf và .html, ở cả bảng bên và báo cáo đầy đủ.
```

### 0.6.13

```
New in 0.6.13
• Checks keep working when YouTube's public channel feed is down (it was answering "HTTP 503" for every channel). The videos are listed from the channel's upload history instead.
```

```
Có gì mới ở 0.6.13
• Vẫn kiểm tra được khi nguồn tin (feed) công khai của YouTube bị sập (lỗi "HTTP 503" với mọi kênh). Danh sách video được lấy từ lịch sử tải lên của kênh.
```

### 0.6.12

```
New in 0.6.12
• The full report now shows each video's thumbnail.
• Save the full report as a PDF.
• A clean result says what each rule found, and suggestions on it are optional, not "fix first".
```

```
Có gì mới ở 0.6.12
• Báo cáo đầy đủ giờ hiện ảnh thu nhỏ của từng video.
• Lưu báo cáo đầy đủ thành file PDF.
• Kết quả sạch nói rõ mỗi quy tắc tìm thấy gì, và các gợi ý chỉ là nên làm thêm, không phải "sửa trước".
```

### 0.6.11

```
New in 0.6.11
• Clearer reports: a lone weak note asks you to check the videos first instead of rewriting titles, and the fix for missing sources lists the videos without them.
• A partial check gives its advice once, not several times.
• Vietnamese reports now translate the notes on what could not be read.
```

```
Có gì mới ở 0.6.11
• Báo cáo rõ hơn: một ghi chú yếu đứng một mình giờ bảo kiểm tra video trước thay vì sửa tiêu đề, và cách sửa khi thiếu nguồn liệt kê đúng các video chưa có nguồn.
• Khi kiểm tra chưa đầy đủ, lời khuyên chỉ nói một lần.
• Báo cáo tiếng Việt giờ dịch cả các ghi chú về phần chưa đọc được.
```

### 0.6.10

```
New in 0.6.10
• Videos to look at first: the report lists up to 5 videos the findings point at most, what each one shows and what to do.
• The panel's buttons and the reason a check is partial now follow the panel language (English or Vietnamese).
• Clearer fixes: no more "run again with transcripts" when the scripts were already compared.
```

```
Có gì mới ở 0.6.10
• Video nên xem trước: báo cáo liệt kê tối đa 5 video mà các phát hiện chỉ tới nhiều nhất, mỗi video có vấn đề gì và nên làm gì.
• Các nút trong panel và lý do kiểm tra chưa đầy đủ giờ theo ngôn ngữ của panel (tiếng Anh hoặc tiếng Việt).
• Cách sửa rõ hơn: không còn bảo "chạy lại kèm transcript" khi kịch bản đã được so sánh.
```

### 0.6.9

```
New in 0.6.9
• Post to Facebook, X, Threads or LinkedIn: a box now shows the two steps to paste the result card into your post, and the post text no longer carries a link, so the card shows instead of a link preview.
```

```
Có gì mới ở 0.6.9
• Đăng lên Facebook, X, Threads hoặc LinkedIn: một khung hiện hai bước để dán thẻ kết quả vào bài đăng, và nội dung bài không còn kèm link, nên bài hiện thẻ thay vì ô xem trước của link.
```

### 0.6.8

```
New in 0.6.8
• Long videos only: Shorts are left out of the check, and the report says how many were left out.
• Fixed: "Viewers complain" reads comments again when YouTube shows its "confirm you're not a bot" page.
• Post to Facebook, X, Threads or LinkedIn from the full report: one click copies the result card as one image and opens a new post.
```

```
Có gì mới ở 0.6.8
• Chỉ kiểm video dài: Shorts được bỏ ra khỏi phép kiểm, và báo cáo ghi rõ đã bỏ bao nhiêu Shorts.
• Đã sửa: mục "Khán giả phàn nàn" đọc lại được bình luận khi YouTube hiện trang "xác nhận bạn không phải bot".
• Đăng lên Facebook, X, Threads hoặc LinkedIn từ báo cáo đầy đủ: một lần bấm chép thẻ kết quả thành một ảnh và mở bài đăng mới.
```

### 0.6.7

```
New in 0.6.7
• One Share button on the full report: share the result card and post text from your system's share sheet, or save the card and copy the text in one click.
• Fixed: saving the card and copying the post text from the full report tab now work.
```

```
Có gì mới ở 0.6.7
• Một nút Chia sẻ trong báo cáo đầy đủ: chia sẻ thẻ kết quả và nội dung bài đăng qua bảng chia sẻ của máy, hoặc lưu thẻ và chép nội dung chỉ với một lần bấm.
• Đã sửa: lưu thẻ và chép nội dung bài đăng từ tab báo cáo đầy đủ giờ hoạt động.
```

### 0.6.6

```
New in 0.6.6
• Fewer false alarms: posting several videos close together is Low risk at most, never High risk on its own. A channel YouTube reinstated was flagged High risk for this alone.
• A "same title pattern" finding now says what changes inside the pattern: a different subject in each title, or only a number.
```

```
Có gì mới ở 0.6.6
• Bớt báo nhầm: đăng nhiều video sát nhau giờ cao nhất là Rủi ro thấp, không còn tự nó ra Rủi ro cao. Một kênh được YouTube bật lại kiếm tiền từng bị báo Rủi ro cao chỉ vì điều này.
• Khi báo tiêu đề cùng khuôn, Unslop nói rõ phần nào thay đổi trong khuôn: mỗi tiêu đề một chủ đề khác, hay chỉ khác con số.
```

### 0.6.5

```
New in 0.6.5
• The panel shows the channel's profile picture beside its name.
• Shorts and long videos are checked separately, so daily Shorts no longer hide what is happening on the long videos.
• Shorter, plainer explanations: each row says what was found first.
• Each fix names the YouTube policy area it falls under, and a channel that needs fixing gets YouTube's published steps for after demonetization.
• Fixed: "Couldn't read enough comments" no longer sticks after one failed read; Check again now reads them again.
```

```
Có gì mới ở 0.6.5
• Bảng hiện ảnh đại diện của kênh cạnh tên kênh.
• Shorts và video dài được kiểm riêng, nên Shorts đăng hằng ngày không còn che mất tình trạng của video dài.
• Lời giải thích ngắn và dễ hiểu hơn: mỗi dòng nói phát hiện trước.
• Mỗi cách sửa ghi rõ thuộc nhóm chính sách nào của YouTube, và kênh cần sửa có thêm các bước YouTube công bố cho kênh đã bị tắt kiếm tiền.
• Đã sửa: "Chưa đọc được đủ bình luận" không còn bị kẹt sau một lần đọc lỗi; bấm Kiểm lại sẽ đọc lại.
```

## Account

Publish from Udify LLC's Chrome Web Store developer account, with **Udify** as the publisher name. The account's contact email must be verified, and as a company the account will likely be declared a **trader** under the EU Digital Services Act, which shows the company's address, email and phone on the listing.

## Store listing tab

**Name** (from the manifest): Unslop Channel Check

**Summary** (from the manifest, 132 characters max): Check your YouTube channel against published monetization policies

**Category**: Tools (under Productivity) if offered; otherwise Developer Tools.

**Language**: English. Add Vietnamese as a second listing language with the description below.

### Description (English)

```
Unslop Channel Check reads a YouTube channel and tells you which of YouTube's published monetization policies it may be at risk on, before a reviewer does. It is built for faceless and AI-assisted channels, and for anyone who wants a second look at their own channel.

How it works
• Open a YouTube channel or one of its videos, click the Unslop button, and press "Check this channel" in the side panel.
• The panel answers first, in plain words: whether the channel needs fixing, and what to fix first.
• Each rule gets one status, such as "High risk · Fix first", "Low risk · Worth fixing" or "Not checked · Try again". A check that is still new says so.
• Every finding names the videos behind it, with a plain-language fix.
• "Videos to look at first" lists up to 5 videos the findings point at most, what each one shows and what to do. YouTube does not say which videos it looked at; this list is where Unslop's measured signals point.
• Switch the result between English and Vietnamese. Download it as Markdown, JSON, PDF or HTML from one Download menu, or open the full report in a tab.

What it checks
Title templating, look-alike thumbnails, reused shots, mostly-still videos, script repetition, mass-production patterns (upload bursts, missing descriptions), expert personas on sensitive topics, viewer complaints, and signs of real human work. Results are computed by code, not by an AI model, and are the same as the open-source command line tool for the same data.

Private by design
• No account, no server, no telemetry. Nothing is uploaded to the developer.
• Requests go only to YouTube (and to the official YouTube Data API if you add your own optional key).
• To read transcripts, the check opens each sampled video (about 12) in a muted background tab, one at a time, then closes it. If you are signed in to YouTube, those videos may appear in your watch history.
• "Clear data" deletes the saved key, report and cache.

What it is not
Unslop is not affiliated with or endorsed by YouTube or Google. It cannot see your YouTube Studio, your revenue or YouTube's internal decisions, and a clean result is not a promise of monetization. Use it to find what to fix, and read the published policies themselves.

Open source (Apache-2.0): https://github.com/udify-hq/unslop-channel
```

### Mô tả (Tiếng Việt)

```
Unslop Channel Check đọc một kênh YouTube và cho biết kênh có thể gặp rủi ro ở chính sách kiếm tiền nào trong các chính sách YouTube đã công bố, trước khi người duyệt của YouTube nhìn thấy. Tiện ích dành cho kênh không lộ mặt, kênh có dùng AI, và bất kỳ ai muốn xem lại kênh của mình.

Cách dùng
• Mở một kênh YouTube hoặc một video của kênh, bấm nút Unslop, rồi bấm "Check this channel" trong bảng bên cạnh.
• Bảng trả lời trước, bằng lời dễ hiểu: kênh có cần sửa không, và nên sửa gì trước.
• Mỗi quy tắc có một nhãn trạng thái, ví dụ "Rủi ro cao · Sửa trước", "Rủi ro thấp · Nên sửa" hoặc "Chưa kiểm được · Thử lại". Mục nào còn mới thì ghi rõ.
• Mỗi phát hiện kèm các video làm căn cứ và cách sửa bằng lời dễ hiểu.
• "Video nên xem trước" liệt kê tối đa 5 video mà các phát hiện chỉ tới nhiều nhất, mỗi video có vấn đề gì và nên làm gì. YouTube không cho biết họ đã xem video nào; danh sách này là nơi các tín hiệu Unslop đo được chỉ tới.
• Chuyển kết quả giữa tiếng Anh và tiếng Việt. Tải về dạng Markdown, JSON, PDF hoặc HTML từ một nút Tải về, hoặc mở báo cáo đầy đủ trong một tab.

Tiện ích kiểm tra gì
Tiêu đề theo khuôn, hình thu nhỏ na ná nhau, cảnh quay dùng lại, video toàn ảnh tĩnh, kịch bản lặp lại, dấu hiệu sản xuất hàng loạt (đăng dồn dập, thiếu mô tả), nhân vật chuyên gia ở chủ đề nhạy cảm, khán giả phàn nàn, và dấu hiệu công sức thật của con người. Kết quả do mã tính, không phải do mô hình AI đoán, và giống công cụ dòng lệnh mã nguồn mở với cùng dữ liệu.

Riêng tư ngay từ thiết kế
• Không tài khoản, không máy chủ, không thu thập số liệu sử dụng. Không gửi gì cho nhà phát triển.
• Chỉ gửi yêu cầu tới YouTube (và tới YouTube Data API chính thức nếu bạn tự thêm khóa API, không bắt buộc).
• Để đọc phụ đề, tiện ích mở từng video mẫu (khoảng 12 video) trong một tab nền đã tắt tiếng, lần lượt từng tab, rồi đóng lại. Nếu bạn đang đăng nhập YouTube, các video đó có thể xuất hiện trong lịch sử xem.
• Nút "Clear data" xóa khóa đã lưu, báo cáo và bộ nhớ đệm.

Tiện ích không phải là
Unslop không liên kết với và không được YouTube hay Google bảo trợ. Tiện ích không xem được YouTube Studio, doanh thu hay quyết định nội bộ của YouTube, và kết quả sạch không phải lời hứa được bật kiếm tiền. Hãy dùng nó để biết cần sửa gì, và đọc chính các chính sách đã công bố.

Mã nguồn mở (Apache-2.0): https://github.com/udify-hq/unslop-channel
```

### Graphic assets

| Field | File |
|---|---|
| Store icon (128×128) | `extension/icons/icon-128.png` |
| Screenshot 1 | `screenshot-1-flagged-light.png` |
| Screenshot 2 | `screenshot-2-full-report-light.png` |
| Screenshot 3 | `screenshot-3-clean-dark.png` |
| Screenshot 4 | `screenshot-4-vietnamese-dark.png` |
| Screenshot 5 | `screenshot-5-private-dark.png` |
| Small promo tile (440×280) | `promo-small-440x280.png` |
| Marquee promo tile (1400×560) | `promo-marquee-1400x560.png` |

All screenshots are 1280×800 PNG.

### Additional fields

- **Homepage URL**: https://github.com/udify-hq/unslop-channel
- **Support URL**: https://github.com/udify-hq/unslop-channel/issues
- **Mature content**: off

## Privacy practices tab

### Single purpose

```
Check the YouTube channel open in the current tab against YouTube's published monetization policies, and show the result in the browser's side panel.
```

### Permission justifications

**storage**
```
Keeps the user's optional YouTube Data API key, the last report, the chosen report language and a cache of pages already read, in local storage on the user's computer only. "Clear data" in the side panel deletes all of it.
```

**sidePanel**
```
The extension's whole interface is a side panel: the toolbar button opens it next to the YouTube page, where the user starts the check and reads the result.
```

**Host permissions** (www.youtube.com, youtu.be, i.ytimg.com, www.googleapis.com)
```
www.youtube.com and youtu.be: read the address of the active YouTube tab to know which channel to check, read the channel's public pages (video list, transcripts, comments), and run the content script that sends YouTube's own "next page" requests from a youtube.com tab and presses "Show transcript" in the background tab the extension opens for each sampled video. The same content script also reads the channel's profile picture that the open YouTube page already shows, so the panel can display it beside the channel name; the copy is fetched from that YouTube tab, without cookies, and is not saved. i.ytimg.com: download the public video thumbnails to compare them. www.googleapis.com: used only when the user saves their own YouTube Data API key, to list the channel's videos through the official API. No other site is accessed.
```

**Content script** (if asked separately)
```
page-relay.js runs on www.youtube.com only. It answers messages from this extension alone (sender id is checked): it sends YouTube's own youtubei "browse" and "next" requests from the youtube.com page, without cookies, and on a video tab the extension opened it presses "Show transcript" and returns the lines. It reads nothing else on the page and changes nothing.
```

### Remote code

Choose **No, I am not using remote code.** Every script ships in the package; the only WebAssembly module (`webp_dec.wasm`, a WebP decoder for thumbnails) is in the package too, which is why the CSP has `wasm-unsafe-eval`.

### Data usage

Tick:
- **Website content**: channel titles, descriptions, transcripts, comments and thumbnails read from YouTube to compute the check. Processed and cached on the user's computer only.
- **Authentication information**: the user's optional YouTube Data API key, stored locally and sent only to www.googleapis.com.

Leave the other categories unticked (personally identifiable information, health, financial and payment, personal communications, location, web history, user activity). The extension reads the address of the active tab only to find the channel on a YouTube page, does not keep a history of pages, and records no clicks or keystrokes.

Tick all three certifications:
- I do not sell or transfer user data to third parties, outside of the approved use cases.
- I do not use or transfer user data for purposes that are unrelated to my item's single purpose.
- I do not use or transfer user data to determine creditworthiness or for lending purposes.

**Privacy policy URL**: https://github.com/udify-hq/unslop-channel/blob/main/PRIVACY.md

## Distribution tab

- **Visibility**: Public (or Unlisted first, to install it from the store link and test before anyone can find it).
- **Regions**: All regions.
- **Payment**: Free.
