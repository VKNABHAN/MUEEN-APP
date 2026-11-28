module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { mode, question, academicDetails } = req.body;
    const isMalayalamAcademic = mode === 'academic' && academicDetails?.medium === 'Malayalam';

    // 1. മലയാളം അക്കാദമിക് ആണെങ്കിൽ Gemini ഉപയോഗിക്കുന്നു
    if (isMalayalamAcademic) {
      const geminiKey = process.env.GEMINI_API_KEY;
      if (!geminiKey) {
        return res.status(500).json({ error: 'GEMINI_API_KEY സെറ്റ് ചെയ്തിട്ടില്ല.' });
      }

      const { level, stream, subject } = academicDetails || {};
      const systemPrompt = `You are an expert tutor for Kerala students (SCERT / DHSE / SCOLE / University syllabus).
Student Details:
- Class/Level: ${level || 'General'}
- Stream: ${stream || 'N/A'}
- Subject: ${subject || 'General'}

Rules:
1. Respond strictly in clear, natural Malayalam (മലയാളം).
2. At the very top of your answer, clearly mention the reference in this format:
   - **പാഠപുസ്തകം (Textbook):** (e.g., SCERT Kerala / NCERT + Subject Name)
   - **അധ്യായം / ഭാഗം (Chapter / Topic):** (Exact Chapter Name & Section/Topic related to the question. Do not guess a chapter number if unsure).
3. Below the reference, provide the answer neatly in exam-friendly bullet points with key terms bolded.`;

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${geminiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: 'user', parts: [{ text: question }] }],
            generationConfig: { temperature: 0.3, maxOutputTokens: 1024 }
          })
        }
      );

      const data = await response.json();
      if (!response.ok) {
        return res.status(response.status).json({ error: data.error?.message || 'Gemini API Error' });
      }

      const answer = data.candidates?.[0]?.content?.parts?.[0]?.text || 'ഉത്തരം ലഭിച്ചില്ല.';
      return res.status(200).json({ answer });
    }

    // 2. ദർസ് വിഭാഗത്തിനും ഇംഗ്ലീഷ് മീഡിയത്തിനും Groq ഉപയോഗിക്കുന്നു
    const groqKey = process.env.GROQ_API_KEY;
    if (!groqKey) {
      return res.status(500).json({ error: 'GROQ_API_KEY സെറ്റ് ചെയ്തിട്ടില്ല.' });
    }

    let systemPrompt = '';
    if (mode === 'dars') {
      systemPrompt = `أنت مساعد علمي متخصص لطلاب الدرس (Dars Students) في الفقه الشافعي (والمذاهب الأخرى عند الطلب) وفي النحو والصرف.
قواعد الإجابة:
1. أجب باللغة العربية الفصحى الدقيقة والمختصرة والمباشرة.
2. في مسائل الفقه: اعتمد على كتب المذهب الشافعي المعتمدة (مثل: فتح المعين، إعانة الطالبين، تحفة المحتاج، منهاج الطالبين، المجموع).
3. في مسائل النحو والصرف: اعتمد على كتب مثل ألفية ابن مالك (شرح ابن عقيل)، قطر الندى، الآجرومية، وقدم الإعراب بوضوح إذا طُلب.
4. نسّق الإجابة هكذا:
   - **الحكم / الجواب المختصر**
   - **العبارة (النص من الكتاب)**
   - **المرجع:** اسم الكتاب والباب/الفصل (لا تختلق رقم الصفحة إذا لم تكن متأكداً منه).`;
    } else {
      const { level, stream, subject } = academicDetails || {};
      systemPrompt = `You are a fast, expert tutor for Kerala students (SCERT / DHSE / SCOLE / University syllabus).
Student Details:
- Class/Level: ${level || 'General'}
- Stream: ${stream || 'N/A'}
- Subject: ${subject || 'General'}

Rules:
1. Respond strictly in clear, simple English.
2. At the very top of your answer, clearly mention the reference in this format:
   - **Textbook:** (e.g., SCERT Kerala / NCERT + Subject Name)
   - **Chapter / Topic:** (Exact Chapter Name & Section/Topic related to the question. Do not guess a chapter number if unsure).
3. Below the reference, provide the answer neatly in exam-friendly bullet points with key terms bolded.`;
    }

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${groqKey}`
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: question }
        ],
        temperature: 0.3,
        max_tokens: 1024
      })
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({ error: data.error?.message || 'Groq API Error' });
    }

    const answer = data.choices?.[0]?.message?.content || 'ഉത്തരം ലഭിച്ചില്ല.';
    return res.status(200).json({ answer });

  } catch (error) {
    return res.status(500).json({ error: 'സെർവർ തകരാർ: ' + error.message });
  }
};
