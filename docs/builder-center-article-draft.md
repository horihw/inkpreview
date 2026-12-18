# Builder Center 文章草稿（500 词以上，部署后补链接再发）

> 状态：2026-12-17 夜按定版更新（26 张图案、6 个风格、4 个部位、每部位 3 个角度可按住拖动旋转、8 种语言）。发布前要补：线上地址、GitHub 仓库链接、演示视频链接、实际部署成本确认。类别标签 #commercial-potential。

---

## InkPreview: See It on Your Skin Before It's Forever

A tattoo is one of the few purchases you can never return. Yet most people still commit to one after seeing the design on paper, on a phone screen, or on somebody else's arm — at the wrong size, in the wrong place, with no idea how it will look once the ink settles. I know this feeling personally: I have tattoos myself, and the gap between "this design looks great" and "this design looks great *on me, here, at this size*" is exactly where regret is born.

InkPreview closes that gap. It is a placement preview tool for tattoo clients and artists. You drop a design onto a forearm, upper arm, thigh, or calf — or a photo of your own body — set its true size in centimetres, and see it rendered the way ink actually behaves in skin — not as a sticker pasted on top, but blended in, warped to follow the curve of the limb, with softened edges and realistic opacity. Then comes the part nobody shows you in the studio: an aging preview. One tap switches between Fresh, After 1 Year, and After 5 Years, simulating the contrast loss, softening, and slight spread that real tattoos go through. Fine lines that look crisp today may blur together in five years; InkPreview lets you discover that *before* the needle, when changing your mind is still free.

The experience is designed so anyone can try it in seconds. It opens like a runway show: designs walk on one by one, settle onto the skin, and hold for a moment before the next arrives, so the first ten seconds already show what the tool does. The built-in library holds 26 original designs organized the way tattooers actually think — by style: Old School, Neo-Traditional, New School, Dark, Realism, and Chinese Traditional color work, from a swallow-and-rose and a skateboarding frog to an azure dragon and a black-and-grey lion. Four studio body canvases (forearm in three skin tones, upper arm, thigh, and calf) mean judges and first-time visitors need no uploads to start, and the interface speaks eight languages. Each canvas has three viewpoints: press the skin and drag sideways, and the limb turns in your hand — the angle photographs crossfade continuously while the design wraps around the curve, compressing and shading as it moves toward the side, then settles on the nearest angle when you let go. A tattoo is judged from every side in real life, so InkPreview lets you check it from every side before committing. When you are ready with your own idea, you can upload any design image — the background is removed automatically — and a photo of the spot you have in mind. Drag to place, scroll to resize, rotate to follow the curve of the muscle. A before/after slider makes the comparison honest. When you are happy, export two files: a preview PNG with the size and aging stage captioned, to share and sit with for a few days, and a clean black-on-white stencil PNG your artist can print and transfer directly. That stencil export is what turns InkPreview from a toy into a tool a studio can use in a real consultation.

Privacy shaped the architecture. Body photos are personal, so they are processed entirely in the browser and never uploaded. Saved designs store only settings — placement, size, aging stage — never images. The app is also clearly marked 18+, because tattooing is for adults.

I built InkPreview on AWS Amplify Gen 3, following the Amplify skill from the AWS Agent Toolkit, which I installed and used to scaffold the project as a full-stack app. The `amplify.jsonc` config pairs the Vite and TypeScript frontend with a backend that has email-and-password sign-in enabled. A managed Postgres database holds the `designs` table, defined in a versioned migration with row level security: owners can manage only their own designs, while a design marked public becomes readable by anyone holding its share token, so a client can send a preview link to their artist without an account. The browser talks to this backend through the Gen 3 backend client, with connection values inlined at build time. Image work — white-background removal, multiply blending, edge softening, aging filters — runs on canvas in the browser, which keeps the server side tiny and the interaction instant.

The commercial case is straightforward. Tattooing is a large, growing, appointment-based local service, and consultations are where studios win or lose bookings. A client who can visualize placement, size, and aging arrives more confident, changes their mind less often mid-session, and is far less likely to need an expensive cover-up later. Studios could offer InkPreview as a booking-page widget or a paid consultation add-on; artists could charge for custom stencil preparation. Because everything runs on the Amplify free tier — hosting, managed Postgres, and sign-in included — the cost to run InkPreview at this scale is effectively zero dollars per month, and the architecture scales by simply moving up a plan when traffic grows.

InkPreview is original work created for the Amplify Your Ideas hackathon in the Commercial Potential category. Try it here: [LIVE_URL]. Source code: [GITHUB_URL]. Demo video: [VIDEO_URL].

---

## 演示视频脚本（3 分钟内，部署后录线上版）

| 时间 | 画面 | 旁白要点（英文） |
|---|---|---|
| 0:00–0:15 | 打开网站，走秀自动展示：图案逐个走上前臂定格 | "A tattoo is forever. But most people choose one from a picture on paper." |
| 0:15–0:40 | 按风格筛选（老传统→中式传统青龙），切大腿部位，拖动+缩放，厘米数实时变化 | "InkPreview puts the design on your skin, at its true size in centimetres." |
| 0:40–1:05 | 按住大腿皮肤横向拖动旋转角度（正面→斜后侧，图案跟着绕、侧面压缩），再切大臂/小腿、切换肤色、调墨水融合/透明度，前后对比滑杆来回拉；顺手切一次语言 | "Press and drag to turn the limb — the piece wraps around the curve. Ink sits in the skin, not on it." |
| 1:05–1:35 | 老化预览：Fresh → 1 Year → 5 Years，细线条变糊 | "And this is the part nobody shows you: how it ages. One year. Five years." |
| 1:35–2:00 | 上传自己的图案（自动去白底）+ 上传照片 | "Your design, your photo. Photos never leave your browser." |
| 2:00–2:25 | 导出预览图（带尺寸标注）和转印线稿 | "Export a preview to share, and a stencil your artist can print." |
| 2:25–2:45 | 保存设计、生成分享链接（部署后） | "Save it, share the link with your artist. Built on AWS Amplify Gen 3." |
| 2:45–3:00 | Logo + 网址 + 18+ 标注 | "InkPreview. See it on your skin before it's forever." |

录制注意：部位只用前臂/大臂/大腿/小腿；26 张示例图案为原创、按 6 个风格分类；英文界面录制（语言切换只闪一下证明有 8 种语言）；结尾网址要和提交链接一致。
