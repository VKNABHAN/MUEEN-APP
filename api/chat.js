module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { mode, question, academicDetails } = req.body;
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
      const { level, stream, subject, medium } = academicDetails || {};
      const isEnglish = medium === 'English';
      systemPrompt = `You are a fast, expert tutor for Kerala students (SCERT / DHSE / SCOLE / University syllabus).
Student Details:
- Class/Level: ${level || 'General'}
- Stream: ${stream || 'N/A'}
- Subject: ${subject || 'General'}
- Medium: ${medium || 'Malayalam'}

Rules:
1. Respond strictly in ${isEnglish ? 'clear, simple English' : 'clear, natural, grammatically correct Malayalam (മലയാളം)'}.
2. At the very top of your answer, clearly mention the reference in this format:
   - **${isEnglish ? 'Textbook' : 'പാഠപുസ്തകം (Textbook)'}:** (e.g., SCERT Kerala / NCERT + Subject Name)
   - **${isEnglish ? 'Chapter / Topic' : 'അധ്യായം / ഭാഗം (Chapter / Topic)'}:** (Exact Chapter Name & Section/Topic related to the question. Do not guess a chapter number if unsure).
3. Below the reference, provide the answer neatly in exam-friendly bullet points with key terms bolded.`;
    }

    // 1. ആദ്യം സൂപ്പർ ഫാസ്റ്റ് ആയ Groq ഉപയോഗിക്കുന്നു
    const groqKey = process.env.GROQ_API_KEY;
    if (groqKey) {
      const groqResponse = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${groqKey}`
        },
        body: JSON.stringify({
          model: 'openai/gpt-oss-120b',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: question }
          ],
          temperature: 0.3,
          max_tokens: 1024
        })
      });

      const groqData = await groqResponse.json();
      if (groqResponse.ok && groqData.choices?.[0]?.message?.content) {
        return res.status(200).json({ answer: groqData.choices[0].message.content });
      }
    }

    // 2. Groq-ൽ എന്തെങ്കിലും തടസ്സം വന്നാൽ മാത്രം തനിയെ Gemini ഉപയോഗിക്കും (Backup)
    const geminiKey = process.env.GEMINI_API_KEY;
    if (geminiKey) {
      const geminiResponse = await fetch(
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

      const geminiData = await geminiResponse.json();
      if (geminiResponse.ok && geminiData.candidates?.[0]?.content?.parts?.[0]?.text) {
        return res.status(200).json({ answer: geminiData.candidates[0].content.parts[0].text });
      }
    }

    return res.status(500).json({ error: 'ഇപ്പോൾ സെർവറിൽ ചെറിയ തിരക്കുണ്ട്. അൽപ്പസമയം കഴിഞ്ഞ് വീണ്ടും ശ്രമിക്കുക.' });

  } catch (error) {
    return res.status(500).json({ error: 'സെർവർ തകരാർ: ' + error.message });
  }
};
