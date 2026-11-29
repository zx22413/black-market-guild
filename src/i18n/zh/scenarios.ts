// Chinese messages for the tutorial role scenarios, seats, coach and stage scripts (src/v07/tutorial).
// Keys start with `scenarios.`; add the English in ../en/scenarios.ts (the catalog test fails while one is missing).

export const scenariosZh = {
  // Seats (the bots' guild names match the menu's).
  'scenarios.seat.you': '你',
  'scenarios.seat.vande': '凡德商行',
  'scenarios.seat.tide': '黑潮會',
  'scenarios.seat.anchor': '金錨公會',

  // Shared steps.
  'scenarios.deploy.title': '部署角色',
  'scenarios.deploy.line1': '出航決定好後，大家偷偷派一個角色，也可以不派，沒出航也能派，最後一起翻開。',
  'scenarios.deploy.line2': '派角色要付部署費，派過要休息 {count} 回合。',
  'scenarios.watch.title': '看結算',
  'scenarios.done.title': '情境完成',
  'scenarios.refund.half': '一半',
  'scenarios.ownShip.title': '你的船已經出航',
  'scenarios.ownShip.line': '這課你的船已經裝好 1 木材、1 香料出航了。',
  'scenarios.notSailing.title': '你這回合不出航',

  // Guard.
  'scenarios.guard.title': '護衛',
  'scenarios.guard.summary': '守住自己的船：骰值 +1。',
  'scenarios.guard.explain': '護衛守自己的船，骰值 +{mod}。你看不到自己擲幾，但{ship}只有最終值 1 會沉，加 {mod} 就不會沉了。',
  'scenarios.guard.todo': '派護衛守自己的船（部署費 {fee} G）。',
  'scenarios.guard.watch': '角色翻開後，看你的船：擲幾、護衛加多少、到沒到。',
  'scenarios.guard.closeTitle': '差一點就沉了',
  'scenarios.guard.close1': '你擲到 1，本來會沉；護衛加 {mod} 變 2，撐住了。',
  'scenarios.guard.close2': '碰上「月黑風高」，有護衛的船 {event}，護衛就白派了。',
  'scenarios.guard.next': '下一課：海盜。',

  // Pirate.
  'scenarios.pirate.title': '海盜',
  'scenarios.pirate.summary': '攔截對手的船，分走一部分貨值。',
  'scenarios.pirate.sailing': '這課你不出航，只派角色。{vande}和{tide}出航了。',
  'scenarios.pirate.explain1': '海盜讓一艘船 {mod}。船沉了，海盜分走貨值的 {sink}%。',
  'scenarios.pirate.explain2': '最終值 2 還會到港，海盜分走船東收入的 {dock}%，3 以上就拿不到。攔到通緝者的船，銀行再多給 {bonus} G。',
  'scenarios.pirate.todo': '派海盜鎖定{vande}的船（部署費 {fee} G）。',
  'scenarios.pirate.watch': '看{vande}的船會不會被海盜的 {mod} 拖下水。',
  'scenarios.pirate.hitTitle': '擊沉',
  'scenarios.pirate.hit1': '{vande}擲到 2，海盜 {mod} 變 1，沉了，貨值的 {sink}% 歸你。',
  'scenarios.pirate.hit2': '碰上「海霧」，被海盜盯上的船反而 +{fog}。',
  'scenarios.pirate.next': '下一課：海關。',

  // Customs.
  'scenarios.customs.title': '海關',
  'scenarios.customs.summary': '指名對手船上的一種貨，抵達時優先拿走。',
  'scenarios.customs.sailing': '這課你不出航。{vande}載著貨出航了。',
  'scenarios.customs.explain1': '海關盯一艘別人的船，指名一種貨。那種貨送到港幾箱，錢就全歸你，船上沒有就白派。',
  'scenarios.customs.explain2': '船上的走私商人也會被抓，罰 {fine} G，私貨的錢歸你。',
  'scenarios.customs.todo': '派海關鎖定{vande}的船，指名{arms}（部署費 {fee} G）。',
  'scenarios.customs.watch': '看{vande}的船：到港後，軍火的錢先歸你。',
  'scenarios.customs.seizeTitle': '沒收',
  'scenarios.customs.seize': '{vande}的船到港，軍火的錢歸你，{vande}只賣到木材。',
  'scenarios.customs.next': '下一課：走私商人。',

  // Smuggler.
  'scenarios.smuggler.title': '走私商人',
  'scenarios.smuggler.summary': '搭別人的船夾帶私貨；遇到海關就會被抓。',
  'scenarios.smuggler.sailing': '這課你不出航。{vande}和{tide}出航了。',
  'scenarios.smuggler.explain1': '走私商人搭別人的船夾帶私貨，自己不用出航。船平安到港、船上沒有海關，你就從船東那裡抽 {value} G。',
  'scenarios.smuggler.explain2': '船上有海關就被抓，罰 {fine} G。船沉了又有海盜，私貨會被搶。',
  'scenarios.smuggler.todo': '選一艘對手的船夾帶私貨。',
  'scenarios.smuggler.watch': '角色翻開時，看你搭的船上有沒有海關。',
  'scenarios.smuggler.revealTitle': '揭曉',
  'scenarios.smuggler.reveal1': '{anchor}的海關上了{tide}的船，搭那艘會被抓，搭{vande}的就成功了。',
  'scenarios.smuggler.reveal2': '這回合「黑市熱絡」，私貨從 {value} G 漲成 {rush} G。',
  'scenarios.smuggler.next': '下一課：掩護。',

  // Cover.
  'scenarios.cover.title': '掩護',
  'scenarios.cover.summary': '走私商人派在自己船上，擋海關沒收和軍火查扣。',
  'scenarios.cover.tooMuchTitle': '軍火太多了',
  'scenarios.cover.tooMuch1': '這課你的船裝了 1 木材、1 軍火出航。',
  'scenarios.cover.tooMuch2': '軍火這回合「需」是 {demand}，你那箱送到就會被查扣。',
  'scenarios.cover.explain1': '走私商人派在自己船上叫「掩護」：船上的軍火不會被查扣，海關也沒收不了。',
  'scenarios.cover.explain2': '掩護不抽錢，也不會被罰。',
  'scenarios.cover.todo': '派走私商人上自己的船。',
  'scenarios.cover.watch': '角色翻開時，看誰盯上你的船。',
  'scenarios.cover.missTitle': '海關落空',
  'scenarios.cover.miss': '{anchor}派海關指名你的軍火。你有掩護，他一毛都拿不到。',
  'scenarios.cover.inspectTitle': '查緝也擋下',
  'scenarios.cover.inspect': '軍火超過需求，查緝來了。你有掩護，那箱軍火保住了，等一下賣得到錢。',
  'scenarios.cover.next': '下一課：外交官。',

  // Diplomat.
  'scenarios.diplomat.title': '外交官',
  'scenarios.diplomat.summary': '猜哪個角色會衝著你的船來；猜中就作廢它並向對手拿錢。',
  'scenarios.diplomat.explain1': '外交官守自己的船，猜哪個角色會被派上來，護衛、海盜、走私商人、海關都能猜。',
  'scenarios.diplomat.explain2': '猜中，那個角色作廢，被作廢的對手每人付你 {take} G。猜錯，退你{refund}部署費。',
  'scenarios.diplomat.todo': '派外交官守自己的船，猜{pirate}（部署費 {fee} G）。',
  'scenarios.diplomat.watch': '角色翻開時，看有沒有人真的派海盜來。',
  'scenarios.diplomat.hitTitle': '猜中了',
  'scenarios.diplomat.hit': '{tide}派海盜盯你的船，被你的外交官作廢了，海盜的 {mod} 沒生效，還付你 {take} G。',
  'scenarios.diplomat.next': '角色教學到這裡結束。',
} as const;
