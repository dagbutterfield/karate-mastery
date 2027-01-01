/* Reference counts: 20 per form. DKU 2010 pp. 15–16 establishes grades.
   Movement cross-check: Budo Kai guide pp. 41–43, Uppsala 7/6 kyu and KWF 2020.
   Reference variants are explicit in the UI; club-specific verification is not implied. */
const PINAN55=(()=>{
 const sides=['Hidari','Migi'],daSides=['venstre','højre'],kanaSides=['ひだり','みぎ'];
 const fill=(str,side,words)=>str.replace(/@/g,words[side]).replace(/~/g,words[1-side]);
 const kinds={
  0:{jp:'@ gedan barai',da:'@ nedadgående parade',kana:'@ げだんばらい',stand:'Zenkutsu dachi',art:['gedanbarai']},
  1:{jp:'@ chudan oi tsuki',da:'@ lige stød i mellemhøjde',kana:'@ ちゅうだん おいづき',stand:'Zenkutsu dachi',art:['chudantsuki']},
  4:{jp:'@ gedan barai · @ tettsui komi kame',da:'@ lav parade, derefter hammerslag mod tindingen',kana:'@ げだんばらい、@ てっつい こめかみ うち',stand:'Neko ashi dachi',art:['gedanbarai','tettsuikomikame']},
  5:{jp:'@ jodan uke',da:'@ høj parade',kana:'@ じょうだんうけ',stand:'Zenkutsu dachi',art:['jodanuke']},
  6:{jp:'@ shuto mawashi uke',da:'@ cirkelparade med håndkanten',kana:'@ しゅとう まわしうけ',stand:'Kokutsu dachi',art:['shutomawashiuke']},
  7:{jp:'@ chudan uchi uke · ~ jodan uke',da:'@ indvendig parade og ~ høj parade samtidig',kana:'@ ちゅうだん うちうけ、~ じょうだんうけ',stand:'Kokutsu dachi',art:['uchiuke','jodanuke']},
  8:{jp:'~ tettsui hizo uchi · @ chudan jun tsuki',da:'~ hammerslag, derefter @ stød til siden i ridestilling',kana:'~ てっつい ひぞうち、@ ちゅうだん じゅんづき',stand:'Kiba dachi',art:['tettsuihizouchi','chudanjuntsuki']},
  9:{jp:'~ jodan yoko geri · ~ jodan uraken yoko uchi · @ shuto mawashi uke',da:'~ højt sidespark med omvendt knoslag, derefter @ håndkantsparade mod fronten',kana:'~ じょうだん よこげり、~ じょうだん うらけん よこうち、@ しゅとう まわしうけ',stand:'Kokutsu dachi',art:['jodanyokogeri','urakensayuuchi','shutomawashiuke']},
  10:{jp:'~ osae uke · @ chudan yonhon nukite',da:'~ trykkende parade, derefter @ firefingerstød i mellemhøjde',kana:'~ おさえうけ、@ ちゅうだん よんほんぬきて',stand:'Zenkutsu dachi',art:['osaeuke','yonhonchudannukite']},
  11:{jp:'~ sukui uke · ~ chudan gyaku uchi uke',da:'~ skovlende bevægelse til indvendig parade med modsatte arm',kana:'~ すくいうけ、~ ちゅうだん ぎゃく うちうけ',stand:'Zenkutsu dachi',art:['uchiuke']},
  12:{jp:'@ jodan mae geri · ~ chudan gyaku tsuki',da:'@ højt frontspark efterfulgt af ~ omvendt stød i mellemhøjde',kana:'@ じょうだん まえげり、~ ちゅうだん ぎゃくづき',stand:'Zenkutsu dachi',art:['chusokujodanmaegeri','gyakutsuki']},
  13:{jp:'@ sukui uke · @ jodan mae geri · ~ chudan gyaku tsuki',da:'@ langsom skovlende parade, @ højt frontspark og ~ omvendt stød',kana:'@ すくいうけ、@ じょうだん まえげり、~ ちゅうだん ぎゃくづき',stand:'Zenkutsu dachi',art:['uchiuke','chusokujodanmaegeri','gyakutsuki']},
  14:{jp:'@ morote chudan uchi uke',da:'@ forstærket indvendig parade',kana:'@ もろて ちゅうだん うちうけ',stand:'Zenkutsu dachi',art:['moroteuchiuke']},
  15:{jp:'~ jodan yonhon nukite · @ jodan uke',da:'~ firefingerstød i hovedhøjde, derefter @ høj parade',kana:'~ じょうだん よんほんぬきて、@ じょうだんうけ',stand:'Zenkutsu dachi',art:['yonhonjodannukite','jodanuke']}
 };
 const short=s=>fill(kinds[s.kind].jp,s.side,sides);
 const da=s=>fill(kinds[s.kind].da,s.side,daSides);
 const kana=s=>fill(kinds[s.kind].kana,s.side,kanaSides)+(s.kiai?'、きあい':'');
 const stance=s=>s.standOverride||kinds[s.kind].stand;
 // t: straight, L90, R180, L270, R45, R135, L45, compound turn.
 // dir: N,E,S,W,NE,SE,SW,NW. Coordinates are schematic foot/stance centers.
 const ichi=[
 [0,0,1,3,-1,0,'Drej mod venstre og stil venstre ben forrest. Afslut den lave parade ved ydersiden af benet.'],
 [1,1,0,3,-2,0,'Træd frem med højre ben og stød med højre arm.'],
 [4,1,2,1,0.8,0,'3a: Drej 180° til højre i højre Zenkutsu dachi med Gedan barai. 3b: Træk højre fod tilbage til Neko ashi dachi, og før højre Tettsui frem fra bag hovedet mod tindingen. Bevar hoftehøjden.'],
 [1,0,0,1,2,0,'Træd frem med venstre fod og stød med venstre arm.'],
 [0,0,1,0,0,1,'Vend mod dojoens front og tag venstre Zenkutsu dachi.'],
 [5,1,0,0,0,2,'Højre ben frem. Højre Jodan uke.'],
 [5,0,0,0,0,3,'Venstre ben frem. Venstre Jodan uke.'],
 [5,1,0,0,0,4,'Højre ben frem. Den tredje høje parade udføres med kiai.'],
 [0,0,3,1,1,4,'Vend 270° mod venstre. Afslut mod højre væg i venstre Zenkutsu dachi.'],
 [1,1,0,1,2,4,'Fortsæt med højre ben og højre stød.'],
 [0,1,2,3,-1,4,'Vend 180° mod højre ind i højre Zenkutsu dachi.'],
 [1,0,0,3,-2,4,'Venstre ben frem og venstre stød.'],
 [0,0,1,2,0,3,'Vend mod bagvæggen i venstre Zenkutsu dachi.'],
 [1,1,0,2,0,2,'Højre ben frem og højre stød.'],
 [1,0,0,2,0,1,'Venstre ben frem og venstre stød.'],
 [1,1,0,2,0,0,'Højre ben frem. Den tredje stødteknik i serien har kiai.'],
 [6,0,3,3,-1,0,'Vend 270° til venstre i venstre Kokutsu dachi. Udfør cirkelparaden med venstre håndkant.'],
 [6,1,4,7,-1.7,.7,'Træd skråt frem 45° mod front/venstre i højre Kokutsu dachi.'],
 [6,1,5,1,1,0,'Vend 135° til højre ind i højre Kokutsu dachi.'],
 [6,0,6,4,1.7,.7,'Træd 45° skråt frem mod front/højre i venstre Kokutsu dachi.']
 ];
 const ni=[
 [7,0,1,3,-1,0,'Vend 90° mod venstre med venstre fod forrest. Fra samlet håndforberedelse ved højre side føres venstre Chudan uchi uke og højre Jodan uke samtidig.'],
 [8,0,0,3,-2,0,'I Kokutsu dachi føres højre hammerslag gennem kroppen, mens venstre arm trækkes over højre skulder. Dæk med højre hånd, glid videre i Kiba dachi og afslut med venstre Jun tsuki; højre hikite.'],
 [7,1,2,1,1,0,'Vend 180° mod højre. Forbered hænderne ved venstre side og blokér med højre Chudan uchi uke og venstre Jodan uke.'],
 [8,1,0,1,2,0,'Spejlvend trin 2: venstre hammerslag, dæk med venstre hånd, glid videre i Kiba dachi med højre Jun tsuki; venstre hikite.'],
 [9,0,7,0,0,1,'5a: Drej mod bagvæggen og løft højre knæ til Tsuru ashi dachi. 5b: Højre sidespark og omvendt knoslag følges ad. 5c: Træk ben og arm tilbage, vend 180° mod fronten og afslut i venstre Kokutsu dachi med Shuto mawashi uke.'],
 [6,1,0,0,0,2,'Træd frem i højre Kokutsu dachi med højre cirkelparade.'],
 [6,0,0,0,0,3,'Træd frem i venstre Kokutsu dachi med venstre cirkelparade.'],
 [10,1,0,0,0,4,'Under skridtet presser venstre hånd nedad med Osae uke. Afslut i højre Zenkutsu dachi med højre Yonhon nukite og kiai; venstre hånd støtter under armen.'],
 [6,0,3,1,1,4,'Vend 270° til venstre. Slut mod højre væg i venstre Kokutsu dachi.'],
 [6,1,4,5,1.7,3.3,'Træd skråt 45° mod bagvæg/højre i højre Kokutsu dachi.'],
 [6,1,5,3,-1,4,'Vend 135° mod højre til højre Kokutsu dachi.'],
 [6,0,6,6,-1.7,3.3,'Træd skråt 45° mod bagvæg/venstre i venstre Kokutsu dachi.'],
 [11,0,6,2,0,3,'Vend yderligere 45° til venstre mod bagvæggen i venstre Zenkutsu dachi. Højre arm fejer ned og op i Gyaku chudan uchi uke. Venstre hånd trækkes tilbage.'],
 [12,1,0,2,0,2,'Bevar armstillingen under højre Mae geri. Sæt højre ben frem i Zenkutsu dachi, og stød med venstre arm.'],
 [13,0,0,2,0,1,'Først langsomt indvendig/skovlende parade med venstre arm i højre Zenkutsu dachi. Spark derefter med venstre ben, sæt det frem, og stød med højre arm.'],
 [14,1,0,2,0,0,'Træd frem med højre ben; udfør forstærket højre indvendig parade.'],
 [0,0,3,3,-1,0,'Vend 270° til venstre i venstre Zenkutsu dachi og udfør venstre Gedan barai.'],
 [15,1,4,7,-1.7,.7,'Før venstre hånd i firefingerstød mod skråretningen; træd derefter 45° ind i højre Zenkutsu dachi og udfør højre Jodan uke.'],
 [0,1,5,1,1,0,'Vend 135° til højre i højre Zenkutsu dachi med højre lav parade.'],
 [15,0,6,4,1.7,.7,'Højre hånd udfører firefingerstødet skråt fremad. Træd så 45° ind i venstre Zenkutsu dachi og afslut med venstre Jodan uke og kiai.']
 ];
 const refs={3:{grade:7,page:15,calls:[8,16],parts:['Første tværlinje','Tre høje parader','Øverste tværlinje','Stød tilbage gennem midten','Fire håndkantsparader'],summary:'20 tællinger: lave og høje parader, hammerslag, lige stød og afsluttende håndkantsparader i Kokutsu dachi.',guide:'https://ikc.sport.blog/wp-content/uploads/2021/05/kyokushinbudokai-theultimatebeginnersguide.pdf#page=41',numbered:'https://www.kyokushinuppsala.se/wp-content/uploads/2023/05/7kyu.pdf#page=10',extra:'https://www.jaapkooman.nl/documents/kyokushin_karate/pinan_sono_ichi_v7.pdf#page=2',video:'https://www.youtube.com/watch?v=AzCtpwZaqrE',variant:'Vi følger tællingen, hvor den lave parade og hammerslaget begge er trin 3. Kiai ved 8 (Jodan uke) og 16 (Chudan oi tsuki).'},4:{grade:6,page:16,calls:[8,20],parts:['Dobbelte parader og slag','Sidespark og fremadgående serie','Fire skrå håndkantsparader','Skovlende parader, frontspark og stød','Afsluttende parader'],summary:'20 tællinger med kombinationer, sidespark, frontspark, retningsskift og Kiai ved 8 og 20.',guide:'https://ikc.sport.blog/wp-content/uploads/2021/05/kyokushinbudokai-theultimatebeginnersguide.pdf#page=42',numbered:'https://www.kyokushinuppsala.se/wp-content/uploads/2023/01/6kyu.pdf#page=10',extra:'https://www.jaapkooman.nl/documents/kyokushin_karate/pinan_sono_ni_v7.pdf#page=2',video:'https://www.youtube.com/watch?v=srgLuVzwSxQ',variant:'Referenceudgave: Jun tsuki som i Budo Kai og Uppsala (Uppsala navngiver det første hammerslag anderledes); Uppsala/KWF viser hovedhøje frontspark og firefingerstød i slutningen, mens Budo Kai beskriver frontspark i mellemhøjde og tofingerstød. KWF har også en anden slagvariant på tælling 2 og 4. Følg klubbens instruktør. Som KWF tæller vi nukite og efterfølgende høje parade samlet på 18 og 20; Uppsala placerer nukite ved slutningen af 17 og 19.'}};
 const turns=['Gå frem','90° til venstre','180° til højre','270° til venstre','45° til højre','135° til højre','45° til venstre','90° til højre, derefter 180° til venstre'];
 const directions=['↑ Mod fronten','→ Mod højre væg','↓ Mod bagvæggen','← Mod venstre væg','↗ Skråt mod front/højre','↘ Skråt mod bagvæg/højre','↙ Skråt mod bagvæg/venstre','↖ Skråt mod front/venstre'];
 function seq(id){return (id===3?ichi:ni).map(([kind,side,t,dir,x,y,detail],i)=>({n:i+1,kind,side,t,dir,point:[x,y],detail,kiai:refs[id].calls.includes(i+1),note:''}))}
 function available(id){return [...new Set(seq(id).map(s=>s.kind))]}
 return {kinds,short,da,kana,stance,seq,refs,turns,directions,available,angles:[0,90,180,270,45,135,225,315]};
})();
