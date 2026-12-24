// The words on the screens that the scenarios look for, in one place. The list they follow is in docs/UI.md. A label that changes in the app changes here once.
export const W = {
  wear: 'Wear', wearThis: 'Wear this', another: 'Different outfit', notThis: 'Not wearing this', shuffle: 'Shuffle', swap: 'Swap', change: 'Change', emptied: 'Emptied', backHome: 'Back home', putAway: 'Put away', more: 'More', undo: 'Undo', wearing: /wearing/i,
  // Today and the wall: a row with home and every style, and below it what belongs to the one that is picked
  atHome: 'At home', home: 'Home', askHome: 'What do you wear at home?', choose: 'Choose', takeOff: 'Take off', styles: 'What to wear', style: { casual: 'Casual', street: 'Street', smartcasual: 'Smart casual', smart: 'Smart', sporty: 'Sporty' },
  outfits: 'Outfits', description: 'Description', itemStyles: 'Styles', currency: 'Currency',
  // coming home: every piece is already sorted, and one tap changes it
  keep: 'Keep', toBasket: 'Laundry', cold: 'Too cold', warm: 'Too warm',
  wearToday: 'Wear today', saveOutfit: 'Save outfit', saved: 'Saved', rename: 'Rename', goesWith: 'Goes with', wornWith: 'Worn with', filter: 'Filter', kind: 'Kind', clothes: 'Clothes', clearFilters: 'Clear filters',
  search: 'Search', status: 'Status', colour: 'Colour', sort: 'Sort', select: 'Select', done: 'Done', clear: 'Clear', selected: 'Selected', all: 'All', kinds: { knit: 'Knitwear', shoes: 'Shoes' }, statuses: { wash: 'Laundry', home: 'At home' }, sorts: { most: 'Most worn' },
  edit: 'Edit', duplicate: 'Duplicate', replace: 'Replace', away: 'Lent or stored', back: 'Back', repair: 'In repair', delete: 'Delete', save: 'Save', remove: 'Remove', startWash: 'Start wash', clean: 'Clean',
  actions: 'Actions', care: 'Materials and care', fit: 'Fit', bought: 'Bought', details: 'Details', addTag: 'Add tag', notesBox: 'Notes', toLaundry: /^Laundry$/, scanLabel: 'Scan label', offline: /offline/i, update: /update ready/i,
  add: 'Add', close: 'Close', cancel: 'Cancel', confirm: 'Confirm', shuffled: 'Shuffled', main: 'Main',
  laundry: { loads: 'Loads', add: 'Add to laundry', clothes: 'Add clothes', washing: 'Washing', started: 'Started', settings: 'Machine', finished: 'Finished', emptied: 'Emptied', putAway: 'Put away', leaveOut: 'Leave out', putBack: 'Put back', addMachine: 'Add washing machine', editMachine: 'Edit washing machine', addDryer: 'Add tumble dryer', dryer: 'Tumble dryer', days: 'Wash days', anyDay: 'Any day', programmes: 'Programmes', drying: 'Drying programmes' },
  plan: { talk: 'Assistant', trip: 'Trip', add: 'Add outfit', next: 'Next week', before: 'Week before', time: 'Time', wearNow: 'Wear now', message: 'Message', send: 'Send', stop: 'Stop', change: 'Change', clear: 'Clear', back: 'Back', when: 'When?', examples: 'Examples', worn: 'Worn again', none: 'None of these' },
  trip: { done: 'Done packing', finish: 'Finish trip', packAll: 'Pack all', leaveOut: 'Leave out', list: 'Packing list' },
  setup: { replace: 'Replace', name: 'Name', town: 'Choose town', sampleOut: 'Remove sample wardrobe', tablet: 'Connect another device', here: 'Use this device as the tablet', signOut: 'Sign out' },
  login: { google: 'Continue with Google', none: 'Google sign-in is not set up', tablet: 'Use as tablet', pairCode: 'Code', connect: 'Connect', name: 'Name', skip: 'Skip', sample: /sample wardrobe/i },
  wanted: { tab: 'Wanted', finds: 'Finds', find: 'Find clothes', notThis: 'Not this', colour: 'Colour', saved: 'Saved', discard: 'Discard', alerts: 'Price alerts', addAlert: 'Add price alert', alert: 'Price alert', link: 'Product link', check: 'Check', product: 'Check', bought: 'Bought it', owned: 'You own', goes: 'Goes with', replace: 'Replace', add: 'Add replacement' },
  you: { tabs: ['Size', 'Style', 'Photos', 'Settings'], best: 'Best-fitting items' },
  tryOn: { tab: 'Photos', go: 'Try on', front: 'Add the photo of your front', keep: 'Keep', kept: 'Kept', made: 'AI image', on: /on you, made by AI/i, fit: 'Fit', setUp: 'Set up' },
  flat: { make: 'Make flat lay', choose: 'Choose the picture', open: 'Choose', use: 'Use', photo: 'Photo', made: 'AI image' },
  take: { front: 'front', texture: 'fabric', label: 'label', angles: 'Angles', type: 'Type', done: 'Done', many: 'Several items', each: 'One item each', anyway: 'Use anyway', checking: 'Checking', review: 'To review', find: 'Find', number: 'Number or name', link: 'Product page', discard: 'Discard', connect: 'Connect', orders: 'Orders', scan: 'Find orders', text: 'Text', read: 'Read', files: 'Choose files' },
  colours: { tab: 'Style', colouring: 'Colouring', photo: 'Add a photo of your face', face: 'Your face', from: 'From photo', white: /something white/, skin: 'Skin', hair: 'Hair', eyes: 'Eyes', none: 'None', suit: 'Suit you', born: 'Birth year', seems: 'Younger', build: 'Build', compare: 'Compare', never: 'Never', type: 'Type', cut: 'Cut', get: 'Get advice', update: 'Update', del: 'Delete' },
  body: { take: 'Take photos', choose: 'Choose photos', start: 'Start', stop: 'Stop', retake: 'Retake', fit: 'Fit', next: 'Next', back: 'Back', front: 'Choose front photo', height: 'Height, cm', born: 'Birth year', top: 'Top', shoes: 'Shoes', blocked: 'Camera is blocked', nobody: 'Nobody found', poses: ['Front', 'Half turned', 'Face'] },
  people: { wall: 'People', clock: /Hold to disconnect/ },
  wall: { wake: /wake the screen/i },
  mail: { gmail: 'Connect Gmail', calendar: 'Connect Google Calendar' },
} as const;
