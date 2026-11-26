/**
 * sunoTags.js - Vollständiger Referenzkatalog aller Suno AI Metatags (2026)
 * Exakt nach dem Standard und allen Kategorien von https://musci.io/blog/suno-tags
 * Enthält alle 322 Metatags in 6 Hauptkategorien und 29 Unterkategorien.
 */

export const SUNO_MAIN_CATEGORIES = {
  structure: {
    id: 'structure',
    label: 'Structure Tags',
    name: 'Song-Struktur',
    icon: 'Layers',
    color: 'amber',
    description: 'Definiert Abschnitte, Übergänge, Dynamik und Energieverlauf des Songs'
  },
  vocals: {
    id: 'vocals',
    label: 'Vocal Tags (Voice)',
    name: 'Gesang & Stimme',
    icon: 'Mic',
    color: 'pink',
    description: 'Charakter, Gesangsstil, Stimmeffekte und Emotion der Vocals'
  },
  instruments: {
    id: 'instruments',
    label: 'Instrument Tags',
    name: 'Instrumentierung & Soli',
    icon: 'Music',
    color: 'blue',
    description: 'Tasten-, Saiten-, Schlag-, Blas-, Synth- und Orchester-Instrumente'
  },
  mood_energy: {
    id: 'mood_energy',
    label: 'Mood & Energy Tags',
    name: 'Stimmung, Energie & Textur',
    icon: 'Zap',
    color: 'emerald',
    description: 'Emotionale Tonalität, Intensitätsstufen und Mix-Textur'
  },
  genre_style: {
    id: 'genre_style',
    label: 'Genre & Style Tags',
    name: 'Musikgenres & Styles',
    icon: 'Sparkles',
    color: 'purple',
    description: 'Stilistische Verankerung von Electronic über Hip-Hop, Rock bis Pop'
  },
  sound_effects: {
    id: 'sound_effects',
    label: 'Sound Effect Tags',
    name: 'Soundeffekte & Ambience',
    icon: 'Volume2',
    color: 'orange',
    description: 'Naturgeräusche, menschliche Laute, mechanische Sounds und Effekte'
  }
};

export const SUNO_ALL_TAGS = [
  {
    "tag": "[Intro]",
    "name": "Intro",
    "category": "structure",
    "subCategory": "Primary Structure Tags",
    "desc": "Instrumental opening",
    "useCase": "First 8-16 bars, sets the tone"
  },
  {
    "tag": "[Verse]",
    "name": "Verse",
    "category": "structure",
    "subCategory": "Primary Structure Tags",
    "desc": "Main narrative sections",
    "useCase": "Storytelling parts of your song"
  },
  {
    "tag": "[Pre-Chorus]",
    "name": "Pre-Chorus",
    "category": "structure",
    "subCategory": "Primary Structure Tags",
    "desc": "Build-up section",
    "useCase": "Creates tension before chorus"
  },
  {
    "tag": "[Chorus]",
    "name": "Chorus",
    "category": "structure",
    "subCategory": "Primary Structure Tags",
    "desc": "Main hook",
    "useCase": "Catchy, repeated section"
  },
  {
    "tag": "[Post-Chorus]",
    "name": "Post-Chorus",
    "category": "structure",
    "subCategory": "Primary Structure Tags",
    "desc": "Hook extension",
    "useCase": "Maintains energy after chorus"
  },
  {
    "tag": "[Bridge]",
    "name": "Bridge",
    "category": "structure",
    "subCategory": "Primary Structure Tags",
    "desc": "Contrasting section",
    "useCase": "Mid-song variation, often key change"
  },
  {
    "tag": "[Outro]",
    "name": "Outro",
    "category": "structure",
    "subCategory": "Primary Structure Tags",
    "desc": "Closing section",
    "useCase": "Wind down and ending"
  },
  {
    "tag": "[Hook]",
    "name": "Hook",
    "category": "structure",
    "subCategory": "Primary Structure Tags",
    "desc": "Catchy melodic phrase",
    "useCase": "Memorable instrumental or vocal line"
  },
  {
    "tag": "[Break]",
    "name": "Break",
    "category": "structure",
    "subCategory": "Dynamic Structure Tags",
    "desc": "Stripped-down section",
    "useCase": "Creating contrast, build-up moments"
  },
  {
    "tag": "[Drop]",
    "name": "Drop",
    "category": "structure",
    "subCategory": "Dynamic Structure Tags",
    "desc": "High-energy release",
    "useCase": "EDM, electronic, bass music"
  },
  {
    "tag": "[Buildup]",
    "name": "Buildup",
    "category": "structure",
    "subCategory": "Dynamic Structure Tags",
    "desc": "Tension increase",
    "useCase": "Before drops or climaxes"
  },
  {
    "tag": "[Fade Out]",
    "name": "Fade Out",
    "category": "structure",
    "subCategory": "Dynamic Structure Tags",
    "desc": "Gradual volume decrease",
    "useCase": "Classic song endings"
  },
  {
    "tag": "[Fade In]",
    "name": "Fade In",
    "category": "structure",
    "subCategory": "Dynamic Structure Tags",
    "desc": "Gradual volume increase",
    "useCase": "Atmospheric intros"
  },
  {
    "tag": "[Instrumental]",
    "name": "Instrumental",
    "category": "structure",
    "subCategory": "Dynamic Structure Tags",
    "desc": "No vocals",
    "useCase": "Solos, interludes"
  },
  {
    "tag": "[Interlude]",
    "name": "Interlude",
    "category": "structure",
    "subCategory": "Dynamic Structure Tags",
    "desc": "Brief musical passage",
    "useCase": "Between major sections"
  },
  {
    "tag": "[Solo]",
    "name": "Solo",
    "category": "structure",
    "subCategory": "Dynamic Structure Tags",
    "desc": "Featured instrument spotlight",
    "useCase": "Guitar solos, synth leads"
  },
  {
    "tag": "[Male Vocal]",
    "name": "Male Vocal",
    "category": "vocals",
    "subCategory": "Gender and Character Tags",
    "desc": "Male singer",
    "useCase": "Rock, hip-hop, country"
  },
  {
    "tag": "[Female Vocal]",
    "name": "Female Vocal",
    "category": "vocals",
    "subCategory": "Gender and Character Tags",
    "desc": "Female singer",
    "useCase": "Pop, R&B, folk"
  },
  {
    "tag": "[Male Vocalist]",
    "name": "Male Vocalist",
    "category": "vocals",
    "subCategory": "Gender and Character Tags",
    "desc": "Alternative phrasing",
    "useCase": "Same effect as Male Vocal"
  },
  {
    "tag": "[Female Vocalist]",
    "name": "Female Vocalist",
    "category": "vocals",
    "subCategory": "Gender and Character Tags",
    "desc": "Alternative phrasing",
    "useCase": "Same effect as Female Vocal"
  },
  {
    "tag": "[Duet]",
    "name": "Duet",
    "category": "vocals",
    "subCategory": "Gender and Character Tags",
    "desc": "Two voices alternating",
    "useCase": "Romantic songs, call-response"
  },
  {
    "tag": "[Choir]",
    "name": "Choir",
    "category": "vocals",
    "subCategory": "Gender and Character Tags",
    "desc": "Multiple voices",
    "useCase": "Gospel, anthems, epic moments"
  },
  {
    "tag": "[Boy]",
    "name": "Boy",
    "category": "vocals",
    "subCategory": "Gender and Character Tags",
    "desc": "Young male voice",
    "useCase": "Youthful character"
  },
  {
    "tag": "[Girl]",
    "name": "Girl",
    "category": "vocals",
    "subCategory": "Gender and Character Tags",
    "desc": "Young female voice",
    "useCase": "Youthful character"
  },
  {
    "tag": "[Man]",
    "name": "Man",
    "category": "vocals",
    "subCategory": "Gender and Character Tags",
    "desc": "Adult male narrator",
    "useCase": "Spoken word, story songs"
  },
  {
    "tag": "[Woman]",
    "name": "Woman",
    "category": "vocals",
    "subCategory": "Gender and Character Tags",
    "desc": "Adult female narrator",
    "useCase": "Spoken word, story songs"
  },
  {
    "tag": "[Whisper]",
    "name": "Whisper",
    "category": "vocals",
    "subCategory": "Vocal Style Tags",
    "desc": "Soft, intimate delivery",
    "useCase": "ASMR, intimate ballads"
  },
  {
    "tag": "[Spoken Word]",
    "name": "Spoken Word",
    "category": "vocals",
    "subCategory": "Vocal Style Tags",
    "desc": "Talking, not singing",
    "useCase": "Poetry, intros, hip-hop"
  },
  {
    "tag": "[Rap]",
    "name": "Rap",
    "category": "vocals",
    "subCategory": "Vocal Style Tags",
    "desc": "Rhythmic spoken delivery",
    "useCase": "Hip-hop, trap"
  },
  {
    "tag": "[Harmonies]",
    "name": "Harmonies",
    "category": "vocals",
    "subCategory": "Vocal Style Tags",
    "desc": "Layered vocal parts",
    "useCase": "Pop, R&B, gospel"
  },
  {
    "tag": "[Falsetto]",
    "name": "Falsetto",
    "category": "vocals",
    "subCategory": "Vocal Style Tags",
    "desc": "High male register",
    "useCase": "R&B, pop, disco"
  },
  {
    "tag": "[Belting]",
    "name": "Belting",
    "category": "vocals",
    "subCategory": "Vocal Style Tags",
    "desc": "Powerful sustained notes",
    "useCase": "Pop, musical theater"
  },
  {
    "tag": "[Growl]",
    "name": "Growl",
    "category": "vocals",
    "subCategory": "Vocal Style Tags",
    "desc": "Aggressive vocal texture",
    "useCase": "Metal, rock"
  },
  {
    "tag": "[Crooning]",
    "name": "Crooning",
    "category": "vocals",
    "subCategory": "Vocal Style Tags",
    "desc": "Smooth, intimate style",
    "useCase": "Jazz, vintage pop"
  },
  {
    "tag": "[Operatic]",
    "name": "Operatic",
    "category": "vocals",
    "subCategory": "Vocal Style Tags",
    "desc": "Classical vocal technique",
    "useCase": "Opera, symphonic metal"
  },
  {
    "tag": "[Scat]",
    "name": "Scat",
    "category": "vocals",
    "subCategory": "Vocal Style Tags",
    "desc": "Improvised syllables",
    "useCase": "Jazz"
  },
  {
    "tag": "[Reverb]",
    "name": "Reverb",
    "category": "vocals",
    "subCategory": "Vocal Effect Tags",
    "desc": "Spacious, echoing sound",
    "useCase": "Ballads, ambient"
  },
  {
    "tag": "[Delay]",
    "name": "Delay",
    "category": "vocals",
    "subCategory": "Vocal Effect Tags",
    "desc": "Repeated echoes",
    "useCase": "Dub, experimental"
  },
  {
    "tag": "[AutoTune]",
    "name": "AutoTune",
    "category": "vocals",
    "subCategory": "Vocal Effect Tags",
    "desc": "Pitch correction/effect",
    "useCase": "Modern pop, trap"
  },
  {
    "tag": "[No AutoTune]",
    "name": "No AutoTune",
    "category": "vocals",
    "subCategory": "Vocal Effect Tags",
    "desc": "Natural pitch",
    "useCase": "Organic, acoustic styles"
  },
  {
    "tag": "[Distorted Vocals]",
    "name": "Distorted Vocals",
    "category": "vocals",
    "subCategory": "Vocal Effect Tags",
    "desc": "Gritty, overdriven",
    "useCase": "Rock, industrial"
  },
  {
    "tag": "[Filtered Vocals]",
    "name": "Filtered Vocals",
    "category": "vocals",
    "subCategory": "Vocal Effect Tags",
    "desc": "Frequency-modified",
    "useCase": "Lo-fi, phone effect"
  },
  {
    "tag": "[Vocoder]",
    "name": "Vocoder",
    "category": "vocals",
    "subCategory": "Vocal Effect Tags",
    "desc": "Robot-like processing",
    "useCase": "Electronic, synthwave"
  },
  {
    "tag": "[Telephone Effect]",
    "name": "Telephone Effect",
    "category": "vocals",
    "subCategory": "Vocal Effect Tags",
    "desc": "Filtered, narrow",
    "useCase": "Vintage, transitions"
  },
  {
    "tag": "[Vulnerable]",
    "name": "Vulnerable",
    "category": "vocals",
    "subCategory": "Vocal Emotion Tags",
    "desc": "Raw, exposed emotion",
    "useCase": "Ballads, confessional"
  },
  {
    "tag": "[Powerful]",
    "name": "Powerful",
    "category": "vocals",
    "subCategory": "Vocal Emotion Tags",
    "desc": "Strong, commanding",
    "useCase": "Anthems, rock"
  },
  {
    "tag": "[Soft]",
    "name": "Soft",
    "category": "vocals",
    "subCategory": "Vocal Emotion Tags",
    "desc": "Gentle, tender",
    "useCase": "Lullabies, love songs"
  },
  {
    "tag": "[Aggressive]",
    "name": "Aggressive",
    "category": "vocals",
    "subCategory": "Vocal Emotion Tags",
    "desc": "Intense, forceful",
    "useCase": "Metal, punk"
  },
  {
    "tag": "[Melancholic]",
    "name": "Melancholic",
    "category": "vocals",
    "subCategory": "Vocal Emotion Tags",
    "desc": "Sad, wistful",
    "useCase": "Ballads, indie"
  },
  {
    "tag": "[Joyful]",
    "name": "Joyful",
    "category": "vocals",
    "subCategory": "Vocal Emotion Tags",
    "desc": "Happy, celebratory",
    "useCase": "Pop, party songs"
  },
  {
    "tag": "[Sultry]",
    "name": "Sultry",
    "category": "vocals",
    "subCategory": "Vocal Emotion Tags",
    "desc": "Seductive, smooth",
    "useCase": "R&B, jazz"
  },
  {
    "tag": "[Defiant]",
    "name": "Defiant",
    "category": "vocals",
    "subCategory": "Vocal Emotion Tags",
    "desc": "Rebellious, strong",
    "useCase": "Rock, hip-hop"
  },
  {
    "tag": "[Piano]",
    "name": "Piano",
    "category": "instruments",
    "subCategory": "Keyboard Instruments",
    "desc": "Acoustic piano",
    "useCase": "Pop, classical, ballads"
  },
  {
    "tag": "[Electric Piano]",
    "name": "Electric Piano",
    "category": "instruments",
    "subCategory": "Keyboard Instruments",
    "desc": "Rhodes/Wurlitzer",
    "useCase": "Neo-soul, R&B, jazz"
  },
  {
    "tag": "[Rhodes]",
    "name": "Rhodes",
    "category": "instruments",
    "subCategory": "Keyboard Instruments",
    "desc": "Warm electric piano",
    "useCase": "Soul, R&B, lo-fi"
  },
  {
    "tag": "[Wurlitzer]",
    "name": "Wurlitzer",
    "category": "instruments",
    "subCategory": "Keyboard Instruments",
    "desc": "Bright electric piano",
    "useCase": "Rock, funk"
  },
  {
    "tag": "[Organ]",
    "name": "Organ",
    "category": "instruments",
    "subCategory": "Keyboard Instruments",
    "desc": "Hammond/church organ",
    "useCase": "Gospel, rock, jazz"
  },
  {
    "tag": "[Hammond Organ]",
    "name": "Hammond Organ",
    "category": "instruments",
    "subCategory": "Keyboard Instruments",
    "desc": "Classic rock organ",
    "useCase": "Blues, rock"
  },
  {
    "tag": "[Synth]",
    "name": "Synth",
    "category": "instruments",
    "subCategory": "Keyboard Instruments",
    "desc": "Synthesizer (general)",
    "useCase": "Electronic, pop"
  },
  {
    "tag": "[Analog Synth]",
    "name": "Analog Synth",
    "category": "instruments",
    "subCategory": "Keyboard Instruments",
    "desc": "Warm vintage synth",
    "useCase": "Synthwave, retro"
  },
  {
    "tag": "[Moog Synth]",
    "name": "Moog Synth",
    "category": "instruments",
    "subCategory": "Keyboard Instruments",
    "desc": "Classic Moog sound",
    "useCase": "Funk, electronic"
  },
  {
    "tag": "[Synth Pad]",
    "name": "Synth Pad",
    "category": "instruments",
    "subCategory": "Keyboard Instruments",
    "desc": "Sustained synth tones",
    "useCase": "Ambient, new age"
  },
  {
    "tag": "[Harpsichord]",
    "name": "Harpsichord",
    "category": "instruments",
    "subCategory": "Keyboard Instruments",
    "desc": "Baroque keyboard",
    "useCase": "Classical, baroque pop"
  },
  {
    "tag": "[Clavinet]",
    "name": "Clavinet",
    "category": "instruments",
    "subCategory": "Keyboard Instruments",
    "desc": "Funky keyboard",
    "useCase": "Funk, disco"
  },
  {
    "tag": "[Acoustic Guitar]",
    "name": "Acoustic Guitar",
    "category": "instruments",
    "subCategory": "String Instruments",
    "desc": "Steel or nylon string",
    "useCase": "Folk, country, pop"
  },
  {
    "tag": "[Electric Guitar]",
    "name": "Electric Guitar",
    "category": "instruments",
    "subCategory": "String Instruments",
    "desc": "Clean electric tone",
    "useCase": "Rock, indie, jazz"
  },
  {
    "tag": "[Distorted Guitar]",
    "name": "Distorted Guitar",
    "category": "instruments",
    "subCategory": "String Instruments",
    "desc": "Overdriven electric",
    "useCase": "Rock, metal, grunge"
  },
  {
    "tag": "[Guitar Solo]",
    "name": "Guitar Solo",
    "category": "instruments",
    "subCategory": "String Instruments",
    "desc": "Featured guitar lead",
    "useCase": "Rock, blues"
  },
  {
    "tag": "[Bass Guitar]",
    "name": "Bass Guitar",
    "category": "instruments",
    "subCategory": "String Instruments",
    "desc": "Electric bass",
    "useCase": "All genres"
  },
  {
    "tag": "[Slap Bass]",
    "name": "Slap Bass",
    "category": "instruments",
    "subCategory": "String Instruments",
    "desc": "Percussive bass",
    "useCase": "Funk, disco"
  },
  {
    "tag": "[Upright Bass]",
    "name": "Upright Bass",
    "category": "instruments",
    "subCategory": "String Instruments",
    "desc": "Acoustic double bass",
    "useCase": "Jazz, rockabilly"
  },
  {
    "tag": "[Violin]",
    "name": "Violin",
    "category": "instruments",
    "subCategory": "String Instruments",
    "desc": "Solo violin",
    "useCase": "Classical, folk, pop"
  },
  {
    "tag": "[Strings]",
    "name": "Strings",
    "category": "instruments",
    "subCategory": "String Instruments",
    "desc": "String ensemble",
    "useCase": "Orchestral, pop"
  },
  {
    "tag": "[String Quartet]",
    "name": "String Quartet",
    "category": "instruments",
    "subCategory": "String Instruments",
    "desc": "Chamber strings",
    "useCase": "Classical, indie"
  },
  {
    "tag": "[Cello]",
    "name": "Cello",
    "category": "instruments",
    "subCategory": "String Instruments",
    "desc": "Solo cello",
    "useCase": "Classical, ambient"
  },
  {
    "tag": "[Harp]",
    "name": "Harp",
    "category": "instruments",
    "subCategory": "String Instruments",
    "desc": "Concert harp",
    "useCase": "Classical, new age"
  },
  {
    "tag": "[Ukulele]",
    "name": "Ukulele",
    "category": "instruments",
    "subCategory": "String Instruments",
    "desc": "Hawaiian guitar",
    "useCase": "Indie, tropical"
  },
  {
    "tag": "[Banjo]",
    "name": "Banjo",
    "category": "instruments",
    "subCategory": "String Instruments",
    "desc": "Bluegrass banjo",
    "useCase": "Country, folk"
  },
  {
    "tag": "[Mandolin]",
    "name": "Mandolin",
    "category": "instruments",
    "subCategory": "String Instruments",
    "desc": "Italian strings",
    "useCase": "Folk, bluegrass"
  },
  {
    "tag": "[Sitar]",
    "name": "Sitar",
    "category": "instruments",
    "subCategory": "String Instruments",
    "desc": "Indian strings",
    "useCase": "World, psychedelic"
  },
  {
    "tag": "[Drums]",
    "name": "Drums",
    "category": "instruments",
    "subCategory": "Drums and Percussion",
    "desc": "Standard drum kit",
    "useCase": "All genres"
  },
  {
    "tag": "[Acoustic Drums]",
    "name": "Acoustic Drums",
    "category": "instruments",
    "subCategory": "Drums and Percussion",
    "desc": "Natural drum sound",
    "useCase": "Rock, jazz, pop"
  },
  {
    "tag": "[Electronic Drums]",
    "name": "Electronic Drums",
    "category": "instruments",
    "subCategory": "Drums and Percussion",
    "desc": "Synthetic drums",
    "useCase": "EDM, pop"
  },
  {
    "tag": "[808s]",
    "name": "808s",
    "category": "instruments",
    "subCategory": "Drums and Percussion",
    "desc": "Roland TR-808",
    "useCase": "Hip-hop, trap, R&B"
  },
  {
    "tag": "[808 Bass]",
    "name": "808 Bass",
    "category": "instruments",
    "subCategory": "Drums and Percussion",
    "desc": "Deep 808 kick",
    "useCase": "Trap, hip-hop"
  },
  {
    "tag": "[Drum Machine]",
    "name": "Drum Machine",
    "category": "instruments",
    "subCategory": "Drums and Percussion",
    "desc": "Programmed beats",
    "useCase": "Electronic, synthwave"
  },
  {
    "tag": "[TR-909]",
    "name": "TR-909",
    "category": "instruments",
    "subCategory": "Drums and Percussion",
    "desc": "Roland TR-909",
    "useCase": "House, techno"
  },
  {
    "tag": "[Breakbeat]",
    "name": "Breakbeat",
    "category": "instruments",
    "subCategory": "Drums and Percussion",
    "desc": "Chopped drum loops",
    "useCase": "Jungle, DnB"
  },
  {
    "tag": "[Brush Drums]",
    "name": "Brush Drums",
    "category": "instruments",
    "subCategory": "Drums and Percussion",
    "desc": "Jazz brushwork",
    "useCase": "Jazz, ballads"
  },
  {
    "tag": "[Percussion]",
    "name": "Percussion",
    "category": "instruments",
    "subCategory": "Drums and Percussion",
    "desc": "Hand drums, shakers",
    "useCase": "World, Latin"
  },
  {
    "tag": "[Taiko Drums]",
    "name": "Taiko Drums",
    "category": "instruments",
    "subCategory": "Drums and Percussion",
    "desc": "Japanese drums",
    "useCase": "Epic, cinematic"
  },
  {
    "tag": "[Congas]",
    "name": "Congas",
    "category": "instruments",
    "subCategory": "Drums and Percussion",
    "desc": "Latin drums",
    "useCase": "Salsa, Afrobeat"
  },
  {
    "tag": "[Bongos]",
    "name": "Bongos",
    "category": "instruments",
    "subCategory": "Drums and Percussion",
    "desc": "Hand drums",
    "useCase": "Latin, jazz"
  },
  {
    "tag": "[Tambourine]",
    "name": "Tambourine",
    "category": "instruments",
    "subCategory": "Drums and Percussion",
    "desc": "Jingle percussion",
    "useCase": "Pop, folk"
  },
  {
    "tag": "[Handclaps]",
    "name": "Handclaps",
    "category": "instruments",
    "subCategory": "Drums and Percussion",
    "desc": "Clapping sound",
    "useCase": "Pop, gospel"
  },
  {
    "tag": "[Saxophone]",
    "name": "Saxophone",
    "category": "instruments",
    "subCategory": "Wind and Brass Instruments",
    "desc": "Jazz sax",
    "useCase": "Jazz, R&B, pop"
  },
  {
    "tag": "[Tenor Sax]",
    "name": "Tenor Sax",
    "category": "instruments",
    "subCategory": "Wind and Brass Instruments",
    "desc": "Mid-range sax",
    "useCase": "Jazz, soul"
  },
  {
    "tag": "[Alto Sax]",
    "name": "Alto Sax",
    "category": "instruments",
    "subCategory": "Wind and Brass Instruments",
    "desc": "Bright sax",
    "useCase": "Jazz, ska"
  },
  {
    "tag": "[Trumpet]",
    "name": "Trumpet",
    "category": "instruments",
    "subCategory": "Wind and Brass Instruments",
    "desc": "Brass trumpet",
    "useCase": "Jazz, Latin, pop"
  },
  {
    "tag": "[Trombone]",
    "name": "Trombone",
    "category": "instruments",
    "subCategory": "Wind and Brass Instruments",
    "desc": "Low brass",
    "useCase": "Jazz, ska, funk"
  },
  {
    "tag": "[French Horn]",
    "name": "French Horn",
    "category": "instruments",
    "subCategory": "Wind and Brass Instruments",
    "desc": "Orchestral brass",
    "useCase": "Classical, cinematic"
  },
  {
    "tag": "[Brass Section]",
    "name": "Brass Section",
    "category": "instruments",
    "subCategory": "Wind and Brass Instruments",
    "desc": "Horn ensemble",
    "useCase": "Funk, soul, pop"
  },
  {
    "tag": "[Flute]",
    "name": "Flute",
    "category": "instruments",
    "subCategory": "Wind and Brass Instruments",
    "desc": "Woodwind",
    "useCase": "Classical, new age, folk"
  },
  {
    "tag": "[Clarinet]",
    "name": "Clarinet",
    "category": "instruments",
    "subCategory": "Wind and Brass Instruments",
    "desc": "Woodwind",
    "useCase": "Jazz, classical"
  },
  {
    "tag": "[Harmonica]",
    "name": "Harmonica",
    "category": "instruments",
    "subCategory": "Wind and Brass Instruments",
    "desc": "Blues harp",
    "useCase": "Blues, country, folk"
  },
  {
    "tag": "[Accordion]",
    "name": "Accordion",
    "category": "instruments",
    "subCategory": "Wind and Brass Instruments",
    "desc": "Squeeze box",
    "useCase": "Folk, polka, tango"
  },
  {
    "tag": "[Synth Bass]",
    "name": "Synth Bass",
    "category": "instruments",
    "subCategory": "Electronic and Synth Sounds",
    "desc": "Electronic bass",
    "useCase": "EDM, pop, synthwave"
  },
  {
    "tag": "[Arpeggiated Synth]",
    "name": "Arpeggiated Synth",
    "category": "instruments",
    "subCategory": "Electronic and Synth Sounds",
    "desc": "Arpeggiator patterns",
    "useCase": "Synthwave, trance"
  },
  {
    "tag": "[Lead Synth]",
    "name": "Lead Synth",
    "category": "instruments",
    "subCategory": "Electronic and Synth Sounds",
    "desc": "Melodic synth line",
    "useCase": "Electronic, pop"
  },
  {
    "tag": "[Synth Stabs]",
    "name": "Synth Stabs",
    "category": "instruments",
    "subCategory": "Electronic and Synth Sounds",
    "desc": "Short synth hits",
    "useCase": "House, disco"
  },
  {
    "tag": "[Pad]",
    "name": "Pad",
    "category": "instruments",
    "subCategory": "Electronic and Synth Sounds",
    "desc": "Atmospheric synth",
    "useCase": "Ambient, new age"
  },
  {
    "tag": "[Pluck Synth]",
    "name": "Pluck Synth",
    "category": "instruments",
    "subCategory": "Electronic and Synth Sounds",
    "desc": "Plucked synth sound",
    "useCase": "Tropical house"
  },
  {
    "tag": "[Acid Bass]",
    "name": "Acid Bass",
    "category": "instruments",
    "subCategory": "Electronic and Synth Sounds",
    "desc": "TB-303 sound",
    "useCase": "Acid house, techno"
  },
  {
    "tag": "[Supersaw]",
    "name": "Supersaw",
    "category": "instruments",
    "subCategory": "Electronic and Synth Sounds",
    "desc": "Layered saw waves",
    "useCase": "Trance, EDM"
  },
  {
    "tag": "[Wobbly Bass]",
    "name": "Wobbly Bass",
    "category": "instruments",
    "subCategory": "Electronic and Synth Sounds",
    "desc": "LFO modulated bass",
    "useCase": "Dubstep"
  },
  {
    "tag": "[Glitch]",
    "name": "Glitch",
    "category": "instruments",
    "subCategory": "Electronic and Synth Sounds",
    "desc": "Stuttered effects",
    "useCase": "Experimental, IDM"
  },
  {
    "tag": "[Orchestra]",
    "name": "Orchestra",
    "category": "instruments",
    "subCategory": "Orchestral and Cinematic",
    "desc": "Full orchestra",
    "useCase": "Cinematic, classical"
  },
  {
    "tag": "[Full Orchestra]",
    "name": "Full Orchestra",
    "category": "instruments",
    "subCategory": "Orchestral and Cinematic",
    "desc": "Maximum ensemble",
    "useCase": "Epic, trailer music"
  },
  {
    "tag": "[Chamber Orchestra]",
    "name": "Chamber Orchestra",
    "category": "instruments",
    "subCategory": "Orchestral and Cinematic",
    "desc": "Smaller ensemble",
    "useCase": "Classical, indie"
  },
  {
    "tag": "[Orchestral Strings]",
    "name": "Orchestral Strings",
    "category": "instruments",
    "subCategory": "Orchestral and Cinematic",
    "desc": "Lush string section",
    "useCase": "Ballads, cinematic"
  },
  {
    "tag": "[Brass Stabs]",
    "name": "Brass Stabs",
    "category": "instruments",
    "subCategory": "Orchestral and Cinematic",
    "desc": "Dramatic brass hits",
    "useCase": "Trailer, epic"
  },
  {
    "tag": "[Timpani]",
    "name": "Timpani",
    "category": "instruments",
    "subCategory": "Orchestral and Cinematic",
    "desc": "Orchestral drums",
    "useCase": "Classical, cinematic"
  },
  {
    "tag": "[Choir Vocals]",
    "name": "Choir Vocals",
    "category": "instruments",
    "subCategory": "Orchestral and Cinematic",
    "desc": "Vocal ensemble",
    "useCase": "Epic, religious"
  },
  {
    "tag": "[Cinematic Percussion]",
    "name": "Cinematic Percussion",
    "category": "instruments",
    "subCategory": "Orchestral and Cinematic",
    "desc": "Impact drums",
    "useCase": "Trailers, action"
  },
  {
    "tag": "[Uplifting]",
    "name": "Uplifting",
    "category": "mood_energy",
    "subCategory": "Mood Tags",
    "desc": "Positive, inspiring",
    "useCase": "Anthems, motivational"
  },
  {
    "tag": "[Melancholic]",
    "name": "Melancholic",
    "category": "mood_energy",
    "subCategory": "Mood Tags",
    "desc": "Sad, reflective",
    "useCase": "Ballads, indie"
  },
  {
    "tag": "[Haunting]",
    "name": "Haunting",
    "category": "mood_energy",
    "subCategory": "Mood Tags",
    "desc": "Eerie, mysterious",
    "useCase": "Horror, ambient"
  },
  {
    "tag": "[Dark]",
    "name": "Dark",
    "category": "mood_energy",
    "subCategory": "Mood Tags",
    "desc": "Brooding, ominous",
    "useCase": "Metal, industrial"
  },
  {
    "tag": "[Joyful]",
    "name": "Joyful",
    "category": "mood_energy",
    "subCategory": "Mood Tags",
    "desc": "Happy, celebratory",
    "useCase": "Pop, party music"
  },
  {
    "tag": "[Nostalgic]",
    "name": "Nostalgic",
    "category": "mood_energy",
    "subCategory": "Mood Tags",
    "desc": "Wistful, retrospective",
    "useCase": "Synthwave, ballads"
  },
  {
    "tag": "[Somber]",
    "name": "Somber",
    "category": "mood_energy",
    "subCategory": "Mood Tags",
    "desc": "Serious, grave",
    "useCase": "Funeral, dramatic"
  },
  {
    "tag": "[Romantic]",
    "name": "Romantic",
    "category": "mood_energy",
    "subCategory": "Mood Tags",
    "desc": "Loving, tender",
    "useCase": "Love songs, R&B"
  },
  {
    "tag": "[Intense]",
    "name": "Intense",
    "category": "mood_energy",
    "subCategory": "Mood Tags",
    "desc": "Powerful, dramatic",
    "useCase": "Rock, EDM"
  },
  {
    "tag": "[Dreamy]",
    "name": "Dreamy",
    "category": "mood_energy",
    "subCategory": "Mood Tags",
    "desc": "Ethereal, hazy",
    "useCase": "Shoegaze, ambient"
  },
  {
    "tag": "[Peaceful]",
    "name": "Peaceful",
    "category": "mood_energy",
    "subCategory": "Mood Tags",
    "desc": "Calm, serene",
    "useCase": "Meditation, new age"
  },
  {
    "tag": "[Anxious]",
    "name": "Anxious",
    "category": "mood_energy",
    "subCategory": "Mood Tags",
    "desc": "Tense, uneasy",
    "useCase": "Thriller scores"
  },
  {
    "tag": "[Euphoric]",
    "name": "Euphoric",
    "category": "mood_energy",
    "subCategory": "Mood Tags",
    "desc": "Blissful, ecstatic",
    "useCase": "EDM drops, trance"
  },
  {
    "tag": "[Mysterious]",
    "name": "Mysterious",
    "category": "mood_energy",
    "subCategory": "Mood Tags",
    "desc": "Enigmatic, curious",
    "useCase": "Film noir, detective"
  },
  {
    "tag": "[Aggressive]",
    "name": "Aggressive",
    "category": "mood_energy",
    "subCategory": "Mood Tags",
    "desc": "Angry, confrontational",
    "useCase": "Metal, punk"
  },
  {
    "tag": "[Playful]",
    "name": "Playful",
    "category": "mood_energy",
    "subCategory": "Mood Tags",
    "desc": "Fun, lighthearted",
    "useCase": "Kids music, comedy"
  },
  {
    "tag": "[Epic]",
    "name": "Epic",
    "category": "mood_energy",
    "subCategory": "Mood Tags",
    "desc": "Grand, heroic",
    "useCase": "Cinematic, gaming"
  },
  {
    "tag": "[Intimate]",
    "name": "Intimate",
    "category": "mood_energy",
    "subCategory": "Mood Tags",
    "desc": "Personal, close",
    "useCase": "Acoustic, ballads"
  },
  {
    "tag": "[Bittersweet]",
    "name": "Bittersweet",
    "category": "mood_energy",
    "subCategory": "Mood Tags",
    "desc": "Mixed emotions",
    "useCase": "Indie, folk"
  },
  {
    "tag": "[Triumphant]",
    "name": "Triumphant",
    "category": "mood_energy",
    "subCategory": "Mood Tags",
    "desc": "Victorious, successful",
    "useCase": "Sports, finales"
  },
  {
    "tag": "[High Energy]",
    "name": "High Energy",
    "category": "mood_energy",
    "subCategory": "Energy Tags",
    "desc": "Maximum intensity",
    "useCase": "EDM, rock, workout"
  },
  {
    "tag": "[Medium Energy]",
    "name": "Medium Energy",
    "category": "mood_energy",
    "subCategory": "Energy Tags",
    "desc": "Moderate intensity",
    "useCase": "Pop, indie"
  },
  {
    "tag": "[Low Energy]",
    "name": "Low Energy",
    "category": "mood_energy",
    "subCategory": "Energy Tags",
    "desc": "Minimal intensity",
    "useCase": "Ambient, ballads"
  },
  {
    "tag": "[Chill]",
    "name": "Chill",
    "category": "mood_energy",
    "subCategory": "Energy Tags",
    "desc": "Relaxed, laid-back",
    "useCase": "Lo-fi, ambient"
  },
  {
    "tag": "[Driving]",
    "name": "Driving",
    "category": "mood_energy",
    "subCategory": "Energy Tags",
    "desc": "Propulsive, forward",
    "useCase": "Rock, electronic"
  },
  {
    "tag": "[Explosive]",
    "name": "Explosive",
    "category": "mood_energy",
    "subCategory": "Energy Tags",
    "desc": "Sudden intensity",
    "useCase": "Drops, climaxes"
  },
  {
    "tag": "[Building]",
    "name": "Building",
    "category": "mood_energy",
    "subCategory": "Energy Tags",
    "desc": "Increasing intensity",
    "useCase": "Buildups, verses"
  },
  {
    "tag": "[Relaxed]",
    "name": "Relaxed",
    "category": "mood_energy",
    "subCategory": "Energy Tags",
    "desc": "Calm, easy",
    "useCase": "Jazz, acoustic"
  },
  {
    "tag": "[Frantic]",
    "name": "Frantic",
    "category": "mood_energy",
    "subCategory": "Energy Tags",
    "desc": "Chaotic, fast",
    "useCase": "Punk, metal"
  },
  {
    "tag": "[Steady]",
    "name": "Steady",
    "category": "mood_energy",
    "subCategory": "Energy Tags",
    "desc": "Consistent energy",
    "useCase": "Groove, dance"
  },
  {
    "tag": "[Lo-fi]",
    "name": "Lo-fi",
    "category": "mood_energy",
    "subCategory": "Texture and Production Tags",
    "desc": "Warm, degraded",
    "useCase": "Hip-hop, indie"
  },
  {
    "tag": "[Gritty]",
    "name": "Gritty",
    "category": "mood_energy",
    "subCategory": "Texture and Production Tags",
    "desc": "Rough, distorted",
    "useCase": "Rock, industrial"
  },
  {
    "tag": "[Clean]",
    "name": "Clean",
    "category": "mood_energy",
    "subCategory": "Texture and Production Tags",
    "desc": "Polished, clear",
    "useCase": "Pop, R&B"
  },
  {
    "tag": "[Raw]",
    "name": "Raw",
    "category": "mood_energy",
    "subCategory": "Texture and Production Tags",
    "desc": "Unprocessed, live",
    "useCase": "Punk, garage"
  },
  {
    "tag": "[Lush]",
    "name": "Lush",
    "category": "mood_energy",
    "subCategory": "Texture and Production Tags",
    "desc": "Rich, full",
    "useCase": "Orchestral, ambient"
  },
  {
    "tag": "[Sparse]",
    "name": "Sparse",
    "category": "mood_energy",
    "subCategory": "Texture and Production Tags",
    "desc": "Minimal, open",
    "useCase": "Minimalist, acoustic"
  },
  {
    "tag": "[Tape-Saturated]",
    "name": "Tape-Saturated",
    "category": "mood_energy",
    "subCategory": "Texture and Production Tags",
    "desc": "Warm analog",
    "useCase": "Vintage, lo-fi"
  },
  {
    "tag": "[Vinyl Hiss]",
    "name": "Vinyl Hiss",
    "category": "mood_energy",
    "subCategory": "Texture and Production Tags",
    "desc": "Record crackle",
    "useCase": "Lo-fi, retro"
  },
  {
    "tag": "[Atmospheric]",
    "name": "Atmospheric",
    "category": "mood_energy",
    "subCategory": "Texture and Production Tags",
    "desc": "Spacious, ambient",
    "useCase": "Ambient, post-rock"
  },
  {
    "tag": "[Punchy]",
    "name": "Punchy",
    "category": "mood_energy",
    "subCategory": "Texture and Production Tags",
    "desc": "Tight, impactful",
    "useCase": "Dance, hip-hop"
  },
  {
    "tag": "[Warm]",
    "name": "Warm",
    "category": "mood_energy",
    "subCategory": "Texture and Production Tags",
    "desc": "Rich low-mids",
    "useCase": "Soul, jazz"
  },
  {
    "tag": "[Bright]",
    "name": "Bright",
    "category": "mood_energy",
    "subCategory": "Texture and Production Tags",
    "desc": "Enhanced highs",
    "useCase": "Pop, EDM"
  },
  {
    "tag": "[Muddy]",
    "name": "Muddy",
    "category": "mood_energy",
    "subCategory": "Texture and Production Tags",
    "desc": "Dark, unclear",
    "useCase": "Grunge aesthetic"
  },
  {
    "tag": "[Polished]",
    "name": "Polished",
    "category": "mood_energy",
    "subCategory": "Texture and Production Tags",
    "desc": "Professional mix",
    "useCase": "Commercial, pop"
  },
  {
    "tag": "[EDM]",
    "name": "EDM",
    "category": "genre_style",
    "subCategory": "Electronic and Dance",
    "desc": "Electronic Dance Music",
    "useCase": "Big drops, festival energy"
  },
  {
    "tag": "[House]",
    "name": "House",
    "category": "genre_style",
    "subCategory": "Electronic and Dance",
    "desc": "Four-on-floor electronic",
    "useCase": "120-130 BPM, steady groove"
  },
  {
    "tag": "[Deep House]",
    "name": "Deep House",
    "category": "genre_style",
    "subCategory": "Electronic and Dance",
    "desc": "Soulful house",
    "useCase": "Warm bass, mellow"
  },
  {
    "tag": "[Tech House]",
    "name": "Tech House",
    "category": "genre_style",
    "subCategory": "Electronic and Dance",
    "desc": "Minimal house",
    "useCase": "Groove-focused"
  },
  {
    "tag": "[Techno]",
    "name": "Techno",
    "category": "genre_style",
    "subCategory": "Electronic and Dance",
    "desc": "Industrial electronic",
    "useCase": "Repetitive, dark"
  },
  {
    "tag": "[Trance]",
    "name": "Trance",
    "category": "genre_style",
    "subCategory": "Electronic and Dance",
    "desc": "Euphoric electronic",
    "useCase": "Build-ups, breakdowns"
  },
  {
    "tag": "[Dubstep]",
    "name": "Dubstep",
    "category": "genre_style",
    "subCategory": "Electronic and Dance",
    "desc": "Heavy bass electronic",
    "useCase": "Wobble bass, half-time"
  },
  {
    "tag": "[Drum and Bass]",
    "name": "Drum and Bass",
    "category": "genre_style",
    "subCategory": "Electronic and Dance",
    "desc": "Fast breakbeat",
    "useCase": "160-180 BPM, jungle"
  },
  {
    "tag": "[Ambient]",
    "name": "Ambient",
    "category": "genre_style",
    "subCategory": "Electronic and Dance",
    "desc": "Atmospheric electronic",
    "useCase": "Textural, no beat"
  },
  {
    "tag": "[Synthwave]",
    "name": "Synthwave",
    "category": "genre_style",
    "subCategory": "Electronic and Dance",
    "desc": "80s-inspired synth",
    "useCase": "Retro, neon aesthetic"
  },
  {
    "tag": "[Retrowave]",
    "name": "Retrowave",
    "category": "genre_style",
    "subCategory": "Electronic and Dance",
    "desc": "Vintage electronic",
    "useCase": "Nostalgic, synth-driven"
  },
  {
    "tag": "[Chillwave]",
    "name": "Chillwave",
    "category": "genre_style",
    "subCategory": "Electronic and Dance",
    "desc": "Relaxed synth-pop",
    "useCase": "Dreamy, hazy"
  },
  {
    "tag": "[Future Bass]",
    "name": "Future Bass",
    "category": "genre_style",
    "subCategory": "Electronic and Dance",
    "desc": "Modern electronic",
    "useCase": "Bright chords, sidechaining"
  },
  {
    "tag": "[Trap]",
    "name": "Trap",
    "category": "genre_style",
    "subCategory": "Electronic and Dance",
    "desc": "Hip-hop influenced EDM",
    "useCase": "808s, hi-hats"
  },
  {
    "tag": "[Electro]",
    "name": "Electro",
    "category": "genre_style",
    "subCategory": "Electronic and Dance",
    "desc": "Funky electronic",
    "useCase": "Robotic, rhythmic"
  },
  {
    "tag": "[Industrial]",
    "name": "Industrial",
    "category": "genre_style",
    "subCategory": "Electronic and Dance",
    "desc": "Harsh electronic",
    "useCase": "Distorted, mechanical"
  },
  {
    "tag": "[IDM]",
    "name": "IDM",
    "category": "genre_style",
    "subCategory": "Electronic and Dance",
    "desc": "Intelligent Dance Music",
    "useCase": "Complex, experimental"
  },
  {
    "tag": "[Downtempo]",
    "name": "Downtempo",
    "category": "genre_style",
    "subCategory": "Electronic and Dance",
    "desc": "Slow electronic",
    "useCase": "Chillout, trip-hop"
  },
  {
    "tag": "[Chillstep]",
    "name": "Chillstep",
    "category": "genre_style",
    "subCategory": "Electronic and Dance",
    "desc": "Melodic dubstep",
    "useCase": "Softer dubstep"
  },
  {
    "tag": "[Hardstyle]",
    "name": "Hardstyle",
    "category": "genre_style",
    "subCategory": "Electronic and Dance",
    "desc": "Hard dance",
    "useCase": "Aggressive kicks"
  },
  {
    "tag": "[Hip Hop]",
    "name": "Hip Hop",
    "category": "genre_style",
    "subCategory": "Hip-Hop and R&B",
    "desc": "Classic hip-hop",
    "useCase": "Boom bap, sampling"
  },
  {
    "tag": "[Rap]",
    "name": "Rap",
    "category": "genre_style",
    "subCategory": "Hip-Hop and R&B",
    "desc": "Vocal-focused hip-hop",
    "useCase": "Lyrical, rhythmic"
  },
  {
    "tag": "[Boom Bap]",
    "name": "Boom Bap",
    "category": "genre_style",
    "subCategory": "Hip-Hop and R&B",
    "desc": "90s hip-hop style",
    "useCase": "Chopped samples, drums"
  },
  {
    "tag": "[Atlanta Rap]",
    "name": "Atlanta Rap",
    "category": "genre_style",
    "subCategory": "Hip-Hop and R&B",
    "desc": "Southern hip-hop",
    "useCase": "Trap beats, ad-libs"
  },
  {
    "tag": "[Hardcore Rap]",
    "name": "Hardcore Rap",
    "category": "genre_style",
    "subCategory": "Hip-Hop and R&B",
    "desc": "Aggressive hip-hop",
    "useCase": "Hard beats, intense"
  },
  {
    "tag": "[Lo-fi Hip Hop]",
    "name": "Lo-fi Hip Hop",
    "category": "genre_style",
    "subCategory": "Hip-Hop and R&B",
    "desc": "Chill hip-hop",
    "useCase": "Mellow, sample-based"
  },
  {
    "tag": "[R&B]",
    "name": "R&B",
    "category": "genre_style",
    "subCategory": "Hip-Hop and R&B",
    "desc": "Rhythm and Blues",
    "useCase": "Soulful, smooth"
  },
  {
    "tag": "[Neo-Soul]",
    "name": "Neo-Soul",
    "category": "genre_style",
    "subCategory": "Hip-Hop and R&B",
    "desc": "Modern soul",
    "useCase": "Live instruments"
  },
  {
    "tag": "[Soul]",
    "name": "Soul",
    "category": "genre_style",
    "subCategory": "Hip-Hop and R&B",
    "desc": "Classic soul",
    "useCase": "Gospel roots, emotional"
  },
  {
    "tag": "[Funk]",
    "name": "Funk",
    "category": "genre_style",
    "subCategory": "Hip-Hop and R&B",
    "desc": "Groove-based",
    "useCase": "Syncopated, bass-heavy"
  },
  {
    "tag": "[Contemporary R&B]",
    "name": "Contemporary R&B",
    "category": "genre_style",
    "subCategory": "Hip-Hop and R&B",
    "desc": "Modern R&B",
    "useCase": "Electronic elements"
  },
  {
    "tag": "[Rock]",
    "name": "Rock",
    "category": "genre_style",
    "subCategory": "Rock and Alternative",
    "desc": "General rock",
    "useCase": "Guitars, drums"
  },
  {
    "tag": "[Classic Rock]",
    "name": "Classic Rock",
    "category": "genre_style",
    "subCategory": "Rock and Alternative",
    "desc": "60s-80s rock",
    "useCase": "Blues-based, anthemic"
  },
  {
    "tag": "[Indie Rock]",
    "name": "Indie Rock",
    "category": "genre_style",
    "subCategory": "Rock and Alternative",
    "desc": "Independent rock",
    "useCase": "Lo-fi, alternative"
  },
  {
    "tag": "[Alternative Rock]",
    "name": "Alternative Rock",
    "category": "genre_style",
    "subCategory": "Rock and Alternative",
    "desc": "Alt-rock",
    "useCase": "90s influence"
  },
  {
    "tag": "[Pop Rock]",
    "name": "Pop Rock",
    "category": "genre_style",
    "subCategory": "Rock and Alternative",
    "desc": "Radio-friendly rock",
    "useCase": "Melodic, accessible"
  },
  {
    "tag": "[Hard Rock]",
    "name": "Hard Rock",
    "category": "genre_style",
    "subCategory": "Rock and Alternative",
    "desc": "Heavy rock",
    "useCase": "Distorted, powerful"
  },
  {
    "tag": "[Punk Rock]",
    "name": "Punk Rock",
    "category": "genre_style",
    "subCategory": "Rock and Alternative",
    "desc": "Fast, aggressive",
    "useCase": "DIY, rebellious"
  },
  {
    "tag": "[Post-Punk]",
    "name": "Post-Punk",
    "category": "genre_style",
    "subCategory": "Rock and Alternative",
    "desc": "Artsy punk",
    "useCase": "Atmospheric, dark"
  },
  {
    "tag": "[Grunge]",
    "name": "Grunge",
    "category": "genre_style",
    "subCategory": "Rock and Alternative",
    "desc": "Seattle sound",
    "useCase": "Dirty, angst"
  },
  {
    "tag": "[Metal]",
    "name": "Metal",
    "category": "genre_style",
    "subCategory": "Rock and Alternative",
    "desc": "Heavy metal",
    "useCase": "Distortion, power"
  },
  {
    "tag": "[Heavy Metal]",
    "name": "Heavy Metal",
    "category": "genre_style",
    "subCategory": "Rock and Alternative",
    "desc": "Classic metal",
    "useCase": "Riffs, solos"
  },
  {
    "tag": "[Alternative Metal]",
    "name": "Alternative Metal",
    "category": "genre_style",
    "subCategory": "Rock and Alternative",
    "desc": "Modern metal",
    "useCase": "Varied influences"
  },
  {
    "tag": "[Progressive Rock]",
    "name": "Progressive Rock",
    "category": "genre_style",
    "subCategory": "Rock and Alternative",
    "desc": "Complex rock",
    "useCase": "Long songs, technical"
  },
  {
    "tag": "[Psychedelic Rock]",
    "name": "Psychedelic Rock",
    "category": "genre_style",
    "subCategory": "Rock and Alternative",
    "desc": "Trippy rock",
    "useCase": "Effects, experimentation"
  },
  {
    "tag": "[Garage Rock]",
    "name": "Garage Rock",
    "category": "genre_style",
    "subCategory": "Rock and Alternative",
    "desc": "Raw rock",
    "useCase": "Unpolished, energetic"
  },
  {
    "tag": "[Blues Rock]",
    "name": "Blues Rock",
    "category": "genre_style",
    "subCategory": "Rock and Alternative",
    "desc": "Blues-influenced",
    "useCase": "Guitar-driven"
  },
  {
    "tag": "[Southern Rock]",
    "name": "Southern Rock",
    "category": "genre_style",
    "subCategory": "Rock and Alternative",
    "desc": "American south",
    "useCase": "Country influence"
  },
  {
    "tag": "[Post-Hardcore]",
    "name": "Post-Hardcore",
    "category": "genre_style",
    "subCategory": "Rock and Alternative",
    "desc": "Aggressive alternative",
    "useCase": "Screaming, dynamics"
  },
  {
    "tag": "[Emo]",
    "name": "Emo",
    "category": "genre_style",
    "subCategory": "Rock and Alternative",
    "desc": "Emotional rock",
    "useCase": "Confessional, melodic"
  },
  {
    "tag": "[Shoegaze]",
    "name": "Shoegaze",
    "category": "genre_style",
    "subCategory": "Rock and Alternative",
    "desc": "Dreamy rock",
    "useCase": "Effects-heavy, ethereal"
  },
  {
    "tag": "[Pop]",
    "name": "Pop",
    "category": "genre_style",
    "subCategory": "Pop and Mainstream",
    "desc": "Popular music",
    "useCase": "Catchy, accessible"
  },
  {
    "tag": "[Synth Pop]",
    "name": "Synth Pop",
    "category": "genre_style",
    "subCategory": "Pop and Mainstream",
    "desc": "Synthesizer pop",
    "useCase": "80s influence"
  },
  {
    "tag": "[Electropop]",
    "name": "Electropop",
    "category": "genre_style",
    "subCategory": "Pop and Mainstream",
    "desc": "Electronic pop",
    "useCase": "Modern, danceable"
  },
  {
    "tag": "[Indie Pop]",
    "name": "Indie Pop",
    "category": "genre_style",
    "subCategory": "Pop and Mainstream",
    "desc": "Independent pop",
    "useCase": "Quirky, melodic"
  },
  {
    "tag": "[Dream Pop]",
    "name": "Dream Pop",
    "category": "genre_style",
    "subCategory": "Pop and Mainstream",
    "desc": "Ethereal pop",
    "useCase": "Atmospheric, reverb"
  },
  {
    "tag": "[Bedroom Pop]",
    "name": "Bedroom Pop",
    "category": "genre_style",
    "subCategory": "Pop and Mainstream",
    "desc": "DIY pop",
    "useCase": "Intimate, lo-fi"
  },
  {
    "tag": "[Art Pop]",
    "name": "Art Pop",
    "category": "genre_style",
    "subCategory": "Pop and Mainstream",
    "desc": "Experimental pop",
    "useCase": "Avant-garde elements"
  },
  {
    "tag": "[Dance Pop]",
    "name": "Dance Pop",
    "category": "genre_style",
    "subCategory": "Pop and Mainstream",
    "desc": "Club-oriented pop",
    "useCase": "Uptempo, party"
  },
  {
    "tag": "[K-Pop]",
    "name": "K-Pop",
    "category": "genre_style",
    "subCategory": "Pop and Mainstream",
    "desc": "Korean pop",
    "useCase": "Polished, choreography"
  },
  {
    "tag": "[J-Pop]",
    "name": "J-Pop",
    "category": "genre_style",
    "subCategory": "Pop and Mainstream",
    "desc": "Japanese pop",
    "useCase": "Bright, melodic"
  },
  {
    "tag": "[City Pop]",
    "name": "City Pop",
    "category": "genre_style",
    "subCategory": "Pop and Mainstream",
    "desc": "Japanese 80s pop",
    "useCase": "Smooth, funky"
  },
  {
    "tag": "[Teen Pop]",
    "name": "Teen Pop",
    "category": "genre_style",
    "subCategory": "Pop and Mainstream",
    "desc": "Youth-oriented",
    "useCase": "Catchy, simple"
  },
  {
    "tag": "[Bubblegum Pop]",
    "name": "Bubblegum Pop",
    "category": "genre_style",
    "subCategory": "Pop and Mainstream",
    "desc": "Sweet pop",
    "useCase": "Simple, upbeat"
  },
  {
    "tag": "[Country]",
    "name": "Country",
    "category": "genre_style",
    "subCategory": "Country and Folk",
    "desc": "American country",
    "useCase": "Acoustic, storytelling"
  },
  {
    "tag": "[Country & Americana]",
    "name": "Country & Americana",
    "category": "genre_style",
    "subCategory": "Country and Folk",
    "desc": "Roots music",
    "useCase": "Traditional, authentic"
  },
  {
    "tag": "[Modern Country]",
    "name": "Modern Country",
    "category": "genre_style",
    "subCategory": "Country and Folk",
    "desc": "Contemporary",
    "useCase": "Pop influence"
  },
  {
    "tag": "[Outlaw Country]",
    "name": "Outlaw Country",
    "category": "genre_style",
    "subCategory": "Country and Folk",
    "desc": "Rebellious country",
    "useCase": "70s style"
  },
  {
    "tag": "[Bluegrass]",
    "name": "Bluegrass",
    "category": "genre_style",
    "subCategory": "Country and Folk",
    "desc": "Appalachian",
    "useCase": "Banjo, fast picking"
  },
  {
    "tag": "[Folk]",
    "name": "Folk",
    "category": "genre_style",
    "subCategory": "Country and Folk",
    "desc": "Traditional folk",
    "useCase": "Acoustic, narrative"
  },
  {
    "tag": "[Indie Folk]",
    "name": "Indie Folk",
    "category": "genre_style",
    "subCategory": "Country and Folk",
    "desc": "Modern folk",
    "useCase": "Lo-fi, intimate"
  },
  {
    "tag": "[Americana]",
    "name": "Americana",
    "category": "genre_style",
    "subCategory": "Country and Folk",
    "desc": "American roots",
    "useCase": "Blues, folk, country"
  },
  {
    "tag": "[Singer-Songwriter]",
    "name": "Singer-Songwriter",
    "category": "genre_style",
    "subCategory": "Country and Folk",
    "desc": "Personal",
    "useCase": "Acoustic, confessional"
  },
  {
    "tag": "[Celtic]",
    "name": "Celtic",
    "category": "genre_style",
    "subCategory": "Country and Folk",
    "desc": "Irish/Scottish",
    "useCase": "Traditional instruments"
  },
  {
    "tag": "[Jazz]",
    "name": "Jazz",
    "category": "genre_style",
    "subCategory": "Jazz and Blues",
    "desc": "General jazz",
    "useCase": "Improvisation, swing"
  },
  {
    "tag": "[Smooth Jazz]",
    "name": "Smooth Jazz",
    "category": "genre_style",
    "subCategory": "Jazz and Blues",
    "desc": "Accessible jazz",
    "useCase": "Melodic, polished"
  },
  {
    "tag": "[Bebop]",
    "name": "Bebop",
    "category": "genre_style",
    "subCategory": "Jazz and Blues",
    "desc": "Fast jazz",
    "useCase": "Complex, virtuosic"
  },
  {
    "tag": "[Cool Jazz]",
    "name": "Cool Jazz",
    "category": "genre_style",
    "subCategory": "Jazz and Blues",
    "desc": "Relaxed jazz",
    "useCase": "Laid-back, subtle"
  },
  {
    "tag": "[Jazz Fusion]",
    "name": "Jazz Fusion",
    "category": "genre_style",
    "subCategory": "Jazz and Blues",
    "desc": "Rock/jazz blend",
    "useCase": "Electric, complex"
  },
  {
    "tag": "[Bossa Nova]",
    "name": "Bossa Nova",
    "category": "genre_style",
    "subCategory": "Jazz and Blues",
    "desc": "Brazilian jazz",
    "useCase": "Smooth, romantic"
  },
  {
    "tag": "[Blues]",
    "name": "Blues",
    "category": "genre_style",
    "subCategory": "Jazz and Blues",
    "desc": "American blues",
    "useCase": "12-bar, emotional"
  },
  {
    "tag": "[Delta Blues]",
    "name": "Delta Blues",
    "category": "genre_style",
    "subCategory": "Jazz and Blues",
    "desc": "Acoustic blues",
    "useCase": "Raw, traditional"
  },
  {
    "tag": "[Chicago Blues]",
    "name": "Chicago Blues",
    "category": "genre_style",
    "subCategory": "Jazz and Blues",
    "desc": "Electric blues",
    "useCase": "Band-based"
  },
  {
    "tag": "[Soul Jazz]",
    "name": "Soul Jazz",
    "category": "genre_style",
    "subCategory": "Jazz and Blues",
    "desc": "Groove-based jazz",
    "useCase": "Funky, organ"
  },
  {
    "tag": "[Swing]",
    "name": "Swing",
    "category": "genre_style",
    "subCategory": "Jazz and Blues",
    "desc": "Big band era",
    "useCase": "Danceable, horns"
  },
  {
    "tag": "[African]",
    "name": "African",
    "category": "genre_style",
    "subCategory": "World and Latin",
    "desc": "African rhythms",
    "useCase": "Polyrhythmic"
  },
  {
    "tag": "[Afrobeat]",
    "name": "Afrobeat",
    "category": "genre_style",
    "subCategory": "World and Latin",
    "desc": "Nigerian fusion",
    "useCase": "Horns, percussion"
  },
  {
    "tag": "[Reggae]",
    "name": "Reggae",
    "category": "genre_style",
    "subCategory": "World and Latin",
    "desc": "Jamaican",
    "useCase": "Offbeat, dub"
  },
  {
    "tag": "[Dancehall]",
    "name": "Dancehall",
    "category": "genre_style",
    "subCategory": "World and Latin",
    "desc": "Modern reggae",
    "useCase": "Digital, energetic"
  },
  {
    "tag": "[Latin]",
    "name": "Latin",
    "category": "genre_style",
    "subCategory": "World and Latin",
    "desc": "Latin American",
    "useCase": "Rhythmic, percussion"
  },
  {
    "tag": "[Salsa]",
    "name": "Salsa",
    "category": "genre_style",
    "subCategory": "World and Latin",
    "desc": "Cuban dance",
    "useCase": "Brass, complex rhythm"
  },
  {
    "tag": "[Bachata]",
    "name": "Bachata",
    "category": "genre_style",
    "subCategory": "World and Latin",
    "desc": "Dominican",
    "useCase": "Romantic guitar"
  },
  {
    "tag": "[Reggaeton]",
    "name": "Reggaeton",
    "category": "genre_style",
    "subCategory": "World and Latin",
    "desc": "Latin urban",
    "useCase": "Dembow rhythm"
  },
  {
    "tag": "[Flamenco]",
    "name": "Flamenco",
    "category": "genre_style",
    "subCategory": "World and Latin",
    "desc": "Spanish",
    "useCase": "Passionate guitar"
  },
  {
    "tag": "[World Music]",
    "name": "World Music",
    "category": "genre_style",
    "subCategory": "World and Latin",
    "desc": "Global fusion",
    "useCase": "Various traditions"
  },
  {
    "tag": "[Middle Eastern]",
    "name": "Middle Eastern",
    "category": "genre_style",
    "subCategory": "World and Latin",
    "desc": "Arabic/Persian",
    "useCase": "Scales, percussion"
  },
  {
    "tag": "[Indian]",
    "name": "Indian",
    "category": "genre_style",
    "subCategory": "World and Latin",
    "desc": "South Asian",
    "useCase": "Ragas, tabla"
  },
  {
    "tag": "[Classical]",
    "name": "Classical",
    "category": "genre_style",
    "subCategory": "Classical and Orchestral",
    "desc": "Western classical",
    "useCase": "Orchestral, composed"
  },
  {
    "tag": "[Baroque]",
    "name": "Baroque",
    "category": "genre_style",
    "subCategory": "Classical and Orchestral",
    "desc": "1600-1750 era",
    "useCase": "Ornate, harpsichord"
  },
  {
    "tag": "[Romantic]",
    "name": "Romantic",
    "category": "genre_style",
    "subCategory": "Classical and Orchestral",
    "desc": "19th century",
    "useCase": "Emotional, expressive"
  },
  {
    "tag": "[Orchestral]",
    "name": "Orchestral",
    "category": "genre_style",
    "subCategory": "Classical and Orchestral",
    "desc": "Full orchestra",
    "useCase": "Cinematic, grand"
  },
  {
    "tag": "[Chamber Music]",
    "name": "Chamber Music",
    "category": "genre_style",
    "subCategory": "Classical and Orchestral",
    "desc": "Small ensemble",
    "useCase": "Intimate, classical"
  },
  {
    "tag": "[Cinematic]",
    "name": "Cinematic",
    "category": "genre_style",
    "subCategory": "Classical and Orchestral",
    "desc": "Film score",
    "useCase": "Emotional, dramatic"
  },
  {
    "tag": "[Epic]",
    "name": "Epic",
    "category": "genre_style",
    "subCategory": "Classical and Orchestral",
    "desc": "Trailer music",
    "useCase": "Grand, powerful"
  },
  {
    "tag": "[Minimalist]",
    "name": "Minimalist",
    "category": "genre_style",
    "subCategory": "Classical and Orchestral",
    "desc": "Repetitive classical",
    "useCase": "Philip Glass style"
  },
  {
    "tag": "[Contemporary Classical]",
    "name": "Contemporary Classical",
    "category": "genre_style",
    "subCategory": "Classical and Orchestral",
    "desc": "Modern classical",
    "useCase": "Experimental"
  },
  {
    "tag": "[Neoclassical]",
    "name": "Neoclassical",
    "category": "genre_style",
    "subCategory": "Classical and Orchestral",
    "desc": "Modern + classical",
    "useCase": "Piano, strings"
  },
  {
    "tag": "[Opera]",
    "name": "Opera",
    "category": "genre_style",
    "subCategory": "Classical and Orchestral",
    "desc": "Theatrical singing",
    "useCase": "Dramatic vocals"
  },
  {
    "tag": "[Gospel]",
    "name": "Gospel",
    "category": "genre_style",
    "subCategory": "Other Genres",
    "desc": "Religious",
    "useCase": "Choir, spiritual"
  },
  {
    "tag": "[Christian & Gospel]",
    "name": "Christian & Gospel",
    "category": "genre_style",
    "subCategory": "Other Genres",
    "desc": "Faith-based",
    "useCase": "Inspirational"
  },
  {
    "tag": "[Christmas]",
    "name": "Christmas",
    "category": "genre_style",
    "subCategory": "Other Genres",
    "desc": "Holiday music",
    "useCase": "Festive, seasonal"
  },
  {
    "tag": "[New Age]",
    "name": "New Age",
    "category": "genre_style",
    "subCategory": "Other Genres",
    "desc": "Relaxation",
    "useCase": "Ambient, peaceful"
  },
  {
    "tag": "[Acoustic]",
    "name": "Acoustic",
    "category": "genre_style",
    "subCategory": "Other Genres",
    "desc": "Unplugged",
    "useCase": "Natural instruments"
  },
  {
    "tag": "[Lo-fi]",
    "name": "Lo-fi",
    "category": "genre_style",
    "subCategory": "Other Genres",
    "desc": "Low fidelity",
    "useCase": "Warm, vintage"
  },
  {
    "tag": "[Chill]",
    "name": "Chill",
    "category": "genre_style",
    "subCategory": "Other Genres",
    "desc": "Relaxed",
    "useCase": "Easy listening"
  },
  {
    "tag": "[Party]",
    "name": "Party",
    "category": "genre_style",
    "subCategory": "Other Genres",
    "desc": "Celebration",
    "useCase": "High energy, fun"
  },
  {
    "tag": "[Ballad]",
    "name": "Ballad",
    "category": "genre_style",
    "subCategory": "Other Genres",
    "desc": "Slow emotional",
    "useCase": "Piano/guitar, heartfelt"
  },
  {
    "tag": "[Girl Group]",
    "name": "Girl Group",
    "category": "genre_style",
    "subCategory": "Other Genres",
    "desc": "Female ensemble",
    "useCase": "Harmonies, pop"
  },
  {
    "tag": "[Birds Chirping]",
    "name": "Birds Chirping",
    "category": "sound_effects",
    "subCategory": "Environmental Sounds",
    "desc": "Nature birdsong",
    "useCase": "Peaceful intros, nature"
  },
  {
    "tag": "[Rain]",
    "name": "Rain",
    "category": "sound_effects",
    "subCategory": "Environmental Sounds",
    "desc": "Rainfall sounds",
    "useCase": "Moody, atmospheric"
  },
  {
    "tag": "[Thunder]",
    "name": "Thunder",
    "category": "sound_effects",
    "subCategory": "Environmental Sounds",
    "desc": "Storm sounds",
    "useCase": "Dramatic, dark"
  },
  {
    "tag": "[Wind]",
    "name": "Wind",
    "category": "sound_effects",
    "subCategory": "Environmental Sounds",
    "desc": "Wind howling",
    "useCase": "Desolate, eerie"
  },
  {
    "tag": "[Ocean Waves]",
    "name": "Ocean Waves",
    "category": "sound_effects",
    "subCategory": "Environmental Sounds",
    "desc": "Beach sounds",
    "useCase": "Relaxation, tropical"
  },
  {
    "tag": "[City Ambience]",
    "name": "City Ambience",
    "category": "sound_effects",
    "subCategory": "Environmental Sounds",
    "desc": "Urban sounds",
    "useCase": "Modern, urban"
  },
  {
    "tag": "[Forest]",
    "name": "Forest",
    "category": "sound_effects",
    "subCategory": "Environmental Sounds",
    "desc": "Woodland sounds",
    "useCase": "Nature, calm"
  },
  {
    "tag": "[Fire Crackling]",
    "name": "Fire Crackling",
    "category": "sound_effects",
    "subCategory": "Environmental Sounds",
    "desc": "Campfire",
    "useCase": "Cozy, acoustic"
  },
  {
    "tag": "[Applause]",
    "name": "Applause",
    "category": "sound_effects",
    "subCategory": "Human Sounds",
    "desc": "Clapping crowd",
    "useCase": "Live recordings, endings"
  },
  {
    "tag": "[Cheering]",
    "name": "Cheering",
    "category": "sound_effects",
    "subCategory": "Human Sounds",
    "desc": "Crowd excitement",
    "useCase": "Sports, celebration"
  },
  {
    "tag": "[Cheers and Applause]",
    "name": "Cheers and Applause",
    "category": "sound_effects",
    "subCategory": "Human Sounds",
    "desc": "Full crowd response",
    "useCase": "Concert feel"
  },
  {
    "tag": "[Clapping]",
    "name": "Clapping",
    "category": "sound_effects",
    "subCategory": "Human Sounds",
    "desc": "Hand claps",
    "useCase": "Rhythmic, gospel"
  },
  {
    "tag": "[Chuckles]",
    "name": "Chuckles",
    "category": "sound_effects",
    "subCategory": "Human Sounds",
    "desc": "Light laughter",
    "useCase": "Playful moments"
  },
  {
    "tag": "[Giggles]",
    "name": "Giggles",
    "category": "sound_effects",
    "subCategory": "Human Sounds",
    "desc": "Soft laughter",
    "useCase": "Cute, lighthearted"
  },
  {
    "tag": "[Groaning]",
    "name": "Groaning",
    "category": "sound_effects",
    "subCategory": "Human Sounds",
    "desc": "Vocal expression",
    "useCase": "Blues, emotional"
  },
  {
    "tag": "[Sighs]",
    "name": "Sighs",
    "category": "sound_effects",
    "subCategory": "Human Sounds",
    "desc": "Breathing out",
    "useCase": "Intimate, reflective"
  },
  {
    "tag": "[Whispers]",
    "name": "Whispers",
    "category": "sound_effects",
    "subCategory": "Human Sounds",
    "desc": "Soft speaking",
    "useCase": "ASMR, mysterious"
  },
  {
    "tag": "[Whistling]",
    "name": "Whistling",
    "category": "sound_effects",
    "subCategory": "Human Sounds",
    "desc": "Tuneful whistling",
    "useCase": "Carefree, folk"
  },
  {
    "tag": "[Screams]",
    "name": "Screams",
    "category": "sound_effects",
    "subCategory": "Human Sounds",
    "desc": "Loud vocal",
    "useCase": "Metal, horror"
  },
  {
    "tag": "[Cough]",
    "name": "Cough",
    "category": "sound_effects",
    "subCategory": "Human Sounds",
    "desc": "Clearing throat",
    "useCase": "Realistic, intros"
  },
  {
    "tag": "[Clears Throat]",
    "name": "Clears Throat",
    "category": "sound_effects",
    "subCategory": "Human Sounds",
    "desc": "Ahem sound",
    "useCase": "Speaking sections"
  },
  {
    "tag": "[Audience Laughing]",
    "name": "Audience Laughing",
    "category": "sound_effects",
    "subCategory": "Human Sounds",
    "desc": "Crowd laughter",
    "useCase": "Comedy, live"
  },
  {
    "tag": "[Phone Ringing]",
    "name": "Phone Ringing",
    "category": "sound_effects",
    "subCategory": "Mechanical and Electronic Sounds",
    "desc": "Telephone sound",
    "useCase": "Narrative, modern"
  },
  {
    "tag": "[Ringing]",
    "name": "Ringing",
    "category": "sound_effects",
    "subCategory": "Mechanical and Electronic Sounds",
    "desc": "Bell/phone",
    "useCase": "Alerts, transitions"
  },
  {
    "tag": "[Beeping]",
    "name": "Beeping",
    "category": "sound_effects",
    "subCategory": "Mechanical and Electronic Sounds",
    "desc": "Electronic beeps",
    "useCase": "Sci-fi, digital"
  },
  {
    "tag": "[Bell Dings]",
    "name": "Bell Dings",
    "category": "sound_effects",
    "subCategory": "Mechanical and Electronic Sounds",
    "desc": "Bell sounds",
    "useCase": "Alerts, Christmas"
  },
  {
    "tag": "[Bleep]",
    "name": "Bleep",
    "category": "sound_effects",
    "subCategory": "Mechanical and Electronic Sounds",
    "desc": "Short high pitch",
    "useCase": "Censored, digital"
  },
  {
    "tag": "[Static]",
    "name": "Static",
    "category": "sound_effects",
    "subCategory": "Mechanical and Electronic Sounds",
    "desc": "White noise",
    "useCase": "Radio, transitions"
  },
  {
    "tag": "[Record Scratch]",
    "name": "Record Scratch",
    "category": "sound_effects",
    "subCategory": "Mechanical and Electronic Sounds",
    "desc": "Vinyl scratch",
    "useCase": "DJ, hip-hop"
  },
  {
    "tag": "[Barking]",
    "name": "Barking",
    "category": "sound_effects",
    "subCategory": "Animal Sounds",
    "desc": "Dog sounds",
    "useCase": "Narrative, country"
  },
  {
    "tag": "[Squawking]",
    "name": "Squawking",
    "category": "sound_effects",
    "subCategory": "Animal Sounds",
    "desc": "Bird calls",
    "useCase": "Jungle, comedy"
  },
  {
    "tag": "[Howling]",
    "name": "Howling",
    "category": "sound_effects",
    "subCategory": "Animal Sounds",
    "desc": "Wolf/dog howl",
    "useCase": "Dark, atmospheric"
  },
  {
    "tag": "[Silence]",
    "name": "Silence",
    "category": "sound_effects",
    "subCategory": "Musical Effects",
    "desc": "Complete quiet",
    "useCase": "Dramatic pause"
  },
  {
    "tag": "[Censored]",
    "name": "Censored",
    "category": "sound_effects",
    "subCategory": "Musical Effects",
    "desc": "Bleeped out",
    "useCase": "Explicit content"
  },
  {
    "tag": "[Fade]",
    "name": "Fade",
    "category": "sound_effects",
    "subCategory": "Musical Effects",
    "desc": "Volume decrease",
    "useCase": "Endings"
  },
  {
    "tag": "[Stop]",
    "name": "Stop",
    "category": "sound_effects",
    "subCategory": "Musical Effects",
    "desc": "Abrupt ending",
    "useCase": "Dramatic effect"
  }
];

// Rückwärtskompatibler Export
export const SUNO_TAGS = SUNO_ALL_TAGS;
export const SUNO_TAG_CATEGORIES = SUNO_MAIN_CATEGORIES;

/**
 * Beliebte vordefinierte Song-Strukturen als Startpunkt
 */
export const SONG_STRUCTURE_PRESETS = [
  {
    id: 'pop_standard',
    label: 'Pop & Radio Standard',
    desc: 'Klassischer Hit-Aufbau mit hohem Wiedererkennungswert',
    badge: 'Hits & Radio',
    tags: ['[Intro]', '[Verse 1]', '[Pre-Chorus]', '[Chorus]', '[Verse 2]', '[Pre-Chorus]', '[Chorus]', '[Bridge]', '[Chorus | Anthemic]', '[Outro | Fade Out]']
  },
  {
    id: 'edm_club',
    label: 'EDM & Festival Anthem',
    desc: 'Fokus auf mitreißende Build-Ups und explosive Drops',
    badge: 'Club & Dance',
    tags: ['[Intro]', '[Buildup]', '[Drop]', '[Verse]', '[Buildup]', '[Drop]', '[Break]', '[Outro]']
  },
  {
    id: 'hiphop_trap',
    label: 'Hip-Hop & Trap Story',
    desc: 'Fokus auf Flow, Hook-Wiederholungen und 808-Bässe',
    badge: 'Rap & Urban',
    tags: ['[Intro]', '[Hook]', '[Verse 1]', '[Hook]', '[Verse 2]', '[Bridge]', '[Hook]', '[Outro]']
  },
  {
    id: 'rock_metal',
    label: 'Rock & Metal Dynamic',
    desc: 'Druckvolle Riffs, Solo-Sektion und mächtiger Chorus',
    badge: 'Rock & Metal',
    tags: ['[Intro]', '[Verse 1]', '[Pre-Chorus]', '[Chorus]', '[Verse 2]', '[Chorus]', '[Solo]', '[Bridge]', '[Chorus]', '[Outro]']
  },
  {
    id: 'acoustic_ballad',
    label: 'Indie Acoustic & Ballade',
    desc: 'Gefühlvoll, intim, organische Instrumente & feine Harmonien',
    badge: 'Intim & Emotional',
    tags: ['[Intro]', '[Verse 1]', '[Chorus]', '[Verse 2]', '[Chorus]', '[Bridge]', '[Chorus]', '[Fade Out]']
  },
  {
    id: 'viral_short',
    label: 'Viral Short / TikTok Track',
    desc: 'Kompakte Songlänge mit direktem Einstieg in die Hook',
    badge: 'Short & Punchy',
    tags: ['[Hook]', '[Verse]', '[Hook]', '[Outro]']
  }
];

/**
 * Schnelle Vorschläge für Genres (kann der User frei überschreiben)
 */
export const GENRE_SUGGESTIONS = [
  'Synthwave / 80s Retro',
  'Modern Pop / Electro Pop',
  'Cyberpunk & Dystopian Industrial',
  'Hip Hop / Melodic Trap',
  'Alternative Rock / Grunge',
  'Modern Metal / Metalcore',
  'Indie Folk & Singer-Songwriter',
  'Lo-Fi Chillhop & Bedroom Pop',
  'Contemporary R&B / Neo-Soul',
  'Cinematic Epic / Film Score',
  'Deep House / EDM Club',
  'Country & Americana',
  'Bossa Nova / Smooth Jazz',
  'Afrobeat & Latin Dance'
];

/**
 * Schnelle Vorschläge für Stimmungen (Moods)
 */
export const MOOD_SUGGESTIONS = [
  'Melancholisch & Sehnsuchtsvoll',
  'Euphorisch, Mitreißend & Energetisch',
  'Düster, Geheimnisvoll & Bedrohlich',
  'Episch, Heroisch & Monumental',
  'Chillig, Entspannt & Träumerisch',
  'Wütend, Aggressiv & Rebellisch',
  'Romantisch, Zärtlich & Verletzlich',
  'Nostalgisch, Warm & Retrospektiv',
  'Sarkastisch, Playful & Humorvoll',
  'Mystisch, Spirituell & Schwebend'
];

/**
 * Schnelle Vorschläge für Sprachen
 */
export const LANGUAGE_SUGGESTIONS = [
  'Deutsch',
  'Englisch',
  'Denglisch (Mix aus Deutsch & Englisch)',
  'Spanisch',
  'Französisch',
  'Italienisch',
  'Japanisch (J-Pop / Anime)',
  'Koreanisch (K-Pop)',
  'Portugiesisch',
  'Dialekt / Mundart (z. B. Kölsch, Bairisch, Schweizerdeutsch)'
];

/**
 * Schnelle Inspiration-Vorlagen (Presets)
 */
export const LYRIC_TEMPLATES = [
  {
    id: 'cyberpunk_neon',
    title: 'Neon Shadows in Neo-Tokyo',
    prompt: 'Ein melancholischer Song über einen einsamen Hacker, der im strömenden Regen durch neonbeleuchtete Straßenschluchten wandert und nach verlorener Menschlichkeit sucht.',
    genre: 'Cyberpunk & Dystopian Industrial',
    mood: 'Düster, Geheimnisvoll & Bedrohlich',
    structure: '[Intro] -> [Verse 1] -> [Pre-Chorus] -> [Chorus] -> [Verse 2] -> [Solo] -> [Chorus] -> [Outro]',
    language: 'Deutsch'
  },
  {
    id: '80s_midnight_drive',
    title: 'Midnight Highway Cruise',
    prompt: 'Treibender 80er-Jahre Retro-Song über eine nächtliche Autofahrt am Ozean mit offenem Verdeck, verglühenden Lichtern und dem Gefühl endloser Freiheit.',
    genre: 'Synthwave / 80s Retro',
    mood: 'Nostalgisch, Warm & Retrospektiv',
    structure: '[Intro] -> [Verse 1] -> [Chorus] -> [Verse 2] -> [Solo] -> [Bridge] -> [Chorus] -> [Fade Out]',
    language: 'Deutsch'
  },
  {
    id: 'acoustic_coffee_rain',
    title: 'Regen am Küchenfenster',
    prompt: 'Ein warmer, akustischer Indie-Folk-Song über einen verregneten Sonntagmorgen, dampfenden Kaffee und Erinnerungen an ein altes Sommerversprechen.',
    genre: 'Indie Folk & Singer-Songwriter',
    mood: 'Melancholisch & Sehnsuchtsvoll',
    structure: '[Intro] -> [Verse 1] -> [Chorus] -> [Verse 2] -> [Bridge] -> [Chorus] -> [Fade Out]',
    language: 'Deutsch'
  },
  {
    id: 'edm_starlight_drop',
    title: 'Lost in the Starlight',
    prompt: 'Hochenergetischer Dancefloor-Banger über das Loslassen im Club, wenn der Beat droppt und man mit Tausenden Menschen im Takt der Lichter eins wird.',
    genre: 'Modern Pop / Electro Pop',
    mood: 'Euphorisch, Mitreißend & Energetisch',
    structure: '[Intro] -> [Buildup] -> [Drop] -> [Verse] -> [Buildup] -> [Drop] -> [Break] -> [Outro]',
    language: 'Englisch'
  },
  {
    id: 'rock_burn_the_bridge',
    title: 'Kein Weg zurück',
    prompt: 'Kraftvoller Modern-Rock-Song über das Verbrennen alter Brücken, den Ausbruch aus toxischen Fesseln und den Mut, den eigenen Pfad ohne Reue zu gehen.',
    genre: 'Alternative Rock / Grunge',
    mood: 'Wütend, Aggressiv & Rebellisch',
    structure: '[Intro] -> [Verse 1] -> [Pre-Chorus] -> [Chorus] -> [Verse 2] -> [Solo] -> [Bridge] -> [Chorus] -> [Outro]',
    language: 'Deutsch'
  }
];
