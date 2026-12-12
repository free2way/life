import { Branch, Element, Stem } from './types';

export interface QiongTongEntry {
  season: '春' | '夏' | '秋' | '冬';
  climate: string;
  primary: Element;
  secondary: Element;
  quote: string;
  explanation: string;
}

export function getSeason(monthBranch: Branch): '春' | '夏' | '秋' | '冬' {
  if (['寅', '卯', '辰'].includes(monthBranch)) return '春';
  if (['巳', '午', '未'].includes(monthBranch)) return '夏';
  if (['申', '酉', '戌'].includes(monthBranch)) return '秋';
  return '冬';
}

// 综合《穷通宝鉴》十干十二月调候总纲
export function getQiongTongGuidance(dayMaster: Stem, monthBranch: Branch): QiongTongEntry {
  const season = getSeason(monthBranch);
  const key = `${dayMaster}_${monthBranch}`;

  // 高频/经典细化条目优先
  const specific: Record<string, QiongTongEntry> = {
    庚_申: {
      season: '秋',
      climate: '生于孟秋申月，金气刚锐肃杀渐起，寒意萌动而未入深冬，最忌厚土埋金或寒湿晦火，最喜木火相济炼金成器。',
      primary: '木',
      secondary: '火',
      quote: '《穷通宝鉴·七月庚金》：“七月庚金，刚锐极矣，专用丁火锻炼，次取甲木引丁；无丁用丙，必借木生，方成大器。”',
      explanation: '秋金顽刚，须火炼方成钟鼎之器，须木疏土引火方有真源；金白水清虽增聪明才华，然无木通关则水火相战。',
    },
    庚_酉: {
      season: '秋',
      climate: '生于仲秋酉月，秋气正肃，金旺至极，羊刃司权，须丁火熔炼、甲木引火，次取丙火照暖。',
      primary: '火',
      secondary: '木',
      quote: '《穷通宝鉴·八月庚金》：“八月庚金，刚锐之极，专用丁火锻炼，甲木引丁，次用丙火。”',
      explanation: '仲秋羊刃顽金，非旺火不能成器，非甲木不能助火长明。',
    },
    甲_寅: {
      season: '春',
      climate: '孟春余寒犹存，嫩木初发，先取丙火解冻向阳，次用癸水滋润。',
      primary: '火',
      secondary: '水',
      quote: '《穷通宝鉴·正月甲木》：“正月甲木，初春尚有余寒，得丙癸逢，富贵双全。”',
      explanation: '春初寒木喜向阳，有火暖局则生机勃发，有水滋润则枝叶荣茂。',
    },
    甲_卯: {
      season: '春',
      climate: '仲春羊刃当令，木势极旺，喜庚金劈甲削枝、丁火泄秀引通。',
      primary: '金',
      secondary: '火',
      quote: '《穷通宝鉴·二月甲木》：“二月甲木，阳壮木渴，借水滋润，庚金为用，丁火次之。”',
      explanation: '春旺之木需修剪成栋梁，金火配合则贵气自生。',
    },
    丙_午: {
      season: '夏',
      climate: '仲夏火炎土燥，阳气炽烈，急需壬水调候既济，庚金发水源。',
      primary: '水',
      secondary: '金',
      quote: '《穷通宝鉴·五月丙火》：“五月丙火，阳极炎威，专用壬水，庚金发水之源，方成既济。”',
      explanation: '盛夏烈日得江河映照，威严而不暴躁，方主大格局。',
    },
    壬_子: {
      season: '冬',
      climate: '仲冬严寒水冻，阳刃奔流，最喜戊土筑堤止水、丙火照暖解冻。',
      primary: '火',
      secondary: '土',
      quote: '《穷通宝鉴·十一月壬水》：“十一月壬水，阳刃帮身，较前更旺，先取戊土，次用丙火。”',
      explanation: '寒冬旺水非丙不暖，非戊不收，火土相济则奔流归海、气象宏阔。',
    },
  };

  if (specific[key]) return specific[key];

  // 按十干×四季通用《穷通宝鉴》调候法则
  const byStemSeason: Record<string, QiongTongEntry> = {
    甲_春: {
      season: '春',
      climate: '春木当令，初春余寒喜火暖，仲暮春旺极喜金裁、火泄。',
      primary: '火',
      secondary: '金',
      quote: '《穷通宝鉴·春月甲木》：“春木生发，余寒用丙，旺极用庚，木火通明则秀。”',
      explanation: '得阳光温暖与金器修剪，方成栋梁之材。',
    },
    甲_夏: {
      season: '夏',
      climate: '夏木炎燥，枝叶焦渴，急需癸水滋润、庚金生水为调候第一要务。',
      primary: '水',
      secondary: '金',
      quote: '《穷通宝鉴·夏月甲木》：“夏月甲木，根干叶枯，先取癸水，次取庚辛发源。”',
      explanation: '火炎木焚之象，得甘露润根，顿显生机与贵气。',
    },
    甲_秋: {
      season: '秋',
      climate: '秋金司令，木气渐凋，喜丁火制金护木、壬癸水润木养根。',
      primary: '火',
      secondary: '水',
      quote: '《穷通宝鉴·秋月甲木》：“秋木气退，金强克木，先用丁火制金，次用壬癸滋木。”',
      explanation: '秋木需火制杀、水涵根，方能逆势挺拔。',
    },
    甲_冬: {
      season: '冬',
      climate: '冬寒水冻，寒木不发，专用丙丁火照暖除寒，次用戊土培根。',
      primary: '火',
      secondary: '土',
      quote: '《穷通宝鉴·冬月甲木》：“冬月甲木，天寒地冻，非丙火不能解冻发荣。”',
      explanation: '寒谷回春全赖阳火，暖局一成，万象生辉。',
    },
    乙_春: {
      season: '春',
      climate: '春花柔木，初春喜丙火向阳、癸水雨露相济。',
      primary: '火',
      secondary: '水',
      quote: '《穷通宝鉴·春月乙木》：“春乙喜阳和雨露，丙癸兼全，花木向荣。”',
      explanation: '柔木逢春，得阳光滋润则秀气舒展、人缘通达。',
    },
    乙_夏: {
      season: '夏',
      climate: '夏令炎蒸，柔木易焦，专用癸水润泽，忌燥土烈火过重。',
      primary: '水',
      secondary: '金',
      quote: '《穷通宝鉴·夏月乙木》：“夏月乙木，木性枯焦，全仗癸水滋润。”',
      explanation: '润局为先，水润则灵慧与财气并行。',
    },
    乙_秋: {
      season: '秋',
      climate: '秋气肃杀，桂花飘香，喜丙火暖金护木、癸水滋荣。',
      primary: '火',
      secondary: '水',
      quote: '《穷通宝鉴·秋月乙木》：“秋乙喜丙火制金，癸水润根，则柔中带贵。”',
      explanation: '火制秋金之肃杀，水养柔木之生机。',
    },
    乙_冬: {
      season: '冬',
      climate: '冬寒雪压，柔木冻缩，专取丙火照暖，戊土培植。',
      primary: '火',
      secondary: '土',
      quote: '《穷通宝鉴·冬月乙木》：“寒木向阳，唯丙火可解严寒，得之则贵。”',
      explanation: '得暖阳照耀，柔韧之中自见转机与贵人。',
    },
    丙_春: {
      season: '春',
      climate: '春火渐升，木旺母强，喜壬水映照既济，忌湿木塞火。',
      primary: '水',
      secondary: '木',
      quote: '《穷通宝鉴·春月丙火》：“春丙阳气舒升，得壬水映照，江晖相映成奇。”',
      explanation: '火炎得水济，方见气度恢宏。',
    },
    丙_夏: {
      season: '夏',
      climate: '夏火极炽，炎威迫人，急用壬癸水调候降温，庚辛金助水之源。',
      primary: '水',
      secondary: '金',
      quote: '《穷通宝鉴·夏月丙火》：“夏丙威烈，专取壬水济火，庚金发源。”',
      explanation: '水火既济方为大格，否则易燥急损耗。',
    },
    丙_秋: {
      season: '秋',
      climate: '秋阳渐退，金水进气，喜甲木生扶、壬水辅映。',
      primary: '木',
      secondary: '水',
      quote: '《穷通宝鉴·秋月丙火》：“秋丙气渐衰，须甲木生火，方能光辉不坠。”',
      explanation: '木火相生，再得水映，名利双全。',
    },
    丙_冬: {
      season: '冬',
      climate: '冬日寒微，水旺克火，专用甲木生扶、戊土制水。',
      primary: '木',
      secondary: '土',
      quote: '《穷通宝鉴·冬月丙火》：“冬丙弱而寒，唯甲木生助、戊土止水方发。”',
      explanation: '木暖火明，土遏寒流，晚发有成。',
    },
    丁_春: {
      season: '春',
      climate: '春丁得旺木之生，喜甲木引燃、庚金劈甲，防湿木郁火。',
      primary: '木',
      secondary: '金',
      quote: '《穷通宝鉴·春月丁火》：“春丁喜庚劈甲引丁，灯烛长明。”',
      explanation: '甲庚配合，文才智慧与执行力俱佳。',
    },
    丁_夏: {
      season: '夏',
      climate: '夏丁炎盛，须壬癸水润局降温，甲木引灯不熄。',
      primary: '水',
      secondary: '金',
      quote: '《穷通宝鉴·夏月丁火》：“夏丁乘旺，须水济燥，金发水源。”',
      explanation: '润而不灭，明而不躁。',
    },
    丁_秋: {
      season: '秋',
      climate: '秋金当令，丁火正好炼金，最喜甲木引灯、丙火助威。',
      primary: '木',
      secondary: '火',
      quote: '《穷通宝鉴·秋月丁火》：“秋丁专取甲木引丁，庚金劈甲，方成贵格。”',
      explanation: '木火通明炼秋金，才华变现力强。',
    },
    丁_冬: {
      season: '冬',
      climate: '冬丁微弱，严寒水盛，专用甲木生火、戊土制水。',
      primary: '木',
      secondary: '火',
      quote: '《穷通宝鉴·冬月丁火》：“冬丁虽弱，得甲木引燃，亦能照亮寒夜。”',
      explanation: '得印比扶持，沉稳蓄势后必有建树。',
    },
    戊_春: {
      season: '春',
      climate: '春土受旺木克疏，寒气未尽，专取丙火暖土化煞，次用甲木疏通。',
      primary: '火',
      secondary: '木',
      quote: '《穷通宝鉴·春月戊土》：“春戊无丙不暖，无甲不灵，火木相济为上。”',
      explanation: '火暖生土，木疏防滞，厚重而通达。',
    },
    戊_夏: {
      season: '夏',
      climate: '夏土焦燥龟裂，急需壬癸水润泽，甲木疏松。',
      primary: '水',
      secondary: '木',
      quote: '《穷通宝鉴·夏月戊土》：“夏土炎燥，先取癸水润泽，次用甲木疏劈。”',
      explanation: '润土方能生万物，水到则财官俱活。',
    },
    戊_秋: {
      season: '秋',
      climate: '秋金泄土，寒气渐生，喜丙火暖土生身、癸水润泽。',
      primary: '火',
      secondary: '水',
      quote: '《穷通宝鉴·秋月戊土》：“秋土气泄，喜丙火照暖，癸水相济。”',
      explanation: '火土相生则根基稳固，水润则财气流通。',
    },
    戊_冬: {
      season: '冬',
      climate: '冬土冻结，寒湿凝滞，专用丙火解冻，甲木辅之。',
      primary: '火',
      secondary: '木',
      quote: '《穷通宝鉴·冬月戊土》：“冬戊寒冻，非丙火不能生发。”',
      explanation: '阳火一出，冻土成沃野，事业随之开泰。',
    },
    己_春: {
      season: '春',
      climate: '春田湿寒，木旺克土，专用丙火暖照，次用癸水滋润。',
      primary: '火',
      secondary: '水',
      quote: '《穷通宝鉴·春月己土》：“春己湿寒，得丙火暖之，万物萌生。”',
      explanation: '暖阳之下田园生发，贵人提携有力。',
    },
    己_夏: {
      season: '夏',
      climate: '夏田干涸，急用癸水浇灌，丙火不可过烈。',
      primary: '水',
      secondary: '金',
      quote: '《穷通宝鉴·夏月己土》：“夏己焦枯，专取癸水滋润，方成良田。”',
      explanation: '水润则财源丰沛，心性从容。',
    },
    己_秋: {
      season: '秋',
      climate: '秋收之后田土虚寒，喜丙火温养，癸水润土。',
      primary: '火',
      secondary: '水',
      quote: '《穷通宝鉴·秋月己土》：“秋己金旺泄气，喜丙火生助、癸水润泽。”',
      explanation: '暖润相宜，稳健积财。',
    },
    己_冬: {
      season: '冬',
      climate: '冬田冰封，湿寒极重，非丙火照暖不能发越。',
      primary: '火',
      secondary: '土',
      quote: '《穷通宝鉴·冬月己土》：“冬己寒湿，专用丙火暖局，离火不可。”',
      explanation: '火运一到，冰消雪融，运势豁然开朗。',
    },
    庚_春: {
      season: '春',
      climate: '春木旺而金休囚，余寒未退，喜丁火炼金、甲木引火，身弱则须土金生扶。',
      primary: '土',
      secondary: '火',
      quote: '《穷通宝鉴·春月庚金》：“春金柔弱，喜土生金，再得丙丁照炼。”',
      explanation: '先培根基，再行锻造，方堪大任。',
    },
    庚_夏: {
      season: '夏',
      climate: '夏火熔金，顽金过热，急需壬水淬火降温、戊己湿土泄火生金。',
      primary: '水',
      secondary: '土',
      quote: '《穷通宝鉴·夏月庚金》：“夏金遇烈火，专用壬水淬炼，湿土生扶。”',
      explanation: '水火淬炼，刚柔并济。',
    },
    庚_秋: {
      season: '秋',
      climate: '秋金刚锐极旺，专用丁火锻炼、甲木引火疏土，无丁用丙亦须木助。',
      primary: '木',
      secondary: '火',
      quote: '《穷通宝鉴·秋月庚金》：“秋金锐锐最为奇，如逢木火来成局，方成大器。”',
      explanation: '火炼秋金，木为真源，成器则掌权立业。',
    },
    庚_冬: {
      season: '冬',
      climate: '冬金寒冻沉水，急需丙丁火暖金、戊土止水培金。',
      primary: '火',
      secondary: '土',
      quote: '《穷通宝鉴·冬月庚金》：“冬金寒冷，水冷金寒，专取丙丁暖局。”',
      explanation: '火暖土温，寒金出鞘显锋芒。',
    },
    辛_春: {
      season: '春',
      climate: '春辛柔珠，喜壬水淘洗显光泽，己土培根。',
      primary: '水',
      secondary: '土',
      quote: '《穷通宝鉴·春月辛金》：“辛金珠玉，喜壬水淘洗，己土生扶。”',
      explanation: '淘洗出彩，温润清贵。',
    },
    辛_夏: {
      season: '夏',
      climate: '夏火克珠，极怕炎燥，专用壬水救珠，己土湿润。',
      primary: '水',
      secondary: '土',
      quote: '《穷通宝鉴·夏月辛金》：“夏辛怕熔，非壬水不能保全光泽。”',
      explanation: '见水则清凉贵显，逢燥则多劳。',
    },
    辛_秋: {
      season: '秋',
      climate: '秋辛当令清肃，喜壬水淘洗泄秀、甲木疏土防埋珠。',
      primary: '水',
      secondary: '木',
      quote: '《穷通宝鉴·秋月辛金》：“秋辛得壬水淘洗，珠玉生辉，忌厚土埋金。”',
      explanation: '金白水清，才华与精致品味兼备。',
    },
    辛_冬: {
      season: '冬',
      climate: '冬辛寒彻，先取丙火照暖，再借壬水流动防冻。',
      primary: '火',
      secondary: '水',
      quote: '《穷通宝鉴·冬月辛金》：“冬辛寒冻，须丙火解冻，壬水淘洗。”',
      explanation: '暖水淘珠，晚境优雅丰润。',
    },
    壬_春: {
      season: '春',
      climate: '春水泄气于旺木，喜庚金发源、戊土收束。',
      primary: '金',
      secondary: '土',
      quote: '《穷通宝鉴·春月壬水》：“春壬气泄，喜庚金生水，戊土止流。”',
      explanation: '源头不断且有堤岸约束，方成大江格局。',
    },
    壬_夏: {
      season: '夏',
      climate: '夏水涸竭，火炎土燥，专用庚辛金发源、壬癸水比助。',
      primary: '金',
      secondary: '水',
      quote: '《穷通宝鉴·夏月壬水》：“夏壬干涸，非金水相生不能成源。”',
      explanation: '金水得助则才思泉涌，财运充盈。',
    },
    壬_秋: {
      season: '秋',
      climate: '秋金生水，水源丰沛，喜戊土筑堤、丁火财星相济。',
      primary: '土',
      secondary: '火',
      quote: '《穷通宝鉴·秋月壬水》：“秋壬母旺子相，喜戊土制水、丁火为用。”',
      explanation: '有堤防而不泛滥，有财火而显实功。',
    },
    壬_冬: {
      season: '冬',
      climate: '冬水汪洋寒冻，专取丙火暖局、戊土止水。',
      primary: '火',
      secondary: '土',
      quote: '《穷通宝鉴·冬月壬水》：“冬水寒凝，得丙火照暖、戊土为堤，富贵自来。”',
      explanation: '暖局筑堤，格局宏大。',
    },
    癸_春: {
      season: '春',
      climate: '春雨润木，泄气较重，喜辛金发源、丙火暖照。',
      primary: '金',
      secondary: '火',
      quote: '《穷通宝鉴·春月癸水》：“春癸喜辛金生源，丙火照暖。”',
      explanation: '灵秀细致，得源头则持久不竭。',
    },
    癸_夏: {
      season: '夏',
      climate: '夏露易干，急取庚辛金生水、壬癸水扶助。',
      primary: '金',
      secondary: '水',
      quote: '《穷通宝鉴·夏月癸水》：“夏癸至弱，专赖庚辛金发源润局。”',
      explanation: '金水相逢，转枯为荣。',
    },
    癸_秋: {
      season: '秋',
      climate: '秋露清凉，金生水旺，喜丙丁火暖局、甲木泄秀。',
      primary: '火',
      secondary: '木',
      quote: '《穷通宝鉴·秋月癸水》：“秋癸母旺，须丁火暖局、甲木疏通。”',
      explanation: '清润有温度，智慧与实务兼得。',
    },
    癸_冬: {
      season: '冬',
      climate: '冬寒冰凝，专用丙火解冻、辛金辅源。',
      primary: '火',
      secondary: '木',
      quote: '《穷通宝鉴·冬月癸水》：“冬癸严寒，非丙火照暖不能流动生发。”',
      explanation: '冰消露润，逢火木运必显才华。',
    },
  };

  return byStemSeason[`${dayMaster}_${season}`];
}

// 《滴天髓》十干性情原型
export const DAY_MASTER_ARCHETYPE: Record<
  Stem,
  {
    classic: string;
    essence: string;
    keywords: string[];
  }
> = {
  甲: {
    classic: '《滴天髓》：“甲木参天，脱胎要火；春不容金，秋不容土。”',
    essence: '直爽有担当、目标感强、追求向上生长与原则尊严，不喜委曲求全。',
    keywords: ['仁直担当', '向上进取', '原则分明'],
  },
  乙: {
    classic: '《滴天髓》：“乙木虽柔，刲羊解牛；怀丁抱丙，跨凤乘猴。”',
    essence: '外柔内韧、善借势通变、洞察人情细腻，逆境中生命力极强。',
    keywords: ['外柔内韧', '通权达变', '细腻耐力'],
  },
  丙: {
    classic: '《滴天髓》：“丙火猛烈，欺霜侮雪；能煅庚金，逢辛反怯。”',
    essence: '光明磊落、热情爽快、极具感染力与爆发力，然须防急躁直率。',
    keywords: ['光明炽热', '果敢豪爽', '富有感染力'],
  },
  丁: {
    classic: '《滴天髓》：“丁火柔中，内性昭融；抱乙而孝，合壬而忠。”',
    essence: '外静内明、思虑缜密、专注持久，如灯烛照微，极具洞察与韧性。',
    keywords: ['外静内明', '细致专一', '蓄势深远'],
  },
  戊: {
    classic: '《滴天髓》：“戊土固重，既中且正；静翕动辟，万物司命。”',
    essence: '厚重沉稳、讲信用、扛压承重能力强，但有时偏固执、转弯较慢。',
    keywords: ['厚重沉稳', '守信扛压', '大局稳定'],
  },
  己: {
    classic: '《滴天髓》：“己土卑湿，中正蓄藏；不愁木盛，不畏水狂。”',
    essence: '温和包容、精明务实、善于整合资源与默默蓄力，心思细腻。',
    keywords: ['温和务实', '包容蓄藏', '细密筹谋'],
  },
  庚: {
    classic: '《滴天髓》：“庚金带煞，刚健为最；得水而清，得火而锐。”',
    essence: '刚毅果决、重义气、骨头硬不服输、危机时刻扛得住事，极具破局锐气。',
    keywords: ['刚毅果决', '重义扛事', '破局锐气'],
  },
  辛: {
    classic: '《滴天髓》：“辛金软弱，温润而清；畏土之叠，乐水之盈。”',
    essence: '精致敏感、审美与标准极高、外柔而骨子里极有主见与自尊。',
    keywords: ['清润敏锐', '精益求精', '外柔内骄'],
  },
  壬: {
    classic: '《滴天髓》：“壬水通河，能泄金气；刚中之德，周流不滞。”',
    essence: '格局开阔、思维敏捷、适应力与流动性强，喜大舞台与自由施展。',
    keywords: ['格局宏阔', '机变通达', '善谋大势'],
  },
  癸: {
    classic: '《滴天髓》：“癸水至弱，达于天津；得龙而运，功化斯神。”',
    essence: '聪慧灵透、直觉敏锐、润物无声而有韧劲，善于以柔克刚。',
    keywords: ['灵透敏锐', '以柔克刚', '思虑深潜'],
  },
};
