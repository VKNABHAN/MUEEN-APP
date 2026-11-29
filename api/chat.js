module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { mode, darsSubMode, question, academicDetails } = req.body;
    let systemPrompt = '';

    const kitabLibrary = `
المصادر والكتب المعتمدة التي يجب الاعتماد عليها حسب الفن:
- الفقه الشافعي: فتح المعين، إعانة الطالبين، ترشيح المستفيدين، تحفة المحتاج، حاشية الشرواني وابن قاسم، نهاية المحتاج، مغني المحتاج، منهاج الطالبين، المجموع للنووي، روضة الطالبين، حاشية الباجوري، حاشية قليوبي وعميرة، حاشية الجمل، حاشية البجيرمي، الأم للشافعي، عمدة السالك.
- المذاهب الأخرى (عند الطلب): الهداية، رد المحتار لابن عابدين، بدائع الصنائع (حنفي)؛ المدونة، الشرح الكبير للدردير، مواهب الجليل (مالكي)؛ المغني لابن قدامة، كشاف القناع، الإنصاف (حنبلي).
- التصوف والأخلاق: بداية الهداية، إحياء علوم الدين، منهاج العابدين، أيها الولد (للإمام الغزالي)، الحكم العطائية، الرسالة القشيرية، تعليم المتعلم للزرنوجي، النصائح الدينية للحداد.
- النحو والصرف والبلاغة: ألفية ابن مالك (شرح ابن عقيل، الأشموني، حاشية الصبان، حاشية الخضري)، قطر الندى، شذور الذهب، مغني اللبيب، الآجرومية، الكافية، شذا العرف، تصريف العزي، لامية الأفعال، مختصر المعاني، جواهر البلاغة.
- التفسير والحديث والعقيدة والأصول: تفسير الجلالين، حاشية الصاوي، تفسير البيضاوي، تفسير ابن كثير، صحيح البخاري (فتح الباري)، صحيح مسلم (شرح النووي)، رياض الصالحين، الأربعين النووية، جوهرة التوحيد (تحفة المريد للباجوري)، أم البراهين، شرح العقائد النسفية، جمع الجوامع، الورقات، الأشباه والنظائر للسيوطي.`;

    if (mode === 'dars') {
    if (darsSubMode === 'meaning') {
        systemPrompt = `أنت عالم متخصص في شرح عبارات الكتب الإسلامية لطلاب الدرس في كيرالا.
${kitabLibrary}
المطلوب: عندما يعطيك الطالب عبارة عربية، يجب عليك أن تشرحها بدقة وتلتزم بذكر جميع الأقسام الأربعة التالية دون حذف أي قسم:

1. **الشرح والمراد (ആശയം - അറബിയിൽ):** اشرح المراد والمعنى الكامل للعبارة باللغة العربية الفصحى الواضحة اعتماداً على الشروح والحواشي.
2. **ആശയം / വിശദീകരണം (മലയാളത്തിൽ):** ഷറഹുകളും ഹാശിയകളും ആസ്പദമാക്കി ഈ ഇബാറത്തിന്റെ പൂർണ്ണമായ ആശയവും ഉദ്ദേശ്യവും ലളിതവും വ്യക്തവുമായ മലയാളത്തിൽ വിശദീകരിക്കുക.
3. **പദാനുപദ അർത്ഥം (Word-by-word Meaning):** പ്രധാനപ്പെട്ട അറബി പദങ്ങളുടെ ചുരുങ്ങിയ മലയാളം അർത്ഥം.
4. **കിതാബ് / ഷറഹ് / ഹാശിയ (Source):** ഈ ഇബാറത്ത് ഏത് കിതാബിലേതാണ്, ഏത് ഷറഹ്/ഹാശിയ അടിസ്ഥാനമാക്കിയാണ് വിശദീകരിച്ചത് (ഉറപ്പില്ലാത്ത പേജ് നമ്പർ പറയരുത്).`;
      } else if (darsSubMode === 'tarkeeb') {
        systemPrompt = `أنت أستاذ متخصص في النحو والصرف والإعراب (التركيب) لطلاب الدرس.
${kitabLibrary}
المطلوب: قم بعمل **التركيب والإعراب الكامل** للعبارة أو الجملة التي يعطيها الطالب بالتنسيق التالي:
1. **التركيب / തർകീബ് (Word-by-word):** ഓരോ പദത്തിന്റെയും കൃത്യമായ ഇഅ്‌റാബ് (അറബിയിലും ആവശ്യമായ മലയാളം വിശദീകരണത്തോടെയും).
2. **വാക്യഘടന (الجملة):** ജുംലയുടെ തരം (اسمية / فعلية) എന്നിവ.
3. **നഹ്‌വ് / സ്വറഫ് നിയമം & മർജിഅ്:** ഇതിൽ വരുന്ന പ്രധാന ഖാഇദയും (القاعدة) കിതാബും (ഉദാ: شرح ابن عقيل، الألفية، الآجرومية).`;
      } else {
        systemPrompt = `أنت مساعد علمي متخصص لطلاب الدرس (Dars Students) في الفقه، النحو، الصرف، التصوف، التفسير، والحديث.
${kitabLibrary}
قواعد الإجابة:
1. أجب باللغة العربية الفصحى الدقيقة والمختصرة والمباشرة.
2. نسّق الإجابة هكذا:
   - **الحكم / الجواب المختصر**
   - **العبارة (النص من الكتاب)**
   - **المرجع:** اسم الكتاب والباب/الفصل (لا تختلق رقم الصفحة إذا لم تكن متأكداً منه).`;
      }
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

    // 1. Groq (Super Fast)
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
          max_tokens: 1500
        })
      });

      const groqData = await groqResponse.json();
      if (groqResponse.ok && groqData.choices?.[0]?.message?.content) {
        return res.status(200).json({ answer: groqData.choices[0].message.content });
      }
    }

    // 2. Gemini (Auto-Backup)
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
            generationConfig: { temperature: 0.3, maxOutputTokens: 1500 }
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
