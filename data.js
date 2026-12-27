/* Kai Po Che! who plays, where, and the story. All words and numbers that shape the game are here. */
(function (root) {
  /* Traits: pull = how fast the kite flies, hit = strength of every move, hold = damage taken (lower is tougher), quick = seconds between pulls. */
  const CAST = {
    golu: {
      name: 'Golu', who: 'Kid, 8 saal', line: 'Chhota packet. Haarne pe mummy ko bulata hai.',
      kite: ['#FFD23A', '#23A6D5', '#FF5A4A'], t: { pull: 1.2, hit: 0.96, hold: 1.04, quick: 0.4 },
      power: { id: 'rona', name: 'Mummyyy!', what: 'Itna rota hai ki saamne wala 3 second ruk jaata hai.' },
      say: { intro: 'Main Golu! Meri patang sabse upar!', kaipo: 'Kai po che!', kaata: 'Kaata hai!', won: 'Ho gaya! Ab laddoo do!', lost: 'Mummy! Isne meri patang kaat di!', excuse: 'Yeh toh cheating hai!', power: 'Mummyyy!' },
      cut: { intro: [0.02, 3.34], kaipo: [4.72, 6.1], kaata: [7.45, 8.6], won: [9.64, 12.4], lost: [13.8, 17.75], excuse: [18.98, 20.62], power: [21.94, 23.7] }
    },
    raju: {
      name: 'Raju Bhaiya', who: 'Mohalle ka bada bhai', line: 'Din mein scooter theek karta hai, shaam ko patang kaatta hai.',
      kite: ['#FF4F93', '#FFC22E', '#A3173F'], t: { pull: 1, hit: 1.08, hold: 1, quick: 0.43 },
      power: { id: 'dum', name: 'Dum laga ke!', what: 'Agla vaar dugna, aur Dheel bhi use nahi rok sakti.' },
      say: { intro: 'Raju Bhaiya naam hai. Dor sambhaal ke!', kaipo: 'Kai po che!', kaata: 'Kaata re kaata!', won: 'Ek jhatke mein saaf!', lost: 'Arre yaar! Naya manjha tha!', excuse: 'Hawa galat thi, bhai!', power: 'Dum laga ke!' },
      cut: { intro: [0.02, 2.45], kaipo: [4.04, 5.12], kaata: [6.4, 7.78], won: [8.72, 10.84], lost: [12.09, 14.27], excuse: [15.42, 16.86], power: [18.27, 19.55] }
    },
    sharma: {
      name: 'Sharma ji ka beta', who: 'Smart guy, 99 percent', line: 'Hawa ka angle calculator se nikaalta hai.',
      kite: ['#7A4FE0', '#FFC22E', '#2F2A66'], t: { pull: 0.96, hit: 1.02, hold: 0.95, quick: 0.42 },
      power: { id: 'physics', name: 'Yeh toh physics hai!', what: 'Kuch second tak har vaar apne aap ruk jaata hai.' },
      say: { intro: 'Sharma ji ka beta. 99 percent!', kaipo: 'Kai po che!', kaata: 'Kaat diya!', won: 'Isme bhi first!', lost: 'Yeh syllabus mein nahi tha!', excuse: 'Papa ne awaaz di thi!', power: 'Yeh toh physics hai!' },
      cut: { intro: [0.05, 3.47], kaipo: [4.62, 5.62], kaata: [6.68, 7.58], won: [8.07, 10.58], lost: [11.45, 12.68], excuse: [13.18, 15.02], power: [15.85, 17.14] }
    },
    bijli: {
      name: 'Bijli', who: 'Teez ladki', line: 'Scooty bhi tez, jhatka bhi tez.',
      kite: ['#19B5A5', '#FFF3DC', '#FF6A2B'], t: { pull: 1.14, hit: 0.92, hold: 1.02, quick: 0.32 },
      power: { id: 'bijli', name: 'Bijli ka jhatka!', what: '4 second tak bijli jaisi tez Kheench.' },
      say: { intro: 'Bijli naam hai. Jhatka lagega!', kaipo: 'Kai po che!', kaata: 'Woh kaata!', won: 'Bola tha na, jhatka lagega!', lost: 'Hain? Yeh kaise hua?', excuse: 'Ruko, abhi batati hoon!', power: 'Bijli ka jhatka!' },
      cut: { intro: [0.08, 2.95], kaipo: [4.04, 5.12], kaata: [5.76, 6.82], won: [7.23, 9.95], lost: [10.57, 12.26], excuse: [12.98, 14.64], power: [15.43, 16.85] }
    },
    tau: {
      name: 'Tau ji', who: 'Purane khiladi, 68 saal', line: 'Pachaas saal ka tajurba. Ghutna dard karta hai, haath nahi.',
      kite: ['#FF8A1E', '#FFF3DC', '#2FA866'], t: { pull: 0.84, hit: 1.1, hold: 0.86, quick: 0.48 },
      power: { id: 'manjha', name: 'Purana manjha!', what: 'Dor phir se mazboot, aur 5 second tak kam ghisti hai.' },
      say: { intro: 'Pachaas saal se patang uda raha hoon, beta!', kaipo: 'Kai po che!', kaata: 'Aai bo kaata!', won: 'Hamare zamaane mein aise hi kat-ti thi!', lost: 'Arre Ram! Meri patang!', excuse: 'Ghutne mein dard tha, varna dekhta!', power: 'Yeh le, purana manjha!' },
      cut: { intro: [0.05, 2.84], kaipo: [4.3, 5.54], kaata: [6.69, 8.02], won: [8.41, 11.98], lost: [13.26, 15.3], excuse: [16.22, 18.88], power: [19.79, 21.45] }
    },
    kabir: {
      name: 'Ustad Kabir', who: 'Champion boy, 5 saal se', line: 'Trophy ghar pe, ghamand saath mein.',
      kite: ['#1B1B2F', '#FFD23A', '#E5323E'], t: { pull: 1.08, hit: 1.06, hold: 0.96, quick: 0.4 },
      power: { id: 'daon', name: 'Ustad ka daon!', what: 'Dor mile toh ek saath teen vaar. Bachna mushkil.' },
      say: { intro: 'Ustad Kabir. Paanch saal se champion!', kaipo: 'Kai po che!', kaata: 'Aai bo kaata!', won: 'Trophy ghar pe rakhi hai!', lost: 'Nahi! Yeh ho hi nahi sakta!', excuse: 'Ek aur baazi! Abhi!', power: 'Ustad ka daon!' },
      cut: { intro: [0.02, 3.2], kaipo: [4.35, 5.43], kaata: [6.23, 7.7], won: [7.99, 10.72], lost: [11.4, 13.38], excuse: [14, 15.84], power: [16.57, 17.8] }
    }
  };
  const ORDER = ['golu', 'raju', 'sharma', 'bijli', 'tau', 'kabir'];

  /* wind.base pushes all the time, wind.gust arrives every few seconds with something you can see coming. */
  const CITIES = {
    jamnapar: {
      name: 'Jamnapar', state: 'East Delhi', line: 'Metro jab nikalti hai, hawa bhi saath le jaati hai.', yell: 'kaata', cry: 'Kaata!',
      wind: { base: 0, gust: 300, every: 13, by: 'metro', warn: 'Metro aa rahi hai!' }, music: ['m-jamnapar', 24, 1], start: 0.12,
      crowd: ['Arre waah!', 'Oye hoye!', 'Balcony se dekho!', 'Kya udaata hai!', 'Kaat de!']
    },
    dilli: {
      name: 'Purani Dilli', state: 'Delhi', line: 'Chhat se chhat judi hai, aur kabootar kisi ki nahi sunte.', yell: 'kaata', cry: 'Aai bo kaata!',
      wind: { base: 0, gust: 170, every: 11, by: 'kabootar', warn: 'Kabootar!' }, music: ['m-dilli', 20.69, 1], start: 0.08,
      crowd: ['Wah ustad!', 'Subhanallah!', 'Pench lada!', 'Jalebi garam hai!', 'Kya baat miyan!']
    },
    jaipur: {
      name: 'Jaipur', state: 'Rajasthan', line: 'Gulaabi chhatein, aur registan se aati tez hawa.', yell: 'kaata', cry: 'Woh kaata!',
      wind: { base: 55, gust: 260, every: 8, by: 'dhool', warn: 'Tez hawa!' }, music: ['m-jaipur', 23.22, 1], start: 0,
      crowd: ['Padharo!', 'Ghani kaati!', 'Ghevar pakka!', 'Waah sa!', 'Khamma ghani!']
    },
    ahmedabad: {
      name: 'Ahmedabad', state: 'Gujarat', line: 'Uttarayan ka asli ghar. Poora aasmaan patang se bhara.', yell: 'kaipo', cry: 'Kai po che!',
      wind: { base: 0, gust: 130, every: 9, by: 'patang', warn: 'Beech mein patang!' }, music: ['m-ahmedabad', 22.15, 1], start: 0,
      crowd: ['Lapet!', 'E lapet!', 'Undhiyu taiyaar!', 'Kem cho champion!', 'Chikki khao!']
    }
  };
  const PLACES = ['jamnapar', 'dilli', 'jaipur', 'ahmedabad'];

  /* The story: five matches. The rivals are everyone in RIVALS except the one you play. */
  const RIVALS = ['golu', 'raju', 'tau', 'sharma', 'bijli', 'kabir'];
  const STORY = {
    title: 'Dadaji ki Sunehri Patang',
    open: [
      ['chhoti', 'Dekho kya mila! Dadaji ki purani firki, aur saath mein ek chitthi.'],
      ['chitthi', 'Meri Sunehri Patang das saal pehle Ahmedabad ke aasmaan mein kati thi. Jo char shehar jeetega, wohi use wapas laayega.'],
      ['chhoti', 'Sankranti aa gayi hai. Tum patang udaao, firki main pakdungi. Chalein?']
    ],
    stops: [
      { city: 'jamnapar', sky: 0.12, win: 3, skill: -0.6, say: 'Pehle apna Jamnapar. Yahan jeete toh hi koi maanega.', after: 'Ek shehar ho gaya! Ab nadi paar, Purani Dilli.' },
      { city: 'dilli', sky: 0.08, win: 3, skill: 0, say: 'Purani Dilli ki chhatein. Dadaji ne yahin pech ladana seekha tha.', after: 'Chitthi pe nishaan hai: agla shehar gulaabi hai.' },
      { city: 'jaipur', sky: 0, win: 3, skill: 0.5, say: 'Jaipur! Yahan hawa bahut tez hai, patang sambhaal ke.', after: 'Teen shehar! Train pakdo, Uttarayan kal hai.' },
      { city: 'ahmedabad', sky: 0, win: 4, skill: 1.9, say: 'Ahmedabad pahunch gaye. Itni patangein! Sunehri wali kahan hai?', after: 'Woh dekho, us chhat pe! Sunehri Patang wahin tangi hai.' },
      { city: 'ahmedabad', sky: 0.95, win: 5, skill: 1.4, say: 'Yeh aakhri baazi hai. Jeete, toh Dadaji ki patang ghar aayegi.', after: '' }
    ],
    lastRival: 'Sunehri Patang chahiye? Pehle meri patang kaat ke dikhao.',
    end: [
      ['chhoti', 'Mil gayi! Dadaji ki Sunehri Patang! Aur iske peeche bhi kuch likha hai...'],
      ['chitthi', 'Shabaash. Asli khazaana patang nahi hai. Woh dost hain jo raaste mein bane. Agli baar sab ek hi chhat pe aana.'],
      ['chhoti', 'Toh sabko bulaao. Laddoo main laati hoon!']
    ]
  };

  const api = { CAST, ORDER, CITIES, PLACES, RIVALS, STORY };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Data = api;
})(typeof self !== 'undefined' ? self : this);
