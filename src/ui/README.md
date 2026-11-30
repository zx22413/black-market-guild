# `src/ui`｜瀏覽器 UI

React 19 + Vite 網頁前端，入口為根目錄的 `index.html` → `main.tsx`。對局畫面是 3D 桌面（React Three Fiber）。UI 只透過 `src/game`、`src/match` 的公開 API 取得資料：桌面由**公開事件**重建，玩家的私有資訊只來自該座位的 `DecisionContext`（`PlayerView`）與私有事件，絕不讀取 `MatchState`。

## 資料流

```
SetupScreen ──SessionOptions──▶ startGameSession ──runMatch──▶ Match Runner
                                    │  Bot 座位：botController
                                    │  真人座位：decide() 回傳 Promise，排入 requests
                                    ▼
                           SessionSnapshot（不可變）──usePlayback──▶ TableScreen
                                                  │ 播放游標逐筆演出 events
                                                  │ buildBoard(events[0..cursor]) → Board
                                                  │ buildSceneTable(Board, viewer) → 3D 桌面
                                                  └ 追上後才顯示 requests[0] 的決定
```

## 檔案

| 檔案 | 職責 |
| --- | --- |
| `main.tsx`、`App.tsx` | 掛載 React；在設定畫面與 3D 桌面間切換（3D 部分延遲載入）。 |
| `session/gameSession.ts` | 以 `runMatch` 執行對局，真人座位的決定排成 `requests` 等待 UI `submit`（只接受 `legalActions` 內的行動）。 |
| `session/board.ts` | `buildBoard`：只用公開事件重建桌面（現金、資產、招募、船、已揭露角色、結果），觀戰者也能安全使用。 |
| `session/usePlayback.ts` | 事件逐筆播放、回合間暫停、略過演出、hot-seat 換人確認與可見的私有資訊。 |
| `session/useSession.ts` | `useSyncExternalStore` 包裝。 |
| `components/InfoTip.tsx` | 點擊說明：`TipProvider`（包在牌桌外層）同時只開一個說明，點同一個、點其他地方或按 Esc 關閉。角色卡、名牌與帳本的資產圖示用浮動說明；事件卡共用開關狀態、原地展開。說明文字由 `rulesText.ts` 依規則數值產生。 |
| `online/onlineClient.ts` | 連線房間的 WebSocket 客戶端：自動重連、套用伺服器訊息，並把對局包成同一個 `GameSession` 介面給牌桌使用。 |
| `online/OnlineScreen.tsx` | 開房（房主密碼）、大廳（加入、成員、座位數、開局）與連線中的牌桌；`/?room=房號` 直接進入。 |
| `table/TableScreen.tsx` | 對局畫面：3D 桌面加上角落介面、決定列、日誌抽屜、結算與換人遮蔽（疊在場景上，不重建場景）。 |
| `table/DecisionDock.tsx` | 七種決定的操作：資產與角色牌排成一列置中站在操作列正上方（不重疊、不用滑過才看得到效果：點選後卡片浮起，效果說明顯示在操作列），部署角色時先選角色牌、再點海上的船（或底部名單）選目標，選中的船有粗外框，按「確認部署」才鎖定（「不部署」也要先選再確認），其餘決定（發起招募、獨資出航、情報重擲、購買資產）也一律「先選取、再按確認」，由 `ConfirmChoice` 與 `AssetPurchase` 處理。 |
| `table/PartnerPicker.tsx`、`table/PartnerCard.tsx`、`table/partnerChoice.ts` | 應徵與挑選夥伴階段的「選取 → 看資訊 → 確認」：點島（或底部名單）選取，島嶼出現金色外框，資訊卡**掛在被選的島上**（`TableScene` 的 `islandCard`，由 `LabelTracker` 釘在島上方；上方沒空間時翻到島下方；位於桌面遠端中間的島則開在島的左側，避免蓋住巴扎港；一律限制在事件卡與操作列之間），顯示該商會的公開資金、資產與建築，以及「與他合資」的合作好處（`jointBenefits.ts`：雙方出資、抵達各分的收入，並依規則 §6／§8 列出造船廠折抵、貿易交易所加成與「對方的打撈公司／貿易交易所無法從這艘船獲利」；只有發起人的資產提供合資加成，所以應徵與挑選兩個階段的算法不同；不含市場事件與走私）；建築晶片要點開才顯示能力說明（未看過的有呼吸光點）。底部只留名單、「不應徵／都不選」與確認鈕；不應徵也要先選取再確認。黑錢不會出現。`partnerChoice` 從合法行動算出候選與可確認的行動。 |
| `scene/BuildSite.tsx`、`scene/buildMath.ts` | 資產建築的完工演出：對局中新買的建築（不是畫面一出現就在島上的）會像 loading 一樣從地面長高（`riseScale`，快完成時略微超過再回到原高），建築本體在施工期間是金色發光的著色器（`goldGlow.ts`：底色偏金、一道光帶沿牆面往上跑、輪廓邊緣發亮，完工閃光後淡出），途中冒出金色火花；完成瞬間閃一圈金光、地面擴散金色衝擊環，並噴出一批往上飄的火花（共用黑市熱潮的 Kenney 閃光貼圖，已預先載入，避免第一次買建築時整個場景被 Suspense 暫停）。開發預覽：`/?dev=build`（`&asset=salvage` 換建築、`&t=1.7` 定格在某一秒）。 |
| `table/recruitShow.ts`、`table/useRecruitShow.ts`、`table/RecruitFx.tsx`、`scene/RecruitProps.tsx`、`scene/recruitMotion.ts` | 合資招募的具象演出，依公開事件逐步播放，道具都是 3D 低面數模型（`scene/props/recruitProps.ts`）：發起招募時發起方的島上冒出捲起的羊皮紙，攤開後露出握手獎章並在空中輕輕飄（由桌面狀態畫出，結果出來前一直在；最遠那座島的名牌在島上方，所以它的道具往旁邊移開）；應徵公開時，應徵方放出 3D 信鴿（領巾與翅尖是發信商會的隊色；`scene/props/pigeon.ts`、`scene/PigeonFlight.tsx`）飛向發起方的羊皮紙；撤回招募的羊皮紙捲回去、往上淡出並彈出「撤回招募」；結果公開時依發起方座位順序一組一組演出：成功的配對兩座島同時彈出握手（袖口是雙方隊色，左邊是發起方）、地面擴散光環並噴出金星，標「合作成立」；被拒絕的應徵者島上信封彈出、抖動後撕成兩半，標「合作破裂」；沒人被選的發起方羊皮紙抖動撕開、獎章掉落。握手是把 `public/art/icons/handshake.svg` 的輪廓擠出成 3D（`scene/props/handshakeIcon.ts`、`svgPath.ts`），羊皮紙上的獎章浮雕用同一份輪廓。`recruitShow` 是純函式（誰、什麼時候、多久），`recruitMotion` 是各道具的時間曲線；3D 道具與文字標籤都用實際時間計時，畫面掉幀也不會錯開；`usePlayback` 會在這些事件後多停留讓演出播完，跳過演出時不播。開發預覽：`/?dev=props`（循環播放所有道具，`&t=900` 定格、`&far` 遊戲距離）、`/?dev=pigeon`。 |
| `scene/IslandRing.tsx` | 候選島的淡色呼吸環與已選島的金色粗框。 |
| `table/useLayout.ts`、`table/mobile.css` | 手機版面：依視窗判斷 `desktop`／`portrait`（直式手機，寬 < 700）／`landscape`（橫式手機，高 < 500），寫在場景根節點的 `data-layout` 上。手機上頂端精簡成一列（事件只顯示圖示與名稱，點一下展開說明；直式時回合一行、事件一行），排名改成一排（直式，放在事件下方並留空間給事件展開說明）或窄欄（橫式），手機上不另放帳本，自己的資產與黑錢併在排名列自己那一格；直式時手牌與操作列佔滿底部，手牌可左右滑；島上的角色卡縮成只有圖示的徽章，船標籤縮小。3D 鏡頭的保留區（`TableScene` 的 `SAFE_AREAS`，有手牌時再加 `HAND_HEIGHT`）與浮動卡片的避讓邊界（`LabelTracker` 的 `margins`）都跟著版面與手牌切換；鏡頭換位時平滑移動（`CameraRig`），桌面受寬度限制時在可用範圍內垂直置中。桌機與直式手機的手牌都像《殺戮尖塔》一樣置中站在操作列正上方，橫式手機太矮則放在操作列右側。 |
| `table/EventShowcase.tsx`、`table/eventReveal.ts`、`table/eventShowcase.css` | 事件揭曉卡：市場事件（回合開始）與航海事件（部署鎖定後）公開時，畫面壓暗、中央翻出一張羊皮紙卡（圖示、名稱、效果說明；市場事件金色光暈，航海事件冷藍光暈且遮罩略淺，看得到天氣換上），停留 `SHOWCASE_MS`（3 秒）後縮向左上角事件欄淡出，點一下可提前收起。`usePlayback` 在卡片收起前不播下一筆事件、也不顯示待決定事項；「略過演出」跳過的卡不會補播。 |
| `table/TableHud.tsx` | 左上回合與事件；左下自己的帳本：資金、資產價值與已蓋的建築、只給本人看的黑錢。 |
| `table/useCashFloats.ts`、`table/CashFloats.tsx` | 把新播放的現金異動變成短暫浮起的「+350 G 航運收入」。 |
| `screens/` | `SetupScreen`（模式與座位；手繪木框風格，樣式在 `setup.css`）、`HandoffScreen`（hot-seat 遮蔽）、`ResultScreen`。 |
| `components/` | `PrivateNotes`（只給本人的情報與黑錢）、`EventLog`、`Icon`。 |
| `labels.ts` | 事件、角色、資產與現金異動原因的繁體中文名稱。 |
| `rulesText.ts` | 資產、角色、事件的簡短說明；數值一律取自 `Rules`，不寫死。 |
| `eventText.ts` | `formatLog`：公開事件轉為中文紀錄，對局紀錄腳本與遊戲內日誌共用。 |
| `art.ts` | 佔位美術索引（圖示、背景畫作），每個圖示都有文字符號備援。 |
| `styles.css` | 設定畫面與共用樣式（CSS 變數定義配色）；桌面樣式在 `scene/scene.css`、`table/table.css`。 |

## 3D 桌面（`scene/`）

玩家小島排在橫向較寬的橢圓上（3 人為三角形），圍繞中央的巴扎港，每座島到中央有一條玩家顏色的虛線航道。可見私有資訊的座位（你）排在最靠近鏡頭的位置；觀戰時從第一個座位看，所有商會都掛名牌。對手只顯示船塢、資產建築與上方名牌（資金、資產價值、資產圖示、招募與應徵狀態、本階段是否已決定）。

船在出航後停在自家碼頭；航海事件揭曉後開往航道中段的危險海域，揭露的海盜與護衛會出現在船邊；每個商會這回合出的角色卡也會立在它的島旁（`RoleCard`，和手牌同一種羊皮紙卡面，寫明目標是誰的船；只放在空的海面上，不放在島與中央之間（那裡是航道和船標籤）：左右兩側的島放在島下方、名牌朝畫面中間的那一側，前方的島放在島右側，遠端的島放在島左側；太靠上時往下翻，也不會壓到底部操作列），一直留到回合結束。匿名的走私商人只有被查獲時才出現，卡上蓋「查獲」；自己鎖定的角色在揭曉前（以及沒被查獲的走私）以帶紫色緞帶與紫光的卡顯示「只有你看得到」，hot-seat 換人時隱藏。引擎公布結算摘要（`voyage-modifiers`）時，船名牌上的大骰子從起始值開始，逐項套用修正即時變化（例：5 →「海盜 −1」→ 4），最後依結果變綠（抵達）或變紅（沉沒）；被重擲的船起始標示「重擲後」，若你是鎖定該船的情報商人，骰子會先顯示只有你看得到的原始值再變成重擲值（`dieSteps.ts`）。接著沉船（濺起水花、留下殘骸）或開往巴扎港；每筆現金異動以浮字飄在該商會名牌上（自己的在左下資金圈）。航海事件以天氣改變海面與天空。

| 檔案 | 職責 |
| --- | --- |
| `TableScene.tsx` | 場景組裝：燈光、天氣、島、航道、船、名牌定位與自動取景。 |
| `tableModel.ts` | `buildSceneTable`：把 `Board` 轉成座位順序（你在最前）、玩家顏色（跟座位走，不隨視角改變）與船的航道和狀態。 |
| `Islands.tsx`、`IslandBase.tsx`、`IslandModel.tsx`、`islandBaseShapes.ts` | 玩家小島（固定地基蓋資產建築）與目標島；島體為程序產生的低面數岩壁。選了有 Blender 地基的島（目前是走私港、燈塔島、香料群島、海盜灣、礦山島、船塢島、自由港、要塞島，八座都換了）時，`PlayerIsland` 的 `base` 改畫 `IslandModel`（`public/models/islands/<島>-body.glb`），不畫岩壁、草地與 Kenney 碼頭；會跟著標的物轉向的高台另外一個 GLB（自由港的房子直接站在本體的鋪石臂上，沒有高台，`base.headland: false`）。兩者與水線（`islandBaseShapes.ts`，給浪花與航線測試）都由 `scripts/blender/build-island.py -- <島>` 照 `scripts/blender/island_<島>.py` 產生（共用零件在 `island_kit.py`，設計稿用 `blockout-island.py`），水線寫在 `islandBases/<島>.ts`。 |
| `Ships.tsx`、`Routes.tsx` | 航道（曲線虛線）；船、護衛小艇與海盜船沿航道滑行，可當部署目標點選。 |
| `Effects.tsx` | 沉船場面（衝起後落回的水冠、兩圈有高度的低面數浪圈往外擴散、水花、殘骸旁冒出的氣泡、浮出後漂開再沉下的木桶與木箱，只在畫面上發生沉沒時播放一次）；殘骸本身的傾斜在 `Ships.tsx`。 |
| `Storm.tsx`、`stormMath.ts` | 暴風雨事件：往左下斜打的低面數雨絲，以及每 3～9 秒一次打在桌面遠側島嶼空隙海面上的閃電（鋸齒光束、落點閃光，整個桌面跟著閃兩下）。閃電時間跟著真實時鐘走。在著色器預熱的場景裡（`OffstageContext`）閃電一直顯示，讓它的線條與落點閃光也先編譯好，否則第一道閃電落下時會卡一下。 |
| `Wind.tsx`、`windMath.ts` | 順風事件：Wind Waker 風格的風線，在島的台地上方往左下（與雨同向）掃過桌面；每條線從頭畫出、往前滑、再從尾巴收掉，兩端收細，帶一點 S 形擺動（不繞圈：直立的圈從桌面鏡頭看會變成 Ω 形）。 |
| `SeaFog.tsx`、`fogMath.ts` | 海霧事件：貼著海面、平躺的柔和霧帶（霧團圖片由 canvas 即時畫出，不用外部素材），順著風向往左下慢慢漂、濃淡緩緩起伏；島的懸崖、碼頭和船會從霧裡冒出來。漂出桌面的霧帶從另一側回來，邊緣先淡出所以不會突然跳出。 |
| `Night.tsx`、`nightMath.ts` | 無月之夜事件：參考 Dorfromantik 的夜晚模式做成月夜而非全黑——深藍天空、比島亮的藍灰海面、偏灰藍的月光與補光（`WeatherLook.fill`），開放海面鋪滿細長的白色浪痕（`seaLines`），浪痕與岸邊浪花都帶一點白色微光（`seaGlow`），在暗處也看得到；海面以島嶼群為中心往畫面四角壓暗（`WeatherLook.vignette`，在海面著色器裡做，只影響海）；每座島靠碼頭的台地上立一根燈柱（木柱、暖橘燈箱與小屋頂，光暈與照在草地上的微弱閃爍點光源）；航行中的船在桅杆上掛燈籠（`VoyageShip` 的 `lantern`）。暖光只當點綴。 |
| `GoldRush.tsx`、`goldMath.ts` | 黑市熱潮事件：金色的星星與光點（Kenney Particle Pack 的三張閃光貼圖，放在 `public/art/particles/`，當透明度遮罩用，任何海色上都保持金色），多數從巴扎港一帶（約四成直接從疊市飄起）、少數從整個桌面冒出，邊旋轉閃爍邊往上飄，再淡出。 |
| `Clouds.tsx`、`cloudMath.ts` | 晴天、風平浪靜（與沿用晴天設定的順風）的浮雲：每朵是一整塊低面數雲團（單一多面體拉長壓扁、頂部隆起、底部壓平，不是多顆圓球拼成），略帶自發光保持白色、微透明，只出現在桌面遠側、畫面上大約與遠側島嶼同高的一帶（最多 4 朵），水平往畫面左側慢慢飄，漂出桌面後從另一側回來；海面上依陽光方向落下柔和的淡雲影（不用即時陰影，以免切出像礁石的深色硬邊）。雲量由 `WeatherLook.clouds` 決定。晴天與風平浪靜的海面也有零星白色浪痕（`seaLines`，不發光）。 |
| `Spray.tsx`、`sprayBursts.ts` | 低面數水珠（共用的粒子池）：`ShoreSpray` 是浪打上島岸時激起的水花，隨機落在各島岸線上，天氣越差越頻繁、噴得越高；`CrestSpray` 是浪高明顯高於晴天時（巨浪、暴風雨），開放海面浪頂碎開、順風飛散的水花。 |
| `dieSteps.ts` | 骰子動畫的每一步數值與說明；播放節奏依最長的骰子決定。 |
| `SceneLabels.tsx`、`ScreenLabels.tsx` | 島與船上方的 DOM 名牌；把 3D 位置投影成畫面座標（drei `<Html>` 在實測中會遺失內容）。 |
| `CameraRig.tsx` | 固定俯角、依畫面大小自動取景：島嶼與名牌必須落在上方事件列與下方操作列之間的安全區。 |
| `Sea.tsx`、`seaWave.ts`、`seaFoam.ts`、`islandShape.ts`、`weather.ts`、`SwellContext.tsx`、`WeatherFog.tsx` | 起伏的低面數海面，以及各航海事件的天空、海色、霧、光線與浪況（`Swell`：浪高、浪速、船隻搖晃、浪花量；海面用平滑著色，大浪時不會碎成馬賽克）。浪花由 `seaFoam.ts` 的著色器畫在每座島的實際岸線外（Blender 地基的島用建模時在海平面切出的水線線段 `islandBases/<島>.ts` 的 `foam`，經 `islandShape.islandFoam` 放到桌上，存在浮點貼圖裡、每個像素只算附近那座島；其他島用 `islandShape.ts` 從懸崖幾何算的 11 點岸線），風平浪靜時只有細細一條，天氣越差越寬越翻騰；只有暴風雨、巨浪時開放海面才加淡淡的細紋，不改海色；浪況切換時數秒內平滑過渡；浪高公式在 `seaWave.ts`，浪況與浪的相位由 `SwellProvider` 推進，海面、船隻與浪頂水花共用同一份。霧距依鏡頭實際距離縮放，桌面放大或換畫面尺寸時不會把島吞掉。開發模式可用 `?weather=storm` 等網址參數直接預覽各事件的海面。 |
| `Model.tsx`、`layout.ts` | Kenney 模型載入與座位、航道、資產建築地基位置。 |
| `buildings/` | 四種資產建築（造船廠、航運保險、打撈公司、貿易交易所）的原創低面數模型：`designs.ts` 以零件資料描述造型，`kit.ts` 是共用零件庫（柱、窗、木桶、屋頂等），`materials.ts` 是取自 Kenney Pirate Kit 色表的漸層材質；`polyhedra.ts` 把零件轉成多邊形，`partArrays.ts` 把多邊形寫成三角形陣列（位置、法線、頂點色；先數好三角形數量再直接寫入定長陣列，色票的顏色只換算一次，因為桌面出現前有上百個模型要拼），`Building.tsx` 的 `geometryFromParts` 把它包成一個網格。設計圖 [`docs/art/buildings-blueprint.svg`](../../docs/art/buildings-blueprint.svg) 由同一份資料以 `npm run art:buildings` 產生（`scripts/iso-painter.ts` 逐面判斷前後順序）。選島後換上的島嶼造景（招牌建築、樹、岩塊、超大礦山（山腰有火車頭拉礦車的軌道）、獨立的海蝕拱門、側躺修船的海盜船、風力鋸木坊、商館街、星形要塞、燒煤燈塔）在 `islands/`（每座島一個檔，`landmarks.ts` 合併成 `LANDMARK_DESIGNS`；`Landmark.tsx` 繪製；`GLOWING_MATS` 的金銀財寶以不受光照的材質呼吸發亮，設計可列出 `glints` 星光閃爍點、會轉的 `rotor`（風車翼）、會飄的 `flags`（旗面切成直條，由著色器做波浪）、`flame` 材質搖曳的火舌、`smoke` 一顆顆飄散的煙球（`smokeBall.ts`）、沿 `railway.ts` 鋪的軌道循環穿過隧道、火車頭冒煙的 `train` 礦車列（`LandmarkTrain.tsx`）、沿 `seaLoop.ts` 海上路線循環並隨浪起伏的 `boat` 小船（`LandmarkBoat.tsx`：香料群島的三角帆船、走私港穿過海蝕拱門的划艇）、沿 `birdFlight.ts` 空中路線盤旋的 `birds`（`LandmarkBirds.tsx`、`islands/birds.ts`：燈塔海鷗、香料群島吸蜜鸚鵡）、自由港運河上的 `barges` 貨船（`islands/canal.ts`、`LandmarkBarges.tsx`：過階梯式船閘下到碼頭、經過時抬起關卡欄杆）與走來走去的 `walkers` 市民（`islands/people.ts`、`LandmarkWalkers.tsx`）、要塞稜堡輪流鳴放的 `salute` 禮砲（`islands/salute.ts`、`LandmarkSalute.tsx`：砲身壓扁、彈長、後座力的卡通變形，砲口火舌與光暈，火藥煙球），以及夜晚亮起的 `lights` 火光（`signal` 燈會打暗號）與 `beacon` 燈塔旋轉光束；`rotor` 設 `swing` 可改成來回擺，加 `load` 可吊起放下東西（碼頭吊桿）；零件可用 `tilt` 整個繞水平軸傾斜），中央的巴扎港（疊市）是 `islands/market.ts` 的零件與 `MarketIsland.tsx`（地面是 Blender 做的城鎮 `public/models/islands/market-body.glb`〔`scripts/blender/build-market.py` 產生，水線與城鎮尺寸在 `islandBases/market.ts`；岸街、四座斜切的船渠、大石階與雙柱、五種房子背靠背的街區，只照 4 人座位設計；docs/art/island-base-research.md §25〕、台地、每層的樓梯〔第一層正面是有半途平台、擋牆與門的大台階，上兩層是貼牆的側梯：平台、順著踏面的扶手、最上面平台圍起來、轉進上一層時穿過一道門；docs/art/island-base-research.md §25.9～25.10〕、攤位、會收放的條紋棚、逐盞點亮的燈籠與點燈人、翻牌的價格板、報價鐘、船渠上岸平台的貨箱與挑夫：挑夫從船邊走上船渠側碼頭、上岸平台、大石階、鋪石街到疊市，路線在 `marketDocks.ts`；45° 岸街暗巷口有一堆放大的走私貨箱 `ContrabandPile.tsx`〔位置在 `marketDocks.contrabandPile`〕，朝海的箱面以 canvas 貼圖噴上型板字 CONTRABAY 與朱印，近看在 `/v07.html?dev=market&view=crates`；動態時間在 `marketMotion.ts`，零件可用 `spin` 繞 y 軸轉），各島怎麼擺在 `src/ui-v07/scene/islandScenery.ts`，設計圖 [`docs/art/islands-blueprint.svg`](../../docs/art/islands-blueprint.svg) 由 `npm run art:islands` 產生（兩張設計圖共用 `scripts/iso-shade.ts` 著色）。風格規則見 [`docs/art/lowpoly-style.md`](../../docs/art/lowpoly-style.md)，製作流程見 `.claude/skills/lowpoly-model`。 |

## 開發工具（`dev/`，只在 `npm run dev` 啟用）

| 檔案 | 職責 |
|---|---|
| `SinkPreview.tsx` | 沉船與岸邊水花預覽頁 `/?dev=sink`：一艘船每輪沉一次，可加 `&weather=storm` 等切換海況、`&sail` 讓船不沉，可用滑鼠轉動視角。 |
| `ModelPreview.tsx` | 模型預覽頁 `/?dev=models`：參數 `assets`（逗號分隔）、`mode=solo`（單棟）、`view=dock\|back\|far\|top`、`color`（旗幟色）、`island`（V0.7 島 id，如 `spice-isles`、`mine`，顯示該島的地面與造景）。 |
| `capture.ts` | `window.bmgCapture()`：以原始解析度讀取 3D 畫面，送給 `npm run capture -- <輸出檔>`（`scripts/capture-receiver.py`）存檔。 |
| `uiMock/` | UI 風格樣張 `/?dev=ui-mock`：固定的第 1 回合部署畫面，參數 `v=flat\|props\|mix`（無底板／3D 道具／淺木＋羊皮紙混合）、`font=wenkai\|iansui\|song`、`tone=now\|ftk`。字體以 Google Fonts 載入（僅樣張），紙與木紋貼圖在 `docs/ui/mockups/tex/`。說明見 [`docs/ui/style-guide.md`](../../docs/ui/style-guide.md)。 |

## 呈現規則

- **事件演出：** 公開事件逐筆播放（`eventDelay`），市場與航海事件揭曉時以全螢幕卡片停留 3 秒；3D 場景載入（含特效預熱）完成前不開始播放，第 1 回合的市場事件卡才看得到背後的島；每回合開始前暫停，等玩家按「進入下一回合」；「略過演出」直接跳到下一個暫停點。播放追上最新事件後才顯示待決定事項。
- **hot-seat：** 每當要做決定的座位換人（公開決定也一樣），先顯示「請將裝置交給 ○○」；兩次決定之間不顯示任何座位的私有資訊；桌子維持面向上一位玩家，下一位確認後才轉向他，取景範圍固定不縮放。
- **角色揭露：** 引擎依情報商人 → 護衛 → 海盜 → 走私商人送出揭露事件，UI 逐組播放；自己已鎖定的角色在揭露前只以虛線標記顯示給自己。

## 美術素材

佔位素材放在 `public/art/`（圖示 `icons/<key>.svg`、畫作 `paintings/<key>.jpg`、自製 UI 零件 `ui/*.svg`，由 `npm run art:ui` 產生，再由 `npm run art:ui:png` 輸出成畫面實際使用的 2 倍與 3 倍圖檔（`ui/*.png`，有紙紋的幾張是 `ui/*.webp`）；對局 HUD 的手繪外觀在 `table/hudSkin.css`（試用中），取用方式見 `art.ts` 的 `uiArtUrl`／`uiArtImage`／`uiArtVars`）與 `public/models/pirate-kit/`（Kenney Pirate Kit，CC0），來源與授權見 [`public/art/SOURCES.md`](../../public/art/SOURCES.md)。圖示為 CC BY 3.0，**必須保留作者標示**（設定畫面底部）。

## 待辦

- 結算演出進階：金幣以 3D 物件從巴扎港飛回島上、抵達時的靠港動作。
- 中央島正式命名。
- 手機直式版面。
- 元件測試（目前只測 `session/`、`scene/tableModel.ts` 與 `scene/buildings/` 的邏輯）。
