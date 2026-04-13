// pages/api/classify.js
export const config = { api: { bodyParser: { sizeLimit: '10mb' } } };

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { text, imageData } = req.body;
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!text || !apiKey) return res.status(400).json({ error: 'Missing text or server AI Key' });

  const categories = [
    'bathroom', 'antiragging', 'mess', 'academic',
    'infrastructure', 'transport', 'hostel', 'wifi', 'library', 'other'
  ];

  const prompt = `You are a campus complaint classification AI. Classify the following student complaint (potentially with an image) into exactly one category and assign a priority level.

Keyword Training Mapping:
- bathroom -> hygiene
- electrical appliances -> electricity department (map to infrastructure)
- bus transport -> Transport (map to transport)
- medicine and health -> doctor (map to other/medical)

Categories:
- bathroom: Bathroom, toilet, hygiene, cleanliness issues
- antiragging: Ragging, bullying, harassment, safety concerns
- mess: Food quality, canteen, cafeteria, dining issues
- academic: Exams, grades, faculty, class, timetable issues
- infrastructure: Building, electricity, water, maintenance, electrical appliances
- transport: Bus, vehicle, transport, driver issues
- hostel: Room, dormitory, hostel warden, accommodation
- wifi: Internet, WiFi, network, connectivity
- library: Books, reading room, library resources
- other: Anything that doesn't fit above (e.g. medicine and health, doctor)

Priority levels: urgent, medium, normal
- urgent: Safety/security threats, ragging, medical emergency, major leaks
- medium: No water/electricity, food poisoning, bus delays, maintenance
- normal: General requests, suggestions, minor complaints

Complaint text: "${text}"

If no text is provided, infer the problem ENTIRELY from the image and generate a descriptive title and 1-2 sentence detailed description.

Respond ONLY with valid JSON in this exact format:
{"category":"<category>","priority":"<priority>","confidence":0.95,"department":"<dept>","generatedTitle":"<3-5 word title>","generatedDescription":"<1-2 sentence description>"}
`;

  try {
    let contentPayload = [];
    if (imageData) {
      // OpenRouter format for vision models
      contentPayload = [
        { type: 'text', text: prompt },
        { type: 'image_url', image_url: { url: imageData } }
      ];
    } else {
      contentPayload = prompt;
    }

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://campus-problem-solver.vercel.app',
        'X-Title': 'Campus Problem Solver',
      },
      body: JSON.stringify({
        model: 'openai/gpt-4o', // best LLM possible with vision support
        messages: [{ role: 'user', content: contentPayload }],
        max_tokens: 300,
        temperature: 0.1,
      }),
    });

    const data = await response.json();
    if (!response.ok) return res.status(400).json({ error: data.error?.message || 'API error' });

    const content = data.choices?.[0]?.message?.content || '{}';
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return res.status(500).json({ error: 'Invalid AI response' });

    const result = JSON.parse(jsonMatch[0]);
    if (!categories.includes(result.category)) result.category = 'other';
    // enforce priorities
    if (!['urgent', 'medium', 'normal'].includes(result.priority)) result.priority = 'normal';

    return res.status(200).json(result);
  } catch (err) {
    console.error('Classification error:', err);
    return res.status(500).json({ error: err.message });
  }
}
