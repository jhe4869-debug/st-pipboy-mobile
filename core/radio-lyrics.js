// 34 首《辐射》电台原声单行同步歌词 / 电台播报字幕库（按 audio.currentTime 精准同步，仅显示单行，清爽不臃肿）
// 格式：[秒数, "单行歌词或电台播报"]
const LYRIC_DB = {
    'Atom Bomb Baby - Diamond City Radio - Fallout 4.mp3': [
        [0,  '♪ Five Stars — Atom Bomb Baby · 钻石城电台 ♪'],
        [6,  'I want her in my wigwam, she’s just the way I want her to be'],
        [13, 'A million times hotter than TNT!'],
        [19, 'Atom bomb baby, little atom bomb, I want her in my wigwam'],
        [26, 'She’s just the way I want her to be, a million times hotter than TNT'],
        [34, 'Atom bomb baby, loaded with power, radioactive as a TV tower'],
        [42, 'A nuclear fission in her soul, loves with electronic control'],
        [50, 'Atom bomb baby, little atom bomb, I want her in my wigwam'],
        [58, 'She’s just the way I want her to be, a million times hotter than TNT'],
        [75, 'Atom bomb baby, boy she can start one of those chain reactions in my heart'],
        [83, 'A big explosion, big and loud, mushrooms me right up on a cloud'],
        [92, 'Atom bomb baby, little atom bomb, I want her in my wigwam'],
        [100,'A million times hotter than TNT!'],
        [116,'Atom bomb baby, sweet as a plum, carriest more wallop than uranium'],
        [124,'When she kisses, there’s no hitch, zero power she turns on a switch']
    ],
    'The Wanderer - Dion And Belmonts.mp3': [
        [0,  '♪ Dion — The Wanderer · 联邦废土金曲 ♪'],
        [9,  'Oh well, I’m the type of guy who will never settle down'],
        [16, 'Where pretty girls are, well you know that I’m around'],
        [23, 'I kiss ’em and I love ’em ’cause to me they’re all the same'],
        [30, 'I hug ’em and I squeeze ’em, they don’t even know my name'],
        [37, 'They call me the Wanderer, yeah the Wanderer'],
        [44, 'I roam around, around, around...'],
        [54, 'Oh well, there’s Flo on my left and there’s Mary on my right'],
        [61, 'And Janie is the girl well that I’ll be with tonight'],
        [68, 'And when she asks me which one I love the best'],
        [75, 'I tear open my shirt and I show “Rosie” on my chest'],
        [82, '’Cause I’m the Wanderer, yeah the Wanderer, I roam around, around, around'],
        [108,'Oh well, I roam from town to town, I go through life without a care'],
        [116,'And I’m as happy as a clown with my two fists of iron and I’m going nowhere']
    ],
    'The End of the World - Skeeter Davis - Fallout 4.mp3': [
        [0,  '♪ Skeeter Davis — The End of the World · 钻石城电台 ♪'],
        [8,  'Why does the sun go on shining? Why does the sea rush to shore?'],
        [21, 'Don’t they know it’s the end of the world, ’cause you don’t love me anymore?'],
        [35, 'Why do the birds go on singing? Why do the stars glow above?'],
        [48, 'Don’t they know it’s the end of the world? It ended when I lost your love'],
        [62, 'I wake up in the morning and I wonder why everything’s the same as it was'],
        [75, 'I can’t understand, no I can’t understand how life goes on the way it does'],
        [88, 'Why does my heart go on beating? Why do these eyes of mine cry?'],
        [102,'Don’t they know it’s the end of the world? It ended when you said goodbye']
    ],
    'Anything Goes - Diamond City Radio - Fallout 4.mp3': [
        [0,  '♪ Cole Porter — Anything Goes · 钻石城电台 ♪'],
        [10, 'Times have changed, and we’ve often rewound the clock'],
        [19, 'Since the Puritans got a shock when they landed on Plymouth Rock'],
        [30, 'In olden days a glimpse of stocking was looked on as something shocking'],
        [40, 'Now heaven knows, anything goes!'],
        [52, 'Good authors too who once knew better words now only use four-letter words'],
        [62, 'Writing prose — anything goes!'],
        [74, 'The world has gone mad today, and good’s bad today, and black’s white today'],
        [86, 'And day’s night today... anything goes!']
    ],
    'A Wonderful Guy - Diamond City Radio - Fallout 4.mp3': [
        [0,  '♪ Tex Beneke — A Wonderful Guy · 钻石城电台 ♪'],
        [12, 'I expect every one of my crowd to make fun of my proud protestations of faith in romance'],
        [26, 'I’m as corny as Kansas in August, I’m as normal as blueberry pie'],
        [40, 'No more a smart little girl with no heart, I have found me a wonderful guy'],
        [56, 'I am in a conventional dither, with a conventional star in my eye'],
        [72, 'I’m in love, I’m in love, I’m in love, I’m in love with a wonderful guy!']
    ],
    'Accentuate the Positive - Bing Crosby - Fallout 4.mp3': [
        [0,  '♪ Bing Crosby — Ac-Cent-Tchu-Ate the Positive ♪'],
        [12, 'You’ve got to accentuate the positive, eliminate the negative'],
        [22, 'Latch on to the affirmative, don’t mess with Mister In-Between'],
        [34, 'You’ve got to spread joy up to the maximum, bring gloom down to the minimum'],
        [45, 'Have faith or pandemonium is liable to walk upon the scene'],
        [60, 'To illustrate my last remark, Jonah in the whale, Noah in the ark'],
        [72, 'What did they do just when everything looked so dark?']
    ],
    'Uranium Fever - Fallout 4.mp3': [
        [0,  '♪ Elton Britt — Uranium Fever · 核能淘金热 ♪'],
        [8,  'Well, I don’t know, but I’ve been told uranium ore’s worth more than gold'],
        [16, 'Sold my Cad’, I bought me a Jeep, I’ve got that bug and I can’t sleep'],
        [24, 'Uranium fever has done and got me down, uranium fever is spreadin’ all around'],
        [32, 'With a Geiger counter in my hand, I’m a-goin’ out to stake me some government land'],
        [40, 'Uranium fever has done and got me down'],
        [52, 'Well I had talk with the AEC, and they brought out some maps that looked good to me'],
        [64, 'And one showed me a spot that he said he knowed, so I straddled my Jeep and headed down the road'],
        [76, 'Uranium fever has done and got me down, uranium fever is spreadin’ all around']
    ],
    'Butcher Pete - Roy Brown.mp3': [
        [0,  '♪ Roy Brown — Butcher Pete (Part 1) · 钻石城电台 ♪'],
        [8,  'Hey everybody, did the news get around about a guy named Butcher Pete?'],
        [16, 'Oh, Pete just flew into this town and he’s choppin’ up all the women’s meat'],
        [24, 'He’s hackin’ and wackin’ and smackin’!'],
        [32, 'He just hacks, wacks, choppin’ that meat'],
        [44, 'Butcher Pete’s got a long sharp knife, starts choppin’ and don’t know when to stop'],
        [56, 'All you fellows gotta watch your wives, ’cause Pete don’t care whose meat he chops'],
        [68, 'He’s hackin’ and wackin’ and smackin’!']
    ],
    'Rocket 69 - Connie Allen .mp3': [
        [0,  '♪ Connie Allen — Rocket 69 · 钻石城电台 ♪'],
        [10, 'All you gotta do is whisper, I’ll take you for a ride on my Rocket 69'],
        [22, 'Rocket 69, Rocket 69 — well, we’re gonna ride in my Rocket 69'],
        [36, 'We’re gonna fly up to the stars, zoom right past the planet Mars'],
        [50, 'Hold on tight, we’re taking off tonight on my Rocket 69']
    ],
    'Civilization - Fallout 3.mp3': [
        [0,  '♪ Danny Kaye & The Andrews Sisters — Civilization (Bongo Bongo) ♪'],
        [12, 'Each morning, a missionary advertise with neon sign'],
        [22, 'He tells the native population that civilization is fine'],
        [32, 'So bongo, bongo, bongo, I don’t wanna leave the Congo, oh no no no no no!'],
        [44, 'Bingo, bangle, bungle, I’m so happy in the jungle, I refuse to go'],
        [56, 'Don’t want no bright lights, false teeth, doorbells, landlords, I make it clear'],
        [68, 'That no matter how they coax him, I’ll stay right here!']
    ],
    'Crazy He Calls Me - Billie Holiday - Fallout 3.mp3': [
        [0,  '♪ Billie Holiday — Crazy He Calls Me · 首都废土爵士 ♪'],
        [12, 'I say I’ll move the mountains, and I’ll move the mountains if he wants them out of the way'],
        [28, 'Crazy he calls me — sure, I’m crazy, crazy in love, I say'],
        [44, 'Like the wind that shakes the bough, he moves me with a smile'],
        [60, 'The difficult I’ll do right now, the impossible will take a little while']
    ],
    'A Kiss to Build a Dream On - Louis Armstrong.mp3': [
        [0,  '♪ Louis Armstrong — A Kiss to Build a Dream On · FO2 片头曲 ♪'],
        [14, 'Give me a kiss to build a dream on, and my imagination will thrive upon that kiss'],
        [30, 'Sweetheart, I ask no more than this: a kiss to build a dream on'],
        [48, 'Give me a kiss before you leave me, and my imagination will feed my hungry heart'],
        [64, 'Leave me one thing before we part — a kiss to build a dream on']
    ],
    "Ain't That A Kick In The Head.mp3": [
        [0,  '♪ Dean Martin — Ain’t That a Kick in the Head · 新维加斯 ♪'],
        [10, 'How lucky can one guy be? I kissed her and she kissed me'],
        [18, 'Like the fella once said, ain’t that a kick in the head?'],
        [27, 'The room was completely black, I hugged her and she hugged back'],
        [35, 'Like the sailor said, quote, ain’t that a hole in the boat?'],
        [45, 'My head keeps spinnin’, I go to sleep and keep grinnin’'],
        [55, 'If this is just the beginnin’, my life is gonna be beautiful']
    ],
    'Big Iron - Marty Robbins.mp3': [
        [0,  '♪ Marty Robbins — Big Iron · 莫哈韦游骑兵传奇 ♪'],
        [10, 'To the town of Agua Fria rode a stranger one fine day'],
        [19, 'Hardly spoke to folks around him, didn’t have too much to say'],
        [28, 'No one dared to ask his business, no one dared to make a slip'],
        [37, 'For the stranger there among them had a big iron on his hip'],
        [46, 'Big iron on his hip...'],
        [58, 'It was early in the morning when he rode into the town'],
        [67, 'He came riding from the south side slowly lookin’ all around'],
        [76, 'He’s an outlaw loose and running, came the whisper from each lip'],
        [85, 'And he’s here to do some business with the big iron on his hip'],
        [115,'In this town there lived an outlaw by the name of Texas Red'],
        [126,'Many men had tried to take him and that many men were dead'],
        [152,'The morning passed so quickly, it was time for them to meet'],
        [162,'It was twenty past eleven when they walked out in the street'],
        [182,'Texas Red had not cleared leather ’fore a bullet fairly ripped'],
        [192,'And the Ranger’s aim was deadly with the big iron on his hip']
    ],
    'Take Me Home, Country Roads - Fallout 76.mp3': [
        [0,  '♪ Country Roads · 阿帕拉契亚电台 ♪'],
        [10, 'Almost heaven, West Virginia, Blue Ridge Mountains, Shenandoah River'],
        [22, 'Life is old there, older than the trees, younger than the mountains, growin’ like a breeze'],
        [34, 'Country roads, take me home, to the place I belong'],
        [44, 'West Virginia, mountain mama, take me home, country roads'],
        [56, 'All my memories gather ’round her, miner’s lady, stranger to blue water'],
        [68, 'Dark and dusty, painted on the sky, misty taste of moonshine, teardrop in my eye'],
        [80, 'Country roads, take me home, to the place I belong']
    ],
    "ATOMIC POWER - FRED KIRBY of W B T's BRIARHOPPERS.mp3": [
        [0,  '♪ Fred Kirby — Atomic Power · 义勇军自由电台 ♪'],
        [12, 'This world is in a mighty fix, we’re livin’ in an atomic age'],
        [24, 'Atomic power, atomic power, was given by the mighty hand of God'],
        [40, 'Hiroshima, Nagasaki, paid a big price for their sins']
    ],
    'OLD MAN ATOM (ATOMIC BLUES) - JAY HILBORN.mp3': [
        [0,  '♪ Jay Hilborn — Old Man Atom (Talking Atomic Blues) ♪'],
        [12, 'I’m gonna preach you a sermon ’bout Old Man Atom'],
        [26, 'I don’t mean the Adam in the Bible datum, I don’t mean the Adam that Mother Eve mated'],
        [42, 'I mean the thing that science liberated — peace in the world, or the world in pieces!']
    ]
};

// 器乐 / 复古电台曲目在对应时段循环显示氛围电台字幕
const INSTRUMENTAL_CUES = {
    'SilverMoon.mp3':            ['♪ 联邦古典电台 · 97.2 MHz · Silver Moon（弦乐夜曲）♪', '◈ 学院高能载波同步中 · 请保持安静聆听 ◈'],
    'SongOfSongs.mp3':           ['♪ 联邦古典电台 · 97.8 MHz · Song of Songs ♪', '◈ 查尔斯河畔夜间古典广播 ◈'],
    'StarDust.mp3':              ['♪ 联邦古典电台 · 98.4 MHz · Star Dust ♪', '◈ 星尘渐落 · 联邦废土午夜交响 ◈'],
    'IfILoveAgain.mp3':          ['♪ 学院地下电台 · 99.2 MHz · If I Love Again ♪', '◈ CIT 废墟深层信号稳定接收中 ◈'],
    'JustOnceAgain.mp3':         ['♪ 学院地下电台 · 99.8 MHz · Just Once Again ♪', '◈ 合成人维护频道 · 柔和钢琴独奏 ◈'],
    'MarchOfTheMusketeers.mp3':  ['♪ 义勇军自由电台 · 101.2 MHz · 城堡小提琴进行曲 ♪', '◈ “另一处聚落需要你的帮助” · 自由电台播报 ◈'],
    'MidnightReflections.mp3':   ['♪ 义勇军自由电台 · 101.8 MHz · Midnight Reflections ♪', '◈ 联邦治安巡逻频道 · 午夜守望 ◈'],
    'ABoyAndAGirlWereDancing.mp3':['♪ 芳邻镇第三轨道 · Magnolia — A Boy and a Girl Were Dancing ♪', '◈ 霓虹雨夜 · 爵士驻唱现场录音 ◈'],
    'ISawStars.mp3':             ['♪ 芳邻镇第三轨道 · Magnolia — I Saw Stars ♪', '◈ 记忆保管库频段 · 复古摇摆爵士 ◈'],
    'ISawYouDancing.mp3':        ['♪ 芳邻镇第三轨道 · Magnolia — I Saw You Dancing ♪', '◈ 芳邻镇午夜蓝调信号 ◈'],
    'SomeSunnyDay.mp3':          ['♪ 钻石城电台 DCR · 95.2 MHz · Some Sunny Day ♪', '◈ 崔维斯正在为您转播联邦金曲 ◈'],
    'SouthernRose.mp3':          ['♪ 钻石城电台 DCR · 95.8 MHz · Southern Rose ♪', '◈ 芬威球场发射塔 · 信号强度 98% ◈'],
    'SugarPlum.mp3':             ['♪ 钻石城电台 DCR · 96.4 MHz · Sugar Plum ♪', '◈ 钻石城集市日间广播 ◈'],
    'West End Blues.mp3':        ['♪ 新维加斯电台 · 106.2 MHz · West End Blues ♪', '◈ 莫哈韦沙漠夜间爵士频段 ◈'],
    'St.LouisBlues.mp3':         ['♪ 黑山电台 · 106.6 MHz · St. Louis Blues ♪', '◈ 莫哈韦高地长波中继 ◈'],
    'Dardanella.mp3':            ['♪ 黑山电台 · 107.0 MHz · Dardanella ♪', '◈ 战前黑胶唱片原声转录 ◈'],
    'AmericanTune.mp3':          ['♪ 新维加斯电台 · 107.4 MHz · American Tune ♪', '◈ 新维加斯大道霓虹频段 ◈']
};

export function getSyncedLyric(trackFile, currentTime = 0, fallbackTitle = '', duration = 0, offsetSec = 2.5) {
    const rawT = Math.max(0, Number(currentTime) || 0);
    const t = Math.max(0, rawT + (Number(offsetSec) || 0));
    const lines = LYRIC_DB[trackFile];
    if (lines && lines.length) {
        const lastTs = lines[lines.length - 1][0];
        if (t > lastTs + 9) {
            const highlights = lines.slice(1).map((x) => x[1]);
            const cyclePool = highlights.length
                ? [...highlights, lines[0][1]]
                : [lines[0][1]];
            const step = Math.floor((t - lastTs - 9) / 8) % cyclePool.length;
            return cyclePool[step];
        }
        let active = lines[0][1];
        for (let i = 0; i < lines.length; i++) {
            if (t >= lines[i][0]) {
                active = lines[i][1];
            } else {
                break;
            }
        }
        return active;
    }
    const cues = INSTRUMENTAL_CUES[trackFile];
    if (cues && cues.length) {
        const idx = Math.floor(rawT / 9) % cues.length;
        return cues[idx];
    }
    return fallbackTitle ? `♪ ${fallbackTitle} ♪` : '♪ 联邦电台实时载波接收中 ♪';
}
