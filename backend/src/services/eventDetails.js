const demoDetails = {
  '22222222-2222-4222-8222-222222222201': { fee_type: 'paid', sponsors: ['Spotify Campus', 'Red Bull Music', 'Student Union'] },
  '22222222-2222-4222-8222-222222222202': { fee_type: 'paid', sponsors: ['Blue Tokai Coffee', 'Acoustic Club', 'Campus Radio'] },
  '22222222-2222-4222-8222-222222222203': { fee_type: 'free', sponsors: ['Film Society', 'MUBI Student', 'Quad Chai Bar'] },
  '22222222-2222-4222-8222-222222222204': { fee_type: 'free', sponsors: ['GitHub Education', 'Vercel Campus', 'Dev Guild'] },
  '22222222-2222-4222-8222-222222222205': { fee_type: 'paid', sponsors: ['Zomato Campus', 'Culinary Crew', 'West Gate Stalls'] },
  '22222222-2222-4222-8222-222222222206': { fee_type: 'paid', sponsors: ['Fujifilm Instax', 'Photo Club', 'Design Dept'] },
};

export function withEventDetails(event) {
  const demo = demoDetails[event.id];
  const hash = [...String(event.id || event.title || '')].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  const feeType = event.fee_type ?? demo?.fee_type ?? (hash % 2 ? 'paid' : 'free');
  return {
    ...event,
    fee_type: feeType,
    fee_label: feeType === 'free' ? 'Free entry' : '₹149',
    sponsors: event.sponsors ?? demo?.sponsors ?? [],
  };
}
