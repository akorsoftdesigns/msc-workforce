/* ==========================================================================
   MSC Workforce — words the registration (register.html) picks from.
   Edit the wording here; nothing else needs changing.
     {me}  becomes "Bro Chidi" or "Sis Ada"
     {bro} becomes just "Bro" or "Sis"
     {name} becomes just "Chidi" or "Ada"
   ========================================================================== */
window.REGWORDS = {

  // Said when someone adds a photo: one at random, never the same twice in a
  // row. Always about the person, by their own name: never somebody else's.
  // [big words, smaller line]. "ladies" and "gents" are added to "everyone".
  compliments: {
    everyone: [
      ['Wow, {me}! You look dazzling!', 'We looked everywhere, and no one can beat this picture.'],
      ['Hold on, {name}! Look at that smile!', 'The camera loves you. Good luck to whoever goes next!'],
      ['God took His time with you, {me}!', 'Fearfully and wonderfully made, and it shows.'],
      ['Is that a star? No, it’s {me}!', 'Best picture we’ve seen all day. Nobody’s topping that.'],
      ['{name}, you didn’t come to play!', 'That face belongs on a billboard, never mind a Worker ID.'],
      ['Picture of the year goes to {name}!', 'Everyone else can stop trying now. You’ve won.']
    ],
    ladies: [
      ['{name}! You are glowing!', 'Is there a light on in there, or is that just you?'],
      ['Beauty and grace: that’s {me}!', 'If grace had a face, it would look a lot like yours.'],
      ['Stunning, {name}. Simply stunning!', 'We’ve run out of words, and we had plenty.'],
      ['Look at you, {me}! Gorgeous!', 'Everyone will be asking who took your picture.'],
      ['{name}, that smile lit up the room!', 'We may not need the stage lights this Sunday.'],
      ['Radiant! Absolutely radiant, {name}!', 'No filter needed. Heaven already did the work.'],
      ['Okay, {me}, we see you!', 'Elegance, joy and a perfect smile. No one’s beating this.']
    ],
    gents: [
      ['Looking sharp, {me}!', 'Clean, confident and ready to serve. No one’s beating this.'],
      ['Handsome! That’s our {name}!', 'That face was made for a Worker ID.'],
      ['Now that’s a gentleman, {me}!', 'Mercy Seat Chapel just got better looking.'],
      ['{me}, the camera had no chance!', 'That’s how you take a picture.']
    ]
  },

  // Each department, by its short name (Departments screen). A new department
  // without an entry here still shows, with the "other" words.
  //   what = one line · hype, does, help = shown when it's opened · yay = after joining
  departments: {
    MUL: { what: 'Cameras, sound, live stream and design', hype: 'They take the Gospel beyond the four walls!',
      does: 'They run the cameras, sound and screens, stream every service live, and capture the moments we never want to forget.',
      help: 'An eye for a good shot or an ear for clean sound? With you there, {bro}, someone watching from home could meet God this Sunday.',
      yay: 'Lights, camera, {me}!' },
    CHO: { what: 'Praise, worship and hymns', hype: 'They lead us right into God’s presence!',
      does: 'They lead the church in thanksgiving, praise and worship, with hearts as ready as their voices.',
      help: 'Bring your voice and your joy, {bro}. One more willing heart can lift the whole room.',
      yay: 'The Choir just got sweeter, {bro}!' },
    USH: { what: 'Welcoming people and keeping order', hype: 'The first smile everyone sees!',
      does: 'They welcome people, help them find a seat and keep every service running smoothly.',
      help: 'Your smile could be the reason a first-timer comes back, {me}. They need that warmth!',
      yay: 'Those doors have never looked better, {bro}!' },
    PRO: { what: 'Looking after guests and special moments', hype: 'Calm, sharp and always ready!',
      does: 'They look after ministers and guests, and make sure every special moment goes to plan.',
      help: 'If you’re organised and love to honour people, {bro}, you’ll help them shine.',
      yay: 'Sharp choice, {me}!' },
    CHM: { what: 'Teaching and caring for our children', hype: 'They’re raising tomorrow’s giants!',
      does: 'They teach children about Jesus with stories, songs, games and plenty of patience.',
      help: 'A child could remember your kindness for life, {bro}. Bring your energy, because they’ll bring theirs!',
      yay: 'The children are going to love you, {me}!' },
    EVG: { what: 'Taking the good news to our community', hype: 'Meet the Pillars of Hope!',
      does: 'They share the good news one to one, at outreaches, and on visits to shelters and nursing homes.',
      help: 'Your story could be the one that brings someone home, {me}. They need your boldness!',
      yay: 'Souls are waiting, {bro}!' },
    DRM: { what: 'Bringing God’s word to life on stage', hype: 'They make the message unforgettable!',
      does: 'They act out God’s word in skits and plays, so the message sinks in deeper.',
      help: 'Acting, writing or making people laugh? There’s a role with your name on it, {bro}.',
      yay: 'Take a bow, {me}!' },
    ITD: { what: 'Keeping our systems and network running', hype: 'The quiet heroes behind it all!',
      does: 'They keep the network, computers and systems running, and support every other department.',
      help: 'If you enjoy solving problems, {bro}, you’ll free our leaders to spend more time with people.',
      yay: 'Problem solved: {me} is here!' },
    MAR: { what: 'Helping couples build strong, godly homes', hype: 'They help love last!',
      does: 'They prepare couples for marriage, and stand with married couples and families, with wisdom from God’s word.',
      help: 'If people open up to you easily, {bro}, your listening ear could help a home stay strong.',
      yay: 'Homes are about to be blessed, {me}!' },
    other: { what: 'Serving God and His people', hype: 'There’s a place for you here!',
      does: 'They serve God and His people with a spirit of excellence.',
      help: 'They’d love your hands, your heart and your ideas, {bro}.',
      yay: 'Great choice, {bro}!' }
  }
};
window.REGWORDS.departments.MNC = window.REGWORDS.departments.MUL;   // its short name before 30 Dec 2026
/* The Directorate can change a department's code: the name is looked up first, then the code above */
window.REGWORDS.byName = { 'multimedia': 'MUL', 'media and communication': 'MUL', 'choir': 'CHO', 'ushering': 'USH', 'protocol': 'PRO', 'children’s church': 'CHM',
  'evangelism': 'EVG', 'drama': 'DRM', 'information technology': 'ITD', 'marriage counselling': 'MAR' };
