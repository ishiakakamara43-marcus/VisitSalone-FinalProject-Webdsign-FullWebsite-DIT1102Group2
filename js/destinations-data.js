/* Visit Salone — destination data (single source of truth).
   Used by destinations.html (cards, search, filters) and
   destination-details.html (dynamic detail view).
   PHOTOS: save images as images/destinations/<id>.jpg (main) and
   <id>-2.jpg, <id>-3.jpg, <id>-4.jpg (gallery). Until a photo exists the
   page shows a branded placeholder with the destination name. */
window.VS_CATEGORIES = ['Beaches', 'Wildlife', 'Historical', 'Nature', 'Culture', 'Adventure'];

window.VS_DESTINATIONS = [
  {
    id: 'freetown', name: 'Freetown',
    gallery: [
      { src: '../about/about-story.jpeg', alt: 'A large tree in central Freetown' },
      { src: '../gallery/lumley-beach-freetown.jpeg', alt: 'Lumley Beach, Freetown' },
      { src: '../gallery/freetown-peninsula-hills.jpeg', alt: 'Hills of the Freetown Peninsula' }
    ], region: 'Western Area',
    categories: ['Culture', 'Historical', 'Beaches'],
    short: 'Sierra Leone\u2019s capital: Atlantic beaches, lively markets, music, museums and the usual starting point for any trip.',
    intro: 'Freetown is where most journeys begin: a busy coastal capital set between green hills and the Atlantic Ocean.',
    description: [
      'The city combines coastline, markets, music and history. Visitors can spend a morning at the museums and historic sites, an afternoon in the markets, and the evening watching the sun set over the sea.',
      'Just outside the city centre, the Freetown Peninsula has beaches and viewpoints, and it is also the gateway to Tacugama, Bureh Beach and the Banana Islands.'
    ],
    attractions: ['Lumley Beach and the city coastline', 'Local markets and street food', 'Museums and historic landmarks', 'Viewpoints over the harbour and hills'],
    activities: ['City walking tours with a local guide', 'Beach days and sunset walks', 'Shopping for crafts and fabrics', 'Live music and local food'],
    travel: {
      location: 'Western Area, on the Atlantic coast of the Freetown Peninsula.',
      getting: 'Most international visitors arrive through Freetown\u2019s airport and continue to the city by road or ferry. Visit Salone can help arrange transfers.',
      best: 'The dry season (roughly November to April) is generally the easiest time to travel. Please confirm conditions before you book.',
      tips: 'Carry some cash, keep valuables out of sight and ask a local guide before visiting busy markets.'
    }
  },
  {
    id: 'turtle-islands', name: 'Turtle Islands',
    gallery: [
      { src: 'turtle-islands.jpg', pos: '50% 22%', zoom: 2, alt: 'Turtle Islands: close-up of the island' },
      { src: 'turtle-islands.jpg', pos: '70% 55%', zoom: 1.9, alt: 'Turtle Islands: close-up of the turtle' },
      { src: 'turtle-islands.jpg', pos: '35% 72%', zoom: 1.8, alt: 'Turtle Islands: close-up of the water' }
    ], region: 'Southern Province',
    categories: ['Wildlife', 'Beaches', 'Nature'],
    short: 'A group of quiet islands off the southern coast, known for sea turtles, marine life and community conservation.',
    intro: 'The Turtle Islands are a remote island group where conservation and village life sit side by side.',
    description: [
      'The islands are known for marine life and sea turtles, supported by community-led conservation efforts. Visits are slow-paced, with quiet beaches, small fishing communities and very little development.',
      'Travel is by boat, so trips need planning. It suits visitors who want a genuine escape rather than a busy resort.'
    ],
    attractions: ['Quiet beaches and clear coastal water', 'Sea turtle conservation areas', 'Fishing communities', 'Birdlife and marine life'],
    activities: ['Boat trips between the islands', 'Turtle and wildlife awareness visits', 'Swimming and beach walks', 'Meeting local communities'],
    travel: {
      location: 'Off the southern coast of Sierra Leone, in the Southern Province.',
      getting: 'Reached by boat from the mainland. Routes and timings depend on weather and tides, so arrange transport in advance.',
      best: 'Calm sea conditions in the dry season (roughly November to April) are generally better for boat travel. Please confirm before booking.',
      tips: 'Facilities are basic. Bring sun protection, drinking water and cash, and respect conservation rules.'
    }
  },
  {
    id: 'bonthe', name: 'Bonthe',
    gallery: [
      { src: 'bonthe.jpg', pos: '28% 35%', zoom: 1.8, alt: 'Bonthe: close-up of the old house' },
      { src: 'bonthe.jpg', pos: '60% 72%', zoom: 2, alt: 'Bonthe: close-up of the street' },
      { src: 'bonthe.jpg', pos: '75% 45%', zoom: 2, alt: 'Bonthe: close-up of the waterfront buildings' }
    ], region: 'Southern Province',
    categories: ['Historical', 'Culture'],
    short: 'A historic town on Sherbro Island with colonial-era buildings, a slow pace and a strong sense of local heritage.',
    intro: 'Bonthe is a waterfront town on Sherbro Island, known for its calm atmosphere and historic streets.',
    description: [
      'The old town has colonial-era buildings and a long trading history. There are no big crowds here: the pleasure is in walking the streets, watching the waterfront and talking to local people.',
      'Bonthe works well as a stop on a longer southern itinerary together with the Turtle Islands.'
    ],
    attractions: ['The old town and its historic buildings', 'Waterfront views', 'Local heritage and trading history', 'Nearby beaches on Sherbro Island'],
    activities: ['Walking the old town', 'Learning about the area\u2019s history', 'Boat trips on the surrounding waters', 'Relaxing by the water'],
    travel: {
      location: 'Sherbro Island, Southern Province.',
      getting: 'Reached by boat across the water from the mainland. Please confirm current routes before travelling.',
      best: 'The dry season (roughly November to April) is generally more comfortable for travel and boat crossings.',
      tips: 'Accommodation is limited, so book ahead. Bring cash, as card facilities may not be available.'
    }
  },
  {
    id: 'kamberi-hills', name: 'Kamberi Hills',
    gallery: [
      { src: 'kamberi-hills.jpg', pos: '50% 22%', zoom: 1.7, alt: 'Kamberi Hills: close-up of clouds over the hills' },
      { src: 'kamberi-hills.jpg', pos: '20% 80%', zoom: 1.8, alt: 'Kamberi Hills: close-up of trees below' },
      { src: 'kamberi-hills.jpg', pos: '75% 55%', zoom: 1.8, alt: 'Kamberi Hills: close-up of the slopes' }
    ], region: 'Eastern Province',
    categories: ['Nature', 'Adventure', 'Wildlife'],
    short: 'Forested hills in the east, good for hiking, birdwatching and quiet scenery away from the coast.',
    intro: 'The Kamberi Hills (often spelled Kambui) are forested uplands near Kenema, offering a very different side of Sierra Leone.',
    description: [
      'Rolling hills and forest make this area a good choice for walking, birdwatching and photography. It is a place for visitors who enjoy nature at a gentle, unhurried pace.',
      'Guides help you find the best trails and viewpoints, and explain the plants and wildlife you meet on the way.'
    ],
    attractions: ['Forest trails', 'Scenic viewpoints', 'Birdwatching', 'Early-morning and late-afternoon light for photography'],
    activities: ['Guided hikes', 'Birdwatching', 'Photography', 'Visiting nearby communities'],
    travel: {
      location: 'Near Kenema, Eastern Province.',
      getting: 'Reached by road from Freetown and other major towns. Visit Salone can help arrange transport and a local guide.',
      best: 'Trails are generally easier in the dry season (roughly November to April). Please confirm conditions before you go.',
      tips: 'Wear sturdy footwear, carry water and go with a local guide.'
    }
  },
  {
    id: 'tacugama', photo: 'tacugama-chimpanzee-sanctuary', name: 'Tacugama Chimpanzee Sanctuary',
    gallery: [
      { src: 'tacugama-chimpanzee-sanctuary.jpg', pos: '68% 35%', zoom: 1.8, alt: 'Tacugama: close-up of a chimpanzee' },
      { src: 'tacugama-chimpanzee-sanctuary.jpg', pos: '8% 48%', zoom: 2, alt: 'Tacugama: close-up of another chimpanzee' },
      { src: 'tacugama-chimpanzee-sanctuary.jpg', pos: '60% 40%', zoom: 1.3, alt: 'Tacugama: close-up of a chimpanzee on the climbing frame' }
    ], region: 'Western Area',
    categories: ['Wildlife', 'Nature'],
    short: 'A sanctuary near Freetown caring for rescued chimpanzees in a forest setting, with guided visits.',
    intro: 'Tacugama is a chimpanzee sanctuary in the hills above Freetown, set within protected forest.',
    description: [
      'The sanctuary cares for rescued chimpanzees and lets visitors see them in forest surroundings while learning about conservation work.',
      'Because it is close to the capital, it is one of the easiest wildlife experiences to fit into a short stay.'
    ],
    attractions: ['Chimpanzee viewing', 'Forest setting close to the capital', 'Conservation information and guided visits'],
    activities: ['Guided sanctuary visits', 'Learning about conservation', 'Forest walks and photography'],
    travel: {
      location: 'Western Area Peninsula, a short journey from central Freetown.',
      getting: 'Reached by road from Freetown. Visit Salone can help arrange transport.',
      best: 'Visits are possible in any season, but roads can be slippery in the rainy season. Please check opening arrangements before you travel.',
      tips: 'Visits are usually guided and may need booking in advance. Follow the sanctuary\u2019s rules and keep a respectful distance from the animals.'
    }
  },
  {
    id: 'tiwai-island', name: 'Tiwai Island',
    gallery: [{ src: '../gallery/tiwai-island-wildlife.jpg', alt: 'A monkey in the trees' },
      { src: 'tiwai-island.jpg', pos: '35% 38%', zoom: 1.8, alt: 'Tiwai Island: close-up of the palms' },
      { src: 'tiwai-island.jpg', pos: '20% 70%', zoom: 1.8, alt: 'Tiwai Island: close-up of the riverbank' }], region: 'Southern Province',
    categories: ['Wildlife', 'Nature', 'Adventure'],
    short: 'A river island wildlife sanctuary, known for primates, birds and community-managed conservation.',
    intro: 'Tiwai Island is a forested island in the Moa River, managed with the surrounding communities as a wildlife sanctuary.',
    description: [
      'The island is known for its primates and birdlife, and visitors explore on foot with local guides and by canoe on the river.',
      'It is one of the best places in Sierra Leone for visitors who want wildlife in a quiet, rural setting.'
    ],
    attractions: ['Primates and birdlife', 'Forest trails', 'River scenery', 'Community-managed conservation'],
    activities: ['Guided forest walks', 'Canoe trips on the river', 'Birdwatching', 'Camping or basic lodging, where available'],
    travel: {
      location: 'Moa River, Southern Province.',
      getting: 'Reached by road and then a short river crossing. Arrange transport and a guide in advance.',
      best: 'The dry season (roughly November to April) is generally easier for access. Please confirm before you travel.',
      tips: 'Facilities are simple. Bring insect repellent, water and cash.'
    }
  },
  {
    id: 'bureh-beach', name: 'Bureh Beach',
    gallery: [
      { src: 'bureh-beach.jpg', pos: '22% 75%', zoom: 1.9, alt: 'Bureh Beach: close-up of the sandy shore' },
      { src: 'bureh-beach.jpg', pos: '76% 52%', zoom: 2, alt: 'Bureh Beach: close-up of the islet' },
      { src: 'bureh-beach.jpg', pos: '12% 42%', zoom: 1.8, alt: 'Bureh Beach: close-up of the headland' }
    ], region: 'Western Area',
    categories: ['Beaches', 'Adventure'],
    short: 'A relaxed fishing-village beach on the Freetown Peninsula, popular for surfing and sunsets.',
    intro: 'Bureh Beach is a laid-back stretch of coast south of Freetown, centred on a small fishing village.',
    description: [
      'The beach is known for its surf and its calm atmosphere. It is a popular day trip from Freetown and a good place to stay a night or two.',
      'Visitors can learn to surf, walk along the sand or simply enjoy fresh seafood by the water.'
    ],
    attractions: ['Surf breaks and long sandy beach', 'Fishing village life', 'Sunsets over the Atlantic'],
    activities: ['Surfing or surf lessons', 'Beach walks', 'Fresh seafood by the shore', 'Photography'],
    travel: {
      location: 'Western Area Peninsula, south of Freetown.',
      getting: 'Reached by road from Freetown. Visit Salone can help arrange transport.',
      best: 'Swimming and sunbathing are generally best in the dry season (roughly November to April). Please check sea conditions locally.',
      tips: 'Currents can be strong, so swim only where locals advise. Bring sun protection and cash.'
    }
  },
  {
    id: 'banana-islands', name: 'Banana Islands',
    gallery: [
      { src: 'banana-islands.jpg', pos: '55% 48%', zoom: 1.7, alt: 'Banana Islands: close-up of the forest' },
      { src: 'banana-islands.jpg', pos: '35% 75%', zoom: 1.9, alt: 'Banana Islands: close-up of the rocky coast' },
      { src: 'banana-islands.jpg', pos: '45% 32%', zoom: 2, alt: 'Banana Islands: close-up of the distant peak' }
    ], region: 'Western Area',
    categories: ['Beaches', 'Historical', 'Nature'],
    short: 'Small islands off the Freetown Peninsula with quiet beaches, village life and historic ruins.',
    intro: 'The Banana Islands lie just off the Freetown Peninsula and feel a world away from the capital.',
    description: [
      'The islands combine quiet beaches, small villages and historic ruins. They make an easy and relaxing day trip or overnight stay by boat from the mainland.',
      'Local guides can show you the old ruins and tell the history of the islands.'
    ],
    attractions: ['Quiet beaches', 'Historic ruins', 'Village life', 'Sea views back towards the peninsula'],
    activities: ['Boat trip from the mainland', 'Walks to historic sites', 'Swimming and relaxing', 'Meeting local people'],
    travel: {
      location: 'Off the Freetown Peninsula, Western Area.',
      getting: 'Reached by boat from the mainland. Boat times depend on weather, so arrange transport in advance.',
      best: 'The dry season (roughly November to April) generally gives calmer crossings. Please confirm before you book.',
      tips: 'Bring water, sun protection and cash. Facilities are basic.'
    }
  }
];
