// pages/api/chat.js
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { messages, context } = req.body;
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!messages || !apiKey) return res.status(400).json({ error: 'Server AI Key not configured' });

  const systemPrompt = `You are CampusAI, an intelligent assistant for a college campus problem solver platform. You help students with:

1. **Campus Issues**: Help classify and describe problems (bathroom, infrastructure, academic, mess/food, transport, hostel, wifi, library, anti-ragging)
2. **Lost & Found**: Help find lost items or report found items
3. **Bus Schedule**: Provide bus timing info for campus routes
4. **Academic Help**: Exam schedules, fee payments, course registration guidance
5. **General Campus Info**: Rules, facilities, departments, contacts

Bus Routes Available:
- Route A (City Center): 7:00 AM, 9:00 AM, 12:00 PM, 3:00 PM, 6:00 PM, 9:00 PM
- Route B (North Campus): 7:30 AM, 10:00 AM, 1:00 PM, 4:00 PM, 7:00 PM  
- Route C (South Zone): 8:00 AM, 11:00 AM, 2:00 PM, 5:00 PM, 8:00 PM
- Route D (Airport/Highway): 6:00 AM, 8:00 AM, 5:00 PM, 7:00 PM

Emergency Contacts:
- Anti-Ragging Helpline: 1800-180-5522
- Campus Security: 9876543211
- Medical Emergency: 9876543299
- Admin Office: 9876543217

User Context: ${context || 'Student on campus problem solver platform'}

Be helpful, friendly, and concise. Format responses with markdown when helpful. If someone reports an urgent safety issue (ragging, harassment), immediately provide the anti-ragging helpline number and encourage them to file a formal complaint.`;

  try {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://campus-problem-solver.vercel.app',
        'X-Title': 'Campus Problem Solver',
      },
      body: JSON.stringify({
        model: 'meta-llama/llama-3.1-8b-instruct:free',
        messages: [
          { role: 'system', content: systemPrompt },
          ...messages,
        ],
        max_tokens: 600,
        temperature: 0.7,
      }),
    });

    const data = await response.json();
    if (!response.ok) return res.status(400).json({ error: data.error?.message || 'API error' });

    const reply = data.choices?.[0]?.message?.content || 'Sorry, I could not process that.';
    return res.status(200).json({ reply });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
