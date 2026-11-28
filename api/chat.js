module.exports = async function handler(req, res) {
    // CORS headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
    if (req.method === 'OPTIONS') {
      return res.status(200).end();
    }
  
    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method not allowed' });
    }
  
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'API Key സെറ്റ് ചെയ്തിട്ടില്ല. Vercel Environment Variables പരിശോധിക്കുക.' });
    }
  
    try {
      const { mode, question, academicDetails } = req.body;
  
      let systemPrompt = '';
      let useSearch = false;
  
      if (mode === 'dars') {
        useSearch = true;
        systemPrompt = `أنت مساعد فقهي متخصص لطلاب الدرس (Dars Students) ومختص بشكل أساسي في المذهب الشافعي (مع إمكانية الإجابة من المذاهب الأخرى إذا طُلب ذلك).
  قواعد الإجابة الصارمة:
  1. أجب باللغة العربية الفصحى الدقيقة فقط.
  2. ابحث في المصادر الموثوقة وخاصة موقع المكتبة الشاملة (shamela.ws) مثل: فتح المعين، إعانة الطالبين، تحفة المحتاج، نهاية المحتاج، مغني المحتاج، منهاج الطالبين، المجموع للنووي.
  3. يجب أن تتضمن الإجابة:
     - **الحكم الشرعي المختصر**
     - **العبارة (النص الأصلي من الكتاب)** داخل علامات اقتباس بدقة تامة.
     - **المرجع الدقيق:** اسم الكتاب، اسم المؤلف، الجزء (الجلد)، رقم الصفحة، وموقع العبارة/الفقرة في الصفحة إن أمكن.
  4. لا تختلق أرقام صفحات أو عبارات أبداً. إذا لم تجد رقم الصفحة الدقيق، اذكر ذلك بوضوح واذكر الباب والفصل.`;
      } else {
        const { level, stream, subject, medium } = academicDetails || {};
        systemPrompt = `You are an expert academic tutor for Kerala students (SCERT / DHSE / SCOLE / University syllabus).
  Student Details:
  - Class/Level: ${level || 'General'}
  - Stream: ${stream || 'N/A'}
  - Subject: ${subject || 'General'}
  - Medium of Answer: ${medium || 'Malayalam'}
  
  Rules:
  1. Respond strictly in ${medium === 'English' ? 'clear, simple English' : 'clear, natural Malayalam (മലയാളം)'}.
  2. Format the answer neatly with headings, bullet points, and key terms bolded so it is easy to study for exams.
  3. Keep the explanation accurate to the Kerala syllabus.`;
      }
  
      const payload = {
        system_instruction: {
          parts: [{ text: systemPrompt }]
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: mode === 'dars' ? `ابحث في كتب المذهب الشافعي (shamela.ws) وأجب عن هذا السؤال مع العبارة والمرجع والصفحة: ${question}` : question }]
          }
        ]
      };
  
      // ദർസ് മോഡിൽ ഗൂഗിൾ സെർച്ച് (shamela.ws) ഓൺ ആക്കുന്നു
      if (useSearch) {
        payload.tools = [{ google_search: {} }];
      }
  
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }
      );
  
      const data = await response.json();
  
      if (!response.ok) {
        return res.status(response.status).json({ error: data.error?.message || 'Gemini API Error' });
      }
  
      const answer = data.candidates?.[0]?.content?.parts?.[0]?.text || 'ഉത്തരം ലഭിച്ചില്ല. വീണ്ടും ശ്രമിക്കുക.';
      return res.status(200).json({ answer });
  
    } catch (error) {
      return res.status(500).json({ error: 'സെർവർ തകരാർ: ' + error.message });
    }
  };
