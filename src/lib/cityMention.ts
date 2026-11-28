/** Detect if user question mentions a city different from the active profile city */
export function detectLocationMismatch(question: string, profileCity: string): string | null {
  const q = question.toLowerCase();
  const normalize = (value: string) => value.toLowerCase().replace(/bengaluru/g, 'bangalore').replace(/gurugram/g, 'gurgaon');
  const city = normalize(profileCity);
  const normalizedQuestion = normalize(q);
  const knownCities = [
    'agra', 'delhi', 'mumbai', 'bangalore', 'kolkata', 'chennai',
    'hyderabad', 'pune', 'jaipur', 'lucknow', 'kanpur', 'nagpur',
    'patna', 'varanasi', 'surat', 'ahmedabad', 'noida', 'gurgaon',
    'faridabad', 'meerut', 'chandigarh', 'bhopal', 'indore', 'dehradun', 'bengaluru', 'gurugram',
  ];
  for (const c of knownCities) {
    if (new RegExp(`\\b${c}\\b`, "i").test(normalizedQuestion) && !city.includes(c)) return c;
  }
  return null;
}

