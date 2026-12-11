const moodSuggestions = {
  Stressed: [
    ["Try a five-minute pause", "Breathe in gently for four counts and out for six. Repeat at a pace that feels comfortable.", "grounding"],
    ["Step away briefly", "A short break from the task in front of you may give you room to reset.", "rest"],
    ["Put the thoughts somewhere", "Write down what is taking up space in your mind, without needing to solve it right now.", "reflection"],
  ],
  Sad: [
    ["Choose one gentle activity", "A little fresh air, a familiar song, or a comforting activity may feel supportive.", "connection"],
    ["Reach toward someone you trust", "A small message or quiet conversation can help you feel less alone.", "connection"],
    ["Make space to write", "Try noting what you are feeling and one small thing you need today.", "reflection"],
  ],
  Anxious: [
    ["Ground yourself in the room", "Notice five things you can see and four things you can feel, at your own pace.", "grounding"],
    ["Slow the next breath", "Let your exhale be a little longer than your inhale for a few comfortable breaths.", "breathing"],
  ],
  Overwhelmed: [
    ["Make the next step smaller", "Choose one manageable thing to do now and let the rest wait if it can.", "planning"],
    ["Take a sensory pause", "Move somewhere quieter or soften notifications for a few minutes if possible.", "rest"],
  ],
  Angry: [["Give yourself a pause", "If it feels safe, step away briefly before deciding what you want to say or do.", "grounding"]],
  Irritated: [["Reduce one source of friction", "A short quiet break, a drink of water, or a change of scene may help you reset.", "rest"]],
  "Low mood": [["Aim for one kind thing", "Try a small, low-pressure activity such as stretching, fresh air, or a familiar comfort.", "self-care"]],
  Happy: [["Notice what is helping", "You might jot down what feels good today so you can remember it later.", "reflection"]],
  Calm: [["Savor this moment", "Take a breath and notice what is helping you feel settled today.", "reflection"]],
  Relaxed: [["Protect a little space for rest", "If you can, keep a small part of today free from demands.", "rest"]],
  Energetic: [["Use your energy gently", "Choose a task or activity that matters to you, and remember to take breaks.", "self-care"]],
  Neutral: [["Check in with what you need", "A little water, food, movement, or quiet may be a good next step; choose what fits.", "self-care"]],
};

const symptomSuggestions = {
  Headache: ["Give your eyes and head a quieter moment", "A screen break, water, and rest in a calm space may feel helpful."],
  Bloating: ["Try gentle movement", "An easy walk and eating at a comfortable pace may feel supportive. You could note possible food patterns without making assumptions."],
  Fatigue: ["Make room for rest and regular nourishment", "Consider a restful pause, regular meals, and hydration. If fatigue keeps returning, consider discussing it with a healthcare professional."],
  "Sleep problems": ["Create a softer wind-down", "A consistent bedtime, less screen time before bed, and a calming routine may help you settle."],
  "Difficulty sleeping": ["Create a softer wind-down", "A consistent bedtime, less screen time before bed, and a calming routine may help you settle."],
  "Abdominal cramps": ["Choose a comfort measure", "Rest, gentle movement, or a warm compress may feel soothing if comfortable for you."],
  "Back pain": ["Try a comfortable change of position", "Gentle stretching or a brief rest may help you find a more comfortable position."],
  Nausea: ["Keep things gentle", "Small sips of water and simple foods may be easier to manage if those suit you."],
  Anxiety: ["Use a grounding pause", "Notice a few details around you and let your breathing settle naturally."],
  Stress: ["Take a small reset", "A short break or writing down one next step may reduce the sense of having to do everything at once."],
  "Difficulty concentrating": ["Reduce the task to one step", "Try a short timer or a quieter space, then pause before choosing what comes next."],
};

const urgentPattern = /\b(suicid(?:e|al)|kill myself|hurt myself|self[- ]?harm|end my life|can't stay safe|cannot stay safe|want to die)\b/i;
const emergencyPattern = /\b(chest pain|trouble breathing|difficulty breathing|can't breathe|cannot breathe|severe bleeding|fainting|unconscious|overdose)\b/i;

// Selects general support ideas based on the recorded mood and symptoms.
function generateRecommendations({ primaryMood, additionalMoods = [], moodIntensity = 5, symptoms = [], description = "" }) {
  const text = `${description} ${symptoms.map((item) => `${item.name || item} ${item.description || ""}`).join(" ")}`;
  // Returns immediate-support guidance when the text signals urgent danger.
  if (urgentPattern.test(text)) {
    return {
      urgent: true,
      supportiveMessage: "I’m sorry you’re carrying this. Your immediate safety matters. Please contact local emergency services or a crisis support service now, and reach out to someone you trust who can stay with you.",
      recommendations: [{ title: "Get immediate support", description: "If you may hurt yourself or cannot stay safe, contact local emergency services or a crisis support service now. Tell a trusted person and ask them to stay with you.", category: "urgent-support" }],
    };
  }
  // Flags symptoms that should be directed to urgent medical care.
  if (emergencyPattern.test(text)) {
    return {
      urgent: true,
      supportiveMessage: "These symptoms may need urgent attention. Please contact local emergency services or seek urgent medical care now.",
      recommendations: [{ title: "Seek urgent medical care", description: "Contact local emergency services or go to the nearest emergency department now. Do not wait for an app response.", category: "urgent-support" }],
    };
  }

  // Combines mood and symptom suggestions while removing duplicates.
  const suggestions = [];
  const seen = new Set();
  const add = (title, detail, category) => {
    if (!seen.has(title) && suggestions.length < 5) { seen.add(title); suggestions.push({ title, description: detail, category }); }
  };
  const moods = [primaryMood, ...additionalMoods];
  moods.forEach((mood) => (moodSuggestions[mood] || []).forEach((item) => add(...item)));
  symptoms.forEach((symptom) => {
    const suggestion = symptomSuggestions[symptom.name];
    if (suggestion) add(suggestion[0], suggestion[1], "symptom-care");
    if (symptom.severity >= 8) add("Consider getting extra support", `You marked ${symptom.name.toLowerCase()} as intense. If it is severe, persistent, or worsening, consider contacting a qualified healthcare professional.`, "professional-support");
  });
  if (/headache|migraine/i.test(description)) add(...symptomSuggestions.Headache, "symptom-care");
  if (/bloat/i.test(description)) add(...symptomSuggestions.Bloating, "symptom-care");
  if (/fatigue|exhausted|very tired/i.test(description)) add(...symptomSuggestions.Fatigue, "symptom-care");
  if (/insomnia|can't sleep|cannot sleep|poor sleep/i.test(description)) add(...symptomSuggestions["Sleep problems"], "symptom-care");
  if (moodIntensity >= 8) add("Consider reaching out for support", "You rated this feeling as intense. If it is persistent or becoming harder to manage, consider talking with someone you trust or a qualified professional.", "professional-support");
  if (suggestions.length < 2) {
    add("Check in with your basic needs", "A drink of water, a regular meal, gentle movement, or a few quiet minutes may support you. Choose what feels right.", "self-care");
  }
  if (suggestions.length < 2) add("Notice what feels supportive", "You could note what helped today and return to it when useful.", "reflection");
  const highIntensity = symptoms.some((item) => item.severity >= 8);
  return {
    urgent: false,
    supportiveMessage: highIntensity
      ? "Thank you for noticing what your body is telling you. If these symptoms feel severe, keep returning, or are getting worse, a qualified healthcare professional can help you decide what support is right for you."
      : "Thank you for checking in with yourself. Take only the suggestions that feel useful; you know your own needs best.",
    recommendations: suggestions.slice(0, 5),
  };
}

module.exports = { generateRecommendations };
