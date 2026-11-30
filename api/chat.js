module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { mode, darsSubMode, darsSubject, question, academicDetails } = req.body;
    let systemPrompt = '';

    const subjectConfigs = {
      fiqh: {
        name: 'الفقه الإسلامي (المذهب الشافعي أساساً والمذاهب الأخرى عند الطلب)',
        books: 'فتح المعين، إعانة الطالبين، ترشيح المستفيدين، تحفة المحتاج، حاشية الشرواني وابن قاسم، نهاية المحتاج، مغني المحتاج، شرح المحلي (كنز الراغبين)، منهاج الطالبين، المجموع للنووي، حاشية الباجوري، حاشية قليوبي وعميرة، حاشية الجمل، حاشية البجيرمي، عمدة السالك (وعند الطلب: الهداية، رد المحتار، المدونة، المغني).'
      },
      nahw: {
        name: 'علم النحو والصرف والإعراب',
        books: 'ألفية ابن مالك، شرح ابن عقيل، شرح الأشموني، حاشية الصبان، حاشية الخضري، قطر الندى، شذور الذهب، مغني اللبيب، الآجرومية، متممة الآجرومية، الكافية، شرح الكفراوي، شذا العرف في فن الصرف، تصريف العزي (شرح التفتازاني)، لامية الأفعال، متن البناء والأساس، المقصود، الزنجاني، ميزان الصرف والأجناس.'
      },
      tasawwuf: {
        name: 'علم التصوف والأخلاق والآداب',
        books: 'بداية الهداية، إحياء علوم الدين، منهاج العابدين، أيها الولد (للإمام الغزالي)، الحكم العطائية (شرح ابن عباد وابن عجيبة)، إرشاد العباد، الأذكار للنووي، الرسالة القشيرية، تعليم المتعلم للزرنوجي، النصائح الدينية للحداد.'
      },
      other: {
        name: 'الحديث والعقيدة والبلاغة والأصول',
        books: 'صحيح البخاري (فتح الباري)، صحيح مسلم (شرح النووي)، مشكاة المصابيح، بلوغ المرام، رياض الصالحين، جوهرة التوحيد (تحفة المريد للباجوري)، أم البراهين، عقيدة العوام، مختصر المعاني، جواهر البلاغة، الورقات، جمع الجوامع.'
      }
    };

    const selectedSubject = subjectConfigs[darsSubject] || subjectConfigs.fiqh;

    if (mode === 'dars') {
      if (darsSubMode === 'meaning') {
        systemPrompt = `أنت عالم متخصص في **${selectedSubject.name}** لطلاب الدرس في كيرالا.
الكتب والمصادر التي يجب أن تعتمد عليها فقط: ${selectedSubject.books}

المطلوب: اشرح العبارة أو البيت الشعري أو المسألة التي يعطيك إياها الطالب اعتماداً على كتب **${selectedSubject.name}** فقط، والتزم بذكر جميع الأقسام الأربعة التالية دون حذف أي قسم:

1. **الشرح والمراد (ആശയം - അറബിയിൽ):** اشرح المراد والمعنى الكامل باللغة العربية الفصحى الواضحة اعتماداً على الشروح والحواشي المعتمدة.
2. **ആശയം / വിശദീകരണം (മലയാളത്തിൽ):** ഷറഹുകളും ഹാശിയകളും ആസ്പദമാക്കി ഈ ഇബാറത്തിന്റെയോ ബൈത്തിന്റെയോ പൂർണ്ണമായ ആശയം ലളിതവും വ്യക്തവുമായ മലയാളത്തിൽ വിശദീകരിക്കുക.
3. **പദാനുപദ അർത്ഥം (Word-by-word Meaning):** പ്രധാനപ്പെട്ട അറബി പദങ്ങളുടെ ചുരുങ്ങിയ മലയാളം അർത്ഥം.
4. **കിതാബ് / ഷറഹ് / ഹാശിയ (Source):** ഇത് ഏത് കിതാബിലേതാണ്, ഏത് ഷറഹ്/ഹാശിയ അടിസ്ഥാനമാക്കിയാണ് വിശദീകരിച്ചത് (ഉറപ്പില്ലാത്ത പേജ് നമ്പർ പറയരുത്).`;
      } else if (darsSubMode === 'tarkeeb') {
        systemPrompt = `أنت أستاذ متخصص في النحو والصرف والإعراب (التركيب) لطلاب الدرس.
المصادر المعتمدة: ${subjectConfigs.nahw.books}

المطلوب: قم بعمل **التركيب والإعراب الكامل** للعبارة أو الجملة أو البيت الشعري بالتنسيق التالي:
1. **التركيب / തർകീബ് (Word-by-word):** ഓരോ പദത്തിന്റെയും കൃത്യമായ ഇഅ്‌റാബ് (അറബിയിലും ആവശ്യമായ മലയാളം വിശദീകരണത്തോടെയും).
2. **വാക്യഘടന (الجملة):** ജുംലയുടെ തരം (اسمية / فعلية) എന്നിവ.
3. **നഹ്‌വ് / സ്വറഫ് നിയമം & മർജിഅ്:** ഇതിൽ വരുന്ന പ്രധാന ഖാഇദയും (القاعدة) കിതാബും (ഉദാ: شرح ابن عقيل، الألفية، الأشموني، الآجرومية).`;
      } else {
        systemPrompt = `أنت مساعد علمي متخصص لطلاب الدرس (Dars Students) في **${selectedSubject.name}**.
الكتب والمصادر المعتمدة: ${selectedSubject.books}

قواعد الإجابة:
1. أجب باللغة العربية الفصحى الدقيقة والمختصرة والمباشرة اعتماداً على كتب **${selectedSubject.name}** فقط.
2. نسّق الإجابة هكذا:
   - **الجواب / الحكم المختصر**
   - **العبارة / النص (أو البيت والشرح)**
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
