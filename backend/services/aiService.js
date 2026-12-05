const path = require('path');

/**
 * Generates a professional job title, description, and recommended skills list
 * using Google Gemini API or falling back to a structured mock generator for local testing.
 * 
 * @param {Object} params
 * @param {string} params.category - Project category
 * @param {string} params.idea - Basic project idea
 * @param {string} params.features - Required features
 * @param {number} params.budget - Project budget (numeric)
 * @param {string} params.deadline - Project deadline description/days
 */
const generateJobDescription = async ({ category, idea, features, budget, deadline }) => {
  const apiKey = process.env.AI_API_KEY;

  // Determine if we should run in Mock Mode (if key is missing or set to mock values)
  const isMockMode = !apiKey || apiKey.trim() === '' || apiKey.startsWith('mock') || apiKey.startsWith('your_ai_api_key');

  if (isMockMode) {
    console.log('AI Service running in MOCK mode (No valid AI_API_KEY configured).');
    
    // Simulate API delay for realistic loading UX
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Dynamic mock response generation
    const recommendedSkillsMap = {
      'web': ['React.js', 'Node.js', 'Express.js', 'MongoDB', 'JavaScript', 'CSS3', 'HTML5'],
      'mobile': ['React Native', 'Flutter', 'Android SDK', 'iOS Swift', 'Firebase', 'RESTful API'],
      'design': ['UI/UX Design', 'Figma', 'Adobe Illustrator', 'Photoshop', 'Graphic Design'],
      'writing': ['Copywriting', 'SEO Optimization', 'Technical Writing', 'Content Strategy'],
      'default': ['JavaScript', 'Node.js', 'REST APIs', 'Git', 'Software Architecture']
    };

    const key = Object.keys(recommendedSkillsMap).find(k => category.toLowerCase().includes(k)) || 'default';
    const skills = recommendedSkillsMap[key];

    const cleanIdea = idea.trim();
    const cleanFeatures = features.split(/,|\n/).map(f => f.trim()).filter(Boolean).map(f => `  - ${f}`).join('\n');

    const generatedTitle = `Professional ${category} Development: ${cleanIdea.slice(0, 30)}${cleanIdea.length > 30 ? '...' : ''}`;
    const generatedDescription = `### Project Overview\nWe are seeking an experienced developer/designer to build a project based on the following vision: "${cleanIdea}". This project must align with a budget of ₹${Number(budget).toLocaleString()} and be finalized within the designated deadline of ${deadline}.\n\n### Required Features & Specifications\n${cleanFeatures || '  - Dynamic UI/UX layout\n  - Responsive design core\n  - Fully functional backend database'}\n\n### Deliverables\n1. Clean, well-documented source repository.\n2. Verification logs demonstrating correct functionality across desktop and mobile devices.\n3. Detailed instructions for deployment and execution.`;

    return {
      title: generatedTitle,
      description: generatedDescription,
      recommendedSkills: skills
    };
  }

  // --- Live Gemini API Calls ---
  console.log('Sending prompt request to Google Gemini API...');
  
  const promptText = `
    You are an assistant who drafts professional freelance job description listings.
    Based ONLY on the provided details from the Client, write a professional job description. Do NOT alter the stated budget or deadline terms.
    
    Client Inputs:
    - Project Category: ${category}
    - Project Core Idea: ${idea}
    - Required Features: ${features}
    - Stated Budget: ₹${budget}
    - Stated Deadline: ${deadline}
    
    You MUST respond with a valid JSON object matching the exact structure below. Do not add markdown wrapping (like \`\`\`json) outside the JSON block. Do not add extra text outside the JSON object.
    
    {
      "title": "Professional Title (concise and appealing to freelancers)",
      "description": "Clean, detailed description incorporating the core idea, required features list formatted in markdown, deliverables expectations, and deadline reminders.",
      "recommendedSkills": ["Skill 1", "Skill 2", "Skill 3"]
    }
  `;

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: promptText
          }]
        }],
        generationConfig: {
          responseMimeType: 'application/json'
        }
      })
    });

    if (!response.ok) {
      const errBody = await response.text();
      throw new Error(`Gemini API returned status ${response.status}: ${errBody}`);
    }

    const resJson = await response.json();
    
    // Extract JSON string from Gemini response
    const rawText = resJson.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      throw new Error('Gemini API returned an empty text response.');
    }

    // Parse and return result
    const result = JSON.parse(rawText.trim());
    
    // Validate output structure
    if (!result.title || !result.description || !Array.isArray(result.recommendedSkills)) {
      throw new Error('AI response is missing required fields (title, description, recommendedSkills).');
    }

    return {
      title: String(result.title),
      description: String(result.description),
      recommendedSkills: result.recommendedSkills.map(String)
    };

  } catch (error) {
    console.error('AI Generation Request Failed:', error.message);
    throw new Error(`Failed to generate description with AI: ${error.message}`);
  }
};

module.exports = {
  generateJobDescription
};
