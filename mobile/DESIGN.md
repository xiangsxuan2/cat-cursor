# 午夜厨房的单指玩法与复玩设计

第一次玩，按住鱼，等猫伸爪，再按住窝。熟悉之后，玩家可以决定要不要绕远路拿额外食物、在哪间房用机关、过关后怎样选能力。下面按开发顺序记录本轮查阅的设计资料和落到游戏里的变化。

## 1. 第一关让玩家看到下一步

[Robbery Bob](https://play.google.com/store/apps/details?id=com.chillingo.robberybobfree.android.row) 把躲藏与偷取放进日常环境。[Mini Metro](https://old.dinopoloclub.com/minimetro/) 把玩家需要操作的部分集中在线路上，其余工作自动发生。这里保留一个激光点，让猫自己完成追逐、伸爪和回窝结算。

旧版第一关，手指落在「目标」字样时，红点会偏向左上方。现在图标和文字都能瞄准。第一关路上没有遮挡，爪印会从窝指向鱼，拿到后换向。后续有障碍的地图不给穿墙直线。第二、三关固定地图各有一条新手绕行提示，镜像地图不提示固定方向。用发布后的引擎和手指坐标验证了这两条路线，见 [touch.mjs](Tests/touch.mjs)。

## 2. 一次选一项，多次选择改变路线

[Hades 的双重祝福](https://www.supergiantgames.com/blog/hades-the-blood-price-update-patch-notes/) 展示了不同能力如何产生额外互动。[云顶之弈的设计复盘](https://teamfighttactics.leagueoflegends.com/en-gb/news/dev/dev-tft-inkborn-fables-learnings/) 讨论了小型组合给阵容搭配留下的空间。

本作每组三项、任选两项触发。顺爪让玩家考虑经过零食的路线，月影鼓励利用首次过门的短暂黑暗，寻宝改变绕道纸箱的收益，消音适合快速搬走黄金罐头。选卡时直接展示下一项能激活什么。玩家可以暂时放弃配对，先挑一项当前最有用的能力。所有九关均保留无组合通关路线，见 [route.mjs](Tests/route.mjs)。

## 3. 用画面和音乐回答「我得手了吗」

[Hidden Folks](https://store.steampowered.com/app/435400/) 把寻找目标和手绘场景结合。[忍者印记的介绍](https://www.playstation.com/en-gb/games/mark-of-the-ninja-remastered/) 强调潜行中的选择与手绘场景。这里把装饰集中在台面和场外，地面只留低对比纹理。猫和主人使用实时绘制，视野仍取自引擎的遮挡射线。目标有金环、箭头和文字，得手时出现短暂的星光及金额，返程的门和窝会亮起。

[《捣蛋鹅》团队访谈](https://www.fmod.com/blog/untitled-goose-game-interview) 介绍了按动作切换音乐片段、给音效留空间的做法。这里沿用项目中《午夜猫步》的原创 Web Audio 合成流程。钢片琴进入返程对答，躲藏时退出，回窝时按当前和声落下四个音。保留 A/B 调音、静音和原有拾取音效。用 [music.mjs](Tests/music.mjs) 检查跨拍连续性、峰值、静音、场景切换和回窝短句的落点。

## 4. 让通关与追求满星各有乐趣

[Cut the Rope Daily](https://www.zeptolab.com/games/cut-the-rope-daily) 把完成关卡和收齐星星分成不同难度的目标。本作带回指定食物就能过关。想拿三星，需要在同一次行动里避开所有追捕并搬空房间。玩家可以在第 3、6 关选择安全撤离，把本轮刷新过的单关纪录收入家园。旧档只有总星数，保留原记录，等新一轮撤离再填写每关最高星数。见 [home.mjs](Tests/home.mjs)。

## 原创美术素材

以下五张图均使用内置图像生成工具制作。酒店与金库以本轮生成的厨房原图为构图参考。场景压缩为 JPEG，九格道具图集以半尺寸透明 PNG 保存。最终文件位于 [Game/wwwroot/art](Game/wwwroot/art/)，由 [scene.js](Game/wwwroot/scene.js) 和 [play.css](Game/wwwroot/play.css) 加载。下列为生成时使用的完整提示词。

### kitchen.jpg

```text
Use case: stylized-concept
Asset type: full-bleed playable mobile game background, vertical 2:3 portrait.
An original, beautiful, hand-painted cozy midnight kitchen seen STRAIGHT DOWN from overhead, for a tiny cat's nighttime heist. An EMPTY WALKABLE FLOOR occupies the entire image EXCEPT the top 10 percent. At the very TOP EDGE ONLY, a very shallow strip of warm oak kitchen countertop from above across the width with hints of little brass pots, a teapot, chopping board, a vase of herbs and warm fairy lights. It should feel cropped by the upper edge. Everywhere else is JUST clean muted dusty turquoise and blue-green ceramic square floor tiles, about 9 across, almost even in color with delicate lighter grout lines and subtle occasional tiny four-point ornamental inlays at the corners. Gorgeous soft moonlight spilling diagonally through an unseen window at the middle left, a dreamy gauzy patch of cool light with windowpane shadows slanting across the blue floor, subtle soft leaf shadows. Honey amber under-cabinet light at top, subtle cool vignette on the edges. Elegant storybook gouache, soft painterly textures, rich teals, indigos and warm highlights, comforting mysterious night mood, visually polished and tactile. Keep floor midtone blue-teal and low-contrast for game characters. Orthographic grid straight horizontal and vertical.
Strictly EMPTY uninterrupted floor across full width and bottom edges from 10% down to 100%. NO cabinets at sides or bottom, NO rugs, no items on floor, NO furniture on floor, no cat, no animals, no people, no characters, no food on floor, no text, no UI, no lettering, no border, no watermark, no perspective.
```

### hotel.jpg

```text
Use case: stylized-concept. Asset type: game background, vertical 3:4 like reference.
Image 1 is the STYLE AND LAYOUT reference for a different themed stage of the same original cozy midnight cat game. Create a new environment in the same beautiful orthographic straight-down hand-painted gouache style. Match the reference framing, edges of image and proportion STRICTLY. The setting is an elegant hotel patisserie by night. A thin strip across only the TOP 9% of the image is a warm rich polished cherry-wood pastry counter top, a few small cakes on ivory dishes and a handwritten but UNLETTERED folded napkin on the very edges. A little blank brass-edged warm gold cutting board in the center. Golden fairy lights. BELOW this strip is a totally EMPTY and uninterrupted entire floor, in a beautiful deep smoky plum and muted mulberry color with rose accents, elegant square tiles with faint diagonal harlequin inlay and tiny delicate golden diamond motifs, glossy soft warm peach and amber light coming diagonally across from off-screen through a tall arched window, subtle crescent shaped shadows. Soft warm ambience, restrained contrast, charming luxurious feeling. This floor fills all 91% of the canvas from right below the counter to the bottom edge. There is NO wall, no carpet, no rugs, no furniture, no objects on the floor or sides or bottom, no characters, no letters or text. It is a clean game board, the grid lines are straight vertical and horizontal, about 9 tiles across. No other elements.
```

### vault.jpg

```text
Use case: stylized-concept. Asset type: game background, vertical 3:4 like reference.
Image 1 is a STYLE AND LAYOUT reference for a different stage of the same original cozy midnight cat game. Create a new setting in the same beautiful orthographic straight-down hand-painted gouache style. Match reference framing and proportion STRICTLY. The setting is an enchanting ROYAL TREASURE VAULT. Only the TOP 9% of the image is a narrow strip of dark carved wood and brass counter, with tiny old books and royal treasure, antique golden crown with rubies on left, candles and royal blue velvet on right, a warm horizontal gold-edged blank brass plaque in the middle. Everything else is just the clean empty expanse of the walkable floor. Entire floor is a beautiful midnight INDIGO and rich lapis blue marble tile floor with subtle gold corner diamond inlay pattern and very subtle veins, and a lovely patch of silver-blue moonlight from an out-of-frame gothic cathedral window spilling in from the right casting soft tracery shadows on the floor. A few bits of sparkling stardust. Dim, dreamlike, magical night-time. Keep the floor mid-dark and low contrast. It fills all 91% of the canvas from right below the counter to each side and the bottom edge. Grid lines are straight horizontal and vertical, about 9 square tiles across. NO wall, no rugs, no furniture, no columns, no items on floor or sides or bottom, no characters, no letters or text, no border, no UI. No other elements.
```

### props.png

```text
Use case: stylized-concept
Asset type: original in-game sprite atlas for an enchanting cozy midnight kitchen mobile game. A perfectly regular 3 column by 3 row grid on a square TRANSPARENT canvas. Nine ISOLATED illustrated game objects, one object centered in each equal-sized square cell. Each object occupies about 75% width or height of its cell. Generous air between objects. No lines, panels or actual grid. No text or UI. No characters.
Row 1, left to right:
1. A plump cute ice-blue little whole fish icon, with one big dark eye, bright turquoise fins, pale belly, faces right.
2. A plump coral pink striped whole salmon fish icon facing right with a dark eye and orange fins.
3. A gleaming, round golden cat-food tin with pull ring on lid and an embossed cream paw on the front.
Row 2, left to right:
4. A little round wooden dining table seen from ABOVE with a circular ivory crochet doily, teapot and tiny cookies on it. The table top is circular.
5. An open warm brown corrugated cardboard box from slightly above, lid flaps spread, DARK EMPTY opening for a cat to hide in, tiny paw emblem on side.
6. A round blue-green cushioned wooden stool seen from above.
Row 3, left to right:
7. A cream ceramic cup with black coffee and handle.
8. A plush oval burnt orange cat bed, woven wicker rim, soft quilted red cushion and a cream star pillow, from above, EMPTY, no cat.
9. A shiny golden tabletop call bell with a little button on top, on a dark base.
Art direction: whimsical hand-painted storybook gouache game icons, rich honey highlights, ultramarine shadows, delicate dark linework, saturated colors, cozy dimensional volume. Charming and bold, round polished silhouettes readable at tiny size. Strictly preserve the order, the even spacing of the 3x3 atlas, transparency around each of nine objects. No text, no numbers, no reflections on floor, no logos, no border, no floor.
```

### midnight.jpg

```text
Use case: illustration-story. Asset type: widescreen 16:9 desktop game wallpaper for a cozy nighttime cat heist game.
A beautiful moonlit kitchen at midnight, soft hand-painted storybook gouache with lush textures. Composition for a game with an opaque vertical play area to be overlaid across the central half of the illustration: the entire CENTER 50% should be very dark deep teal shadows with virtually no detail. On the FAR LEFT fifth of this wide image, a very cute mischievous chubby ginger tabby kitten, enormous curious amber eyes with dark round pupils, soft fluffy ears with pink insides, white muzzle and tiny white paws, crouching on a wooden counter, peeking towards the center-right as though stalking a tiny bright red laser spot by its paw. A sprig of herbs hanging above. On the FAR RIGHT fifth, a golden crescent moon and tiny stars through a deep blue window with a few twinkling village lights, a glowing warm pendant lamp, copper pots, jars and tiny daisies in a blue vase on the counter at bottom right. Restrained and cozy like a painterly animated film background with a nocturnal jewel-tone palette glowing with amber rim lights. Warm inviting mischievous quiet midnight magic. Strong vignette especially towards the middle. Keep cat face and eyes to the LEFTMOST 18 percent, all highlights on the two extreme side edges. No opening in the middle, no frame, no text, no border, no lettering, no UI, no graphic elements, NO people.
```
